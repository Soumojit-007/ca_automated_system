
import { prisma } from "../../config/database.js";

// Fields returned by tax record queries.
const taxRecordSelect = {
  taxRecordId: true,
  clientId: true,
  transactionId: true,
  createdBy: true,
  taxType: true,
  status: true,
  taxPeriodStart: true,
  taxPeriodEnd: true,
  taxableAmount: true,
  cgstAmount: true,
  sgstAmount: true,
  igstAmount: true,
  totalTaxAmount: true,
  taxRate: true,
  referenceNumber: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
};

// Create consistent service errors.
const createServiceError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Convert Prisma Decimal values into JSON-safe strings.
const formatTaxRecord = (record) => ({
  ...record,
  taxableAmount: record.taxableAmount.toString(),
  cgstAmount: record.cgstAmount.toString(),
  sgstAmount: record.sgstAmount.toString(),
  igstAmount: record.igstAmount.toString(),
  totalTaxAmount: record.totalTaxAmount.toString(),
  taxRate: record.taxRate?.toString() ?? null,
});

// 1. Create a new tax record.
export const createTaxRecord = async ({
  clientId,
  transactionId,
  createdBy,
  taxType,
  taxPeriodStart,
  taxPeriodEnd,
  taxableAmount,
  cgstAmount = 0,
  sgstAmount = 0,
  igstAmount = 0,
  totalTaxAmount,
  taxRate,
  referenceNumber,
  notes,
}) => {
  try {
    const taxRecord = await prisma.taxRecord.create({
      data: {
        taxType,
        taxPeriodStart,
        taxPeriodEnd,

        taxableAmount: String(taxableAmount),
        cgstAmount: String(cgstAmount),
        sgstAmount: String(sgstAmount),
        igstAmount: String(igstAmount),
        totalTaxAmount: String(totalTaxAmount),

        taxRate: taxRate ?? null,
        referenceNumber: referenceNumber || null,
        notes: notes || null,

        client: {
          connect: { clientId },
        },

        creator: {
          connect: { userId: createdBy },
        },

        ...(transactionId !== undefined &&
          transactionId !== null && {
            transaction: {
              connect: { transactionId },
            },
          }),
      },
      select: taxRecordSelect,
    });

    return formatTaxRecord(taxRecord);
  } catch (error) {
    if (error.code === "P2003") {
      throw createServiceError(
        "The specified client, transaction, or creator does not exist.",
        400
      );
    }

    if (error.code === "P2002") {
      throw createServiceError(
        "A conflicting tax record already exists.",
        409
      );
    }

    throw error;
  }
};

// 2. Retrieve tax records with filters and pagination.
export const getTaxRecords = async ({
  clientId,
  taxType,
  status,
  search,
  page = 1,
  limit = 10,
}) => {
  const where = {
    ...(clientId !== undefined && { clientId }),
    ...(taxType && { taxType }),
    ...(status && { status }),

    ...(search && {
      OR: [
        {
          referenceNumber: {
            contains: search,
          },
        },
        {
          notes: {
            contains: search,
          },
        },
      ],
    }),
  };

  const skip = (page - 1) * limit;

  const [records, totalRecords] = await prisma.$transaction([
    prisma.taxRecord.findMany({
      where,
      select: taxRecordSelect,
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.taxRecord.count({ where }),
  ]);

  return {
    records: records.map(formatTaxRecord),

    pagination: {
      currentPage: page,
      pageSize: limit,
      totalRecords,
      totalPages: Math.ceil(totalRecords / limit),
    },
  };
};

// 3. Retrieve one tax record by ID.
export const getTaxRecordById = async (taxRecordId) => {
  const taxRecord = await prisma.taxRecord.findUnique({
    where: { taxRecordId },
    select: taxRecordSelect,
  });

  if (!taxRecord) {
    throw createServiceError("Tax record not found.", 404);
  }

  return formatTaxRecord(taxRecord);
};

// 4. Update an existing draft tax record.
export const updateTaxRecord = async (
  taxRecordId,
  updateData
) => {
  try {
    const taxRecord = await prisma.$transaction(async (tx) => {
      const existingRecord = await tx.taxRecord.findUnique({
        where: { taxRecordId },
        select: {
          taxRecordId: true,
          status: true,
          taxPeriodStart: true,
          taxPeriodEnd: true,
        },
      });

      if (!existingRecord) {
        throw createServiceError("Tax record not found.", 404);
      }

      if (existingRecord.status !== "DRAFT") {
        throw createServiceError(
          "Only draft tax records can be updated.",
          409
        );
      }

      // Validate the complete date range, including unchanged dates.
      const effectiveStart =
        updateData.taxPeriodStart ??
        existingRecord.taxPeriodStart;

      const effectiveEnd =
        updateData.taxPeriodEnd ??
        existingRecord.taxPeriodEnd;

      if (effectiveStart > effectiveEnd) {
        throw createServiceError(
          "Tax period start must be before or equal to tax period end.",
          400
        );
      }

      const data = {
        ...(updateData.taxType !== undefined && {
          taxType: updateData.taxType,
        }),

        ...(updateData.taxPeriodStart !== undefined && {
          taxPeriodStart: updateData.taxPeriodStart,
        }),

        ...(updateData.taxPeriodEnd !== undefined && {
          taxPeriodEnd: updateData.taxPeriodEnd,
        }),

        ...(updateData.taxableAmount !== undefined && {
          taxableAmount: String(updateData.taxableAmount),
        }),

        ...(updateData.cgstAmount !== undefined && {
          cgstAmount: String(updateData.cgstAmount),
        }),

        ...(updateData.sgstAmount !== undefined && {
          sgstAmount: String(updateData.sgstAmount),
        }),

        ...(updateData.igstAmount !== undefined && {
          igstAmount: String(updateData.igstAmount),
        }),

        ...(updateData.totalTaxAmount !== undefined && {
          totalTaxAmount: String(updateData.totalTaxAmount),
        }),

        ...(updateData.taxRate !== undefined && {
          taxRate: updateData.taxRate === null
            ? null
            : String(updateData.taxRate),
        }),

        ...(updateData.referenceNumber !== undefined && {
          referenceNumber: updateData.referenceNumber,
        }),

        ...(updateData.notes !== undefined && {
          notes: updateData.notes,
        }),
      };

      // Update only if the record is still in DRAFT status.
      const result = await tx.taxRecord.updateMany({
        where: {
          taxRecordId,
          status: "DRAFT",
        },
        data,
      });

      if (result.count === 0) {
        throw createServiceError(
          "Tax record could not be updated because its status has changed.",
          409
        );
      }

      return tx.taxRecord.findUnique({
        where: { taxRecordId },
        select: taxRecordSelect,
      });
    });

    return formatTaxRecord(taxRecord);
  } catch (error) {
    if (error.code === "P2003") {
      throw createServiceError(
        "The operation references a record that does not exist.",
        400
      );
    }

    throw error;
  }
};
