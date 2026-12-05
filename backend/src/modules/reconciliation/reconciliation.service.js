
import { prisma } from "../../config/database.js";

// Fields returned by reconciliation queries.
const reconciliationSelect = {
  reconciliationId: true,
  clientId: true,
  bankAccountId: true,
  createdBy: true,
  periodStart: true,
  periodEnd: true,
  openingBalance: true,
  closingBalance: true,
  status: true,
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
const formatReconciliation = (reconciliation) => ({
  ...reconciliation,
  openingBalance: reconciliation.openingBalance.toString(),
  closingBalance: reconciliation.closingBalance.toString(),
});

// 1. Create a new reconciliation.
export const createReconciliation = async ({
  clientId,
  bankAccountId,
  createdBy,
  periodStart,
  periodEnd,
  openingBalance,
  closingBalance,
  notes,
}) => {
  try {
    const reconciliation = await prisma.reconciliation.create({
      data: {
        periodStart,
        periodEnd,
        openingBalance: String(openingBalance),
        closingBalance: String(closingBalance),
        notes: notes || null,

        client: {
          connect: { clientId },
        },

        bankAccount: {
          connect: { bankAccountId },
        },

        creator: {
          connect: { userId: createdBy },
        },
      },
      select: reconciliationSelect,
    });

    return formatReconciliation(reconciliation);
  } catch (error) {
    if (error.code === "P2003") {
      throw createServiceError(
        "The specified client, bank account, or creator does not exist.",
        400
      );
    }

    throw error;
  }
};

// 2. Retrieve reconciliation records with filters and pagination.
export const getReconciliations = async ({
  clientId,
  bankAccountId,
  status,
  periodStart,
  periodEnd,
  page = 1,
  limit = 10,
}) => {
  const where = {
    ...(clientId !== undefined && { clientId }),

    ...(bankAccountId !== undefined && { bankAccountId }),

    ...(status && { status }),

    ...(periodStart || periodEnd
      ? {
          periodStart: {
            ...(periodStart && { gte: periodStart }),
          },
          periodEnd: {
            ...(periodEnd && { lte: periodEnd }),
          },
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [reconciliations, totalRecords] =
    await prisma.$transaction([
      prisma.reconciliation.findMany({
        where,
        select: reconciliationSelect,
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
      }),

      prisma.reconciliation.count({ where }),
    ]);

  return {
    reconciliations: reconciliations.map(
      formatReconciliation
    ),

    pagination: {
      currentPage: page,
      pageSize: limit,
      totalRecords,
      totalPages: Math.ceil(totalRecords / limit),
    },
  };
};

// 3. Retrieve a reconciliation by ID.
export const getReconciliationById = async (
  reconciliationId
) => {
  const reconciliation = await prisma.reconciliation.findUnique({
    where: { reconciliationId },
    select: reconciliationSelect,
  });

  if (!reconciliation) {
    throw createServiceError(
      "Reconciliation not found.",
      404
    );
  }

  return formatReconciliation(reconciliation);
};

// 4. Update an existing reconciliation.
export const updateReconciliation = async (
  reconciliationId,
  updateData
) => {
  return prisma.$transaction(async (tx) => {
    const existingReconciliation =
      await tx.reconciliation.findUnique({
        where: { reconciliationId },
        select: {
          reconciliationId: true,
          status: true,
          periodStart: true,
          periodEnd: true,
        },
      });

    if (!existingReconciliation) {
      throw createServiceError(
        "Reconciliation not found.",
        404
      );
    }

    if (existingReconciliation.status !== "IN_PROGRESS") {
      throw createServiceError(
        "Only in-progress reconciliations can be updated.",
        409
      );
    }

    // Validate the complete date range.
    const effectiveStart =
      updateData.periodStart ??
      existingReconciliation.periodStart;

    const effectiveEnd =
      updateData.periodEnd ??
      existingReconciliation.periodEnd;

    if (effectiveStart > effectiveEnd) {
      throw createServiceError(
        "Period start must be before or equal to period end.",
        400
      );
    }

    const data = {
      ...(updateData.periodStart !== undefined && {
        periodStart: updateData.periodStart,
      }),

      ...(updateData.periodEnd !== undefined && {
        periodEnd: updateData.periodEnd,
      }),

      ...(updateData.openingBalance !== undefined && {
        openingBalance: String(updateData.openingBalance),
      }),

      ...(updateData.closingBalance !== undefined && {
        closingBalance: String(updateData.closingBalance),
      }),

      ...(updateData.notes !== undefined && {
        notes: updateData.notes,
      }),
    };

    // Update only if the status is still IN_PROGRESS.
    const result = await tx.reconciliation.updateMany({
      where: {
        reconciliationId,
        status: "IN_PROGRESS",
      },
      data,
    });

    if (result.count === 0) {
      throw createServiceError(
        "Reconciliation could not be updated because its status has changed.",
        409
      );
    }

    const updatedReconciliation =
      await tx.reconciliation.findUnique({
        where: { reconciliationId },
        select: reconciliationSelect,
      });

    return formatReconciliation(updatedReconciliation);
  });
};
