
import { prisma } from "../../config/database.js";
import { calculateGST } from "../../integrations/gst/gst.service.js";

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

// 1. Create a new tax record.
export const createTaxRecord = async ({
  clientId,
  transactionId,
  createdBy,
  taxType,
  taxPeriodStart,
  taxPeriodEnd,
  taxableAmount,
  taxRate,
  cgstAmount = 0,
  sgstAmount = 0,
  igstAmount = 0,
  totalTaxAmount,
  referenceNumber,
  notes,
}) => {
  try {
    let linkedTransaction = null;

    // Retrieve the transaction and its backend-derived GST classification.
    if (transactionId !== undefined && transactionId !== null) {
      linkedTransaction = await prisma.transaction.findFirst({
        where: {
          transactionId,
          clientId,
        },
        select: {
          transactionId: true,
          clientId: true,
          supplyType: true,
        },
      });

      if (!linkedTransaction) {
        throw createServiceError(
          "Transaction does not exist or does not belong to this client.",
          400
        );
      }
    }

    let calculatedTax = {
      cgstAmount: String(cgstAmount),
      sgstAmount: String(sgstAmount),
      igstAmount: String(igstAmount),
      totalTaxAmount:
        totalTaxAmount !== undefined && totalTaxAmount !== null
          ? String(totalTaxAmount)
          : undefined,
      taxRate: taxRate ?? null,
    };

    // Calculate GST using the transaction's saved supplyType.
    if (taxType === "GST") {
      if (!linkedTransaction) {
        throw createServiceError(
          "A linked accounting transaction is required for GST calculation.",
          400
        );
      }

      if (!linkedTransaction.supplyType) {
        throw createServiceError(
          "The linked transaction does not have a valid GST supply classification. Provide the supplier state and place of supply first.",
          400
        );
      }

      if (taxRate === undefined || taxRate === null) {
        throw createServiceError(
          "GST rate is required for GST calculations.",
          400
        );
      }

      const result = calculateGST({
        taxableAmount,
        gstRate: taxRate,
        supplyType: linkedTransaction.supplyType,
      });

      calculatedTax = {
        cgstAmount: result.cgstAmount,
        sgstAmount: result.sgstAmount,
        igstAmount: result.igstAmount,
        totalTaxAmount: result.totalTaxAmount,
        taxRate: result.gstRate,
      };
    } else {
      if (totalTaxAmount === undefined || totalTaxAmount === null) {
        throw createServiceError(
          "Total tax amount is required.",
          400
        );
      }
    }

    const taxRecord = await prisma.taxRecord.create({
      data: {
        taxType,
        status: "CALCULATED",

        taxPeriodStart: new Date(taxPeriodStart),
        taxPeriodEnd: new Date(taxPeriodEnd),

        taxableAmount: String(taxableAmount),
        cgstAmount: calculatedTax.cgstAmount,
        sgstAmount: calculatedTax.sgstAmount,
        igstAmount: calculatedTax.igstAmount,
        totalTaxAmount: calculatedTax.totalTaxAmount,
        taxRate: calculatedTax.taxRate,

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
          clientId: true,
          transactionId: true,
          taxType: true,
          status: true,
          taxPeriodStart: true,
          taxPeriodEnd: true,
          taxableAmount: true,
          taxRate: true,
        },
      });

      if (!existingRecord) {
        throw createServiceError("Tax record not found.", 404);
      }

      if (!["DRAFT", "CALCULATED"].includes(existingRecord.status)) {
        throw createServiceError(
          "Only draft or calculated tax records can be updated.",
          409
        );
      }

      const effectiveStart =
        updateData.taxPeriodStart ?? existingRecord.taxPeriodStart;

      const effectiveEnd =
        updateData.taxPeriodEnd ?? existingRecord.taxPeriodEnd;

      if (effectiveStart > effectiveEnd) {
        throw createServiceError(
          "Tax period start must be before or equal to tax period end.",
          400
        );
      }

      const effectiveTaxType =
        updateData.taxType ?? existingRecord.taxType;

      const effectiveTaxableAmount =
        updateData.taxableAmount ?? existingRecord.taxableAmount;

      const effectiveTaxRate =
        updateData.taxRate ?? existingRecord.taxRate;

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

        ...(updateData.referenceNumber !== undefined && {
          referenceNumber: updateData.referenceNumber,
        }),

        ...(updateData.notes !== undefined && {
          notes: updateData.notes,
        }),
      };

      if (effectiveTaxType === "GST") {
        if (
          effectiveTaxRate === undefined ||
          effectiveTaxRate === null
        ) {
          throw createServiceError(
            "GST rate is required for GST calculations.",
            400
          );
        }

        if (!existingRecord.transactionId) {
          throw createServiceError(
            "A linked accounting transaction is required for GST calculation.",
            400
          );
        }

        const transaction = await tx.transaction.findFirst({
          where: {
            transactionId: existingRecord.transactionId,
            clientId: existingRecord.clientId,
          },
          select: {
            supplyType: true,
          },
        });

        if (!transaction || !transaction.supplyType) {
          throw createServiceError(
            "The linked transaction does not have a valid GST supply classification.",
            400
          );
        }

        const result = calculateGST({
          taxableAmount: effectiveTaxableAmount.toString(),
          gstRate: effectiveTaxRate.toString(),
          supplyType: transaction.supplyType,
        });

        // GST amounts are always calculated by the backend.
        data.cgstAmount = result.cgstAmount;
        data.sgstAmount = result.sgstAmount;
        data.igstAmount = result.igstAmount;
        data.totalTaxAmount = result.totalTaxAmount;
        data.taxRate = result.gstRate;
      } else {
        // Non-GST tax records retain their manually supplied amounts.
        if (updateData.cgstAmount !== undefined) {
          data.cgstAmount = String(updateData.cgstAmount);
        }

        if (updateData.sgstAmount !== undefined) {
          data.sgstAmount = String(updateData.sgstAmount);
        }

        if (updateData.igstAmount !== undefined) {
          data.igstAmount = String(updateData.igstAmount);
        }

        if (updateData.totalTaxAmount !== undefined) {
          data.totalTaxAmount = String(updateData.totalTaxAmount);
        }

        if (updateData.taxRate !== undefined) {
          data.taxRate =
            updateData.taxRate === null
              ? null
              : String(updateData.taxRate);
        }
      }

      const result = await tx.taxRecord.updateMany({
        where: {
          taxRecordId,
          status: ["DRAFT" , "CALCULATED"],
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
