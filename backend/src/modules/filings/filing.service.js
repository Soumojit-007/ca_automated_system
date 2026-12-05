
import { prisma } from "../../config/database.js";

// Fields returned by filing queries.
// Internal storage keys are deliberately excluded.
const filingSelect = {
  filingId: true,
  clientId: true,
  createdBy: true,
  filingType: true,
  status: true,
  periodStart: true,
  periodEnd: true,
  dueDate: true,
  acknowledgementNumber: true,
  submittedAt: true,
  acknowledgedAt: true,
  remarks: true,
  createdAt: true,
  updatedAt: true,
};

// Consistent application errors for the error-handling middleware.
const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Create a new filing.
export const createFiling = async (filingData) => {
  try {
    return await prisma.filing.create({
      data: {
        clientId: filingData.clientId,
        createdBy: filingData.createdBy,
        filingType: filingData.filingType,
        periodStart: filingData.periodStart,
        periodEnd: filingData.periodEnd,
        dueDate: filingData.dueDate ?? null,
        remarks: filingData.remarks ?? null,
        // Status defaults to DRAFT in the Prisma schema.
      },
      select: filingSelect,
    });
  } catch (error) {
    if (error.code === "P2003") {
      throw createError(
        "The specified client or creator does not exist.",
        400
      );
    }

    throw error;
  }
};

// Retrieve filings with optional filters and pagination.
export const getFilings = async (filters = {}) => {
  const {
    clientId,
    filingType,
    status,
    periodStart,
    periodEnd,
    page = 1,
    limit = 10,
  } = filters;

  const where = {
    ...(clientId && { clientId }),
    ...(filingType && { filingType }),
    ...(status && { status }),

    ...(periodStart || periodEnd
      ? {
          AND: [
            ...(periodStart
              ? [{ periodStart: { gte: periodStart } }]
              : []),
            ...(periodEnd
              ? [{ periodEnd: { lte: periodEnd } }]
              : []),
          ],
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [filings, total] = await prisma.$transaction([
    prisma.filing.findMany({
      where,
      select: filingSelect,
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.filing.count({ where }),
  ]);

  return {
    filings,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Retrieve one filing by its ID.
export const getFilingById = async (filingId) => {
  const filing = await prisma.filing.findUnique({
    where: {
      filingId: Number(filingId),
    },
    select: filingSelect,
  });

  if (!filing) {
    throw createError("Filing record not found.", 404);
  }

  return filing;
};

// Update filing details only while the filing is in DRAFT status.
export const updateFiling = async (filingId, updateData) => {
  const id = Number(filingId);

  return prisma.$transaction(async (tx) => {
    const existingFiling = await tx.filing.findUnique({
      where: { filingId: id },
      select: {
        filingId: true,
        status: true,
        periodStart: true,
        periodEnd: true,
      },
    });

    if (!existingFiling) {
      throw createError("Filing record not found.", 404);
    }

    if (existingFiling.status !== "DRAFT") {
      throw createError(
        "Only draft filings can be updated.",
        409
      );
    }

    // Validate the complete period, including unchanged dates.
    const nextPeriodStart =
      updateData.periodStart ?? existingFiling.periodStart;

    const nextPeriodEnd =
      updateData.periodEnd ?? existingFiling.periodEnd;

    if (nextPeriodEnd < nextPeriodStart) {
      throw createError(
        "Period end must be on or after period start.",
        400
      );
    }

    const data = {};

    if (updateData.filingType !== undefined) {
      data.filingType = updateData.filingType;
    }

    if (updateData.periodStart !== undefined) {
      data.periodStart = updateData.periodStart;
    }

    if (updateData.periodEnd !== undefined) {
      data.periodEnd = updateData.periodEnd;
    }

    if (updateData.dueDate !== undefined) {
      data.dueDate = updateData.dueDate;
    }

    if (updateData.remarks !== undefined) {
      data.remarks = updateData.remarks;
    }

    // Conditional update prevents changing a filing that has
    // already moved out of DRAFT status.
    const result = await tx.filing.updateMany({
      where: {
        filingId: id,
        status: "DRAFT",
      },
      data,
    });

    if (result.count === 0) {
      throw createError(
        "The filing status changed. Only draft filings can be updated.",
        409
      );
    }

    return tx.filing.findUnique({
      where: { filingId: id },
      select: filingSelect,
    });
  });
};
