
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
import {publishReportJob} from "../../queues/producers/report.producer.js";
import logger from "../../utils/logger.js";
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
  let report;

  try {
    // Step 1: Persist the report request.
    report = await prisma.financialReport.create({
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

    // Step 2: Publish the background generation job.
    const job = await publishReportJob({
      reportId: report.reportId,
      clientId,
      reportType,
      periodStart,
      periodEnd,
      fileFormat,
      requestedBy: generatedBy,
    });

    logger.info("Financial report generation job submitted.", {
      reportId: report.reportId,
      jobId: job.jobId,
    });

    return formatReport(report);
  } catch (error) {
    if (error.code === "P2003") {
      throw createServiceError(
        "The specified client or generator does not exist.",
        400
      );
    }

    // If publishing fails, mark the persisted request as failed.
    if (report) {
      try {
        await prisma.financialReport.updateMany({
          where: {
            reportId: report.reportId,
            status: "GENERATING",
          },
          data: {
            status: "FAILED",
            failureReason: String(error.message).slice(0, 1000),
          },
        });
      } catch (databaseError) {
        logger.error("Failed to update report after queue submission error.", {
          reportId: report.reportId,
          error: databaseError.message,
        });
      }

      logger.error("Financial report job submission failed.", {
        reportId: report.reportId,
        error: error.message,
      });

      throw createServiceError(
        "Report request was saved, but its processing job could not be submitted.",
        503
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

// 5. Update report status from the background worker.
export const updateReportStatus = async (reportId, updateData) => {
  const { status, storageKey, fileFormat, generatedAt, failureReason } =
    updateData;

  if (!["GENERATED", "FAILED"].includes(status)) {
    throw createServiceError(
      "Invalid report generation status.",
      400
    );
  }

  if (status === "GENERATED" && !storageKey) {
    throw createServiceError(
      "Storage key is required for a generated report.",
      400
    );
  }

  return prisma.$transaction(async (tx) => {
    const existingReport = await tx.financialReport.findUnique({
      where: { reportId },
      select: reportSelect,
    });

    if (!existingReport) {
      throw createServiceError(
        "Financial report not found.",
        404
      );
    }

    // Make repeated status updates safe.
    if (existingReport.status === status) {
      if (
        status === "GENERATED" &&
        existingReport.storageKey !== storageKey
      ) {
        throw createServiceError(
          "Report has already been generated with a different storage key.",
          409
        );
      }

      return formatReport(existingReport);
    }

    if (existingReport.status !== "GENERATING") {
      throw createServiceError(
        "Report status cannot be changed from its current state.",
        409
      );
    }

    const result = await tx.financialReport.updateMany({
      where: {
        reportId,
        status: "GENERATING",
      },
      data: {
        status,
        ...(status === "GENERATED" && {
          storageKey,
          fileFormat,
          generatedAt: generatedAt ?? new Date(),
          failureReason: null,
        }),
        ...(status === "FAILED" && {
          failureReason: failureReason
            ? String(failureReason).slice(0, 1000)
            : "Report generation failed.",
        }),
      },
    });

    if (result.count === 0) {
      throw createServiceError(
        "Report status changed during processing.",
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
