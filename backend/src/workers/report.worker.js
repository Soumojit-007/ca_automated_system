
import logger from "../utils/logger.js";

const ALLOWED_REPORT_TYPES = [
  "PROFIT_AND_LOSS",
  "BALANCE_SHEET",
  "CASH_FLOW",
  "TRIAL_BALANCE",
  "GENERAL_LEDGER",
];

const ALLOWED_FORMATS = ["PDF", "XLSX", "CSV"];

// Create a report processor with the required dependencies.
export const createReportProcessor = ({
  generateReport,
  storeReport,
  updateReportStatus,
}) => {
  if (typeof generateReport !== "function") {
    throw new Error("A report generation function is required.");
  }

  if (typeof storeReport !== "function") {
    throw new Error("A report storage function is required.");
  }

  if (typeof updateReportStatus !== "function") {
    throw new Error("A report status update function is required.");
  }

  // Process one financial report job.
  return async (job) => {
    const {
      jobId,
      reportId,
      clientId,
      reportType,
      periodStart,
      periodEnd,
      fileFormat,
      requestedBy,
    } = job;

    logger.info("Report worker started", {
      jobId,
      reportId,
      clientId,
      reportType,
    });

    try {
      if (
        !jobId ||
        !reportId ||
        !clientId ||
        !requestedBy ||
        !periodStart ||
        !periodEnd
      ) {
        throw new Error("Required report job fields are missing.");
      }

      if (!ALLOWED_REPORT_TYPES.includes(reportType)) {
        throw new Error("Unsupported financial report type.");
      }

      if (!ALLOWED_FORMATS.includes(fileFormat)) {
        throw new Error("Unsupported report file format.");
      }

      const startDate = new Date(periodStart);
      const endDate = new Date(periodEnd);

      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime()) ||
        startDate > endDate
      ) {
        throw new Error("Invalid report period.");
      }

      // Generate the report file.
      const generatedFile = await generateReport({
        reportId,
        clientId,
        reportType,
        periodStart: startDate,
        periodEnd: endDate,
        fileFormat,
        requestedBy,
      });

      if (!generatedFile?.buffer || !Buffer.isBuffer(generatedFile.buffer)) {
        throw new Error("Report generator did not return a valid file buffer.");
      }

      // Store the generated report.
      const storedFile = await storeReport({
        reportId,
        clientId,
        fileFormat,
        buffer: generatedFile.buffer,
      });

      if (!storedFile?.storageKey) {
        throw new Error("Report storage did not return a storage key.");
      }

      // Mark the report as generated.
      await updateReportStatus(reportId, {
        status: "GENERATED",
        storageKey: storedFile.storageKey,
        fileFormat,
        generatedAt: new Date(),
      });

      logger.info("Report worker completed", {
        jobId,
        reportId,
        clientId,
        fileFormat,
      });

      return {
        jobId,
        reportId,
        status: "GENERATED",
        storageKey: storedFile.storageKey,
      };
    } catch (error) {
      logger.error("Report worker failed", {
        jobId,
        reportId,
        error: error.message,
      });

      // Mark the report as failed before propagating the error.
      try {
        await updateReportStatus(reportId, {
          status: "FAILED",
          failureReason: error.message,
        });
      } catch (statusError) {
        logger.error("Failed to update report failure status", {
          reportId,
          error: statusError.message,
        });
      }

      throw error;
    }
  };
};
