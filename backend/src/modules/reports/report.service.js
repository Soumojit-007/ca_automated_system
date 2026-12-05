
import { prisma } from "../../config/database.js";

// Fields returned by report queries.
const reportSelect = {
  reportId: true,
  clientId: true,
  generatedBy: true,
  reportType: true,
  status: true,
  periodStart: true,
  periodEnd: true,
  storageKey: true,
  fileFormat: true,
  failureReason: true,
  generatedAt: true,
  createdAt: true,
};

// Create consistent service errors.
const createServiceError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Do not expose internal storage keys in API responses.
const formatReport = (report) => {
  const { storageKey, ...safeReport } = report;

  return safeReport;
};

// 1. Create a financial report request.
export const createReport = async ({
  clientId,
  generatedBy,
  reportType,
  periodStart,
  periodEnd,
  fileFormat = "PDF",
}) => {
  try {
    const report = await prisma.financialReport.create({
      data: {
        reportType,
        periodStart,
        periodEnd,
        fileFormat,
        status: "GENERATING",

        client: {
          connect: { clientId },
        },

        generator: {
          connect: { userId: generatedBy },
        },
      },
      select: reportSelect,
    });

    return formatReport(report);
  } catch (error) {
    if (error.code === "P2003") {
      throw createServiceError(
        "The specified client or generator does not exist.",
        400
      );
    }

    throw error;
  }
};

// 2. Retrieve reports with filters and pagination.
export const getReports = async ({
  clientId,
  reportType,
  status,
  periodStart,
  periodEnd,
  page = 1,
  limit = 10,
}) => {
  const where = {
    ...(clientId !== undefined && { clientId }),
    ...(reportType && { reportType }),
    ...(status && { status }),

    ...(periodStart && {
      periodStart: {
        gte: periodStart,
      },
    }),

    ...(periodEnd && {
      periodEnd: {
        lte: periodEnd,
      },
    }),
  };

  const skip = (page - 1) * limit;

  const [reports, totalRecords] = await prisma.$transaction([
    prisma.financialReport.findMany({
      where,
      select: reportSelect,
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.financialReport.count({ where }),
  ]);

  return {
    reports: reports.map(formatReport),

    pagination: {
      currentPage: page,
      pageSize: limit,
      totalRecords,
      totalPages: Math.ceil(totalRecords / limit),
    },
  };
};

// 3. Retrieve a report by ID.
export const getReportById = async (reportId) => {
  const report = await prisma.financialReport.findUnique({
    where: { reportId },
    select: reportSelect,
  });

  if (!report) {
    throw createServiceError("Financial report not found.", 404);
  }

  return formatReport(report);
};

// 4. Update report metadata while generation is pending.
export const updateReport = async (reportId, updateData) => {
  return prisma.$transaction(async (tx) => {
    const existingReport = await tx.financialReport.findUnique({
      where: { reportId },
      select: {
        reportId: true,
        status: true,
      },
    });

    if (!existingReport) {
      throw createServiceError(
        "Financial report not found.",
        404
      );
    }

    if (existingReport.status !== "GENERATING") {
      throw createServiceError(
        "Only reports being generated can be updated through this operation.",
        409
      );
    }

    const result = await tx.financialReport.updateMany({
      where: {
        reportId,
        status: "GENERATING",
      },
      data: {
        ...(updateData.fileFormat !== undefined && {
          fileFormat: updateData.fileFormat,
        }),
      },
    });

    if (result.count === 0) {
      throw createServiceError(
        "Report could not be updated because its status has changed.",
        409
      );
    }

    const updatedReport = await tx.financialReport.findUnique({
      where: { reportId },
      select: reportSelect,
    });

    return formatReport(updatedReport);
  });
};
