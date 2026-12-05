
import { randomUUID } from "node:crypto";

import { getRabbitMQChannel } from "../../config/rabbitmq.js";
import logger from "../../utils/logger.js";

export const REPORT_QUEUE = "financial.report";

const ALLOWED_REPORT_TYPES = [
  "PROFIT_AND_LOSS",
  "BALANCE_SHEET",
  "CASH_FLOW",
  "TRIAL_BALANCE",
  "GENERAL_LEDGER",
];

const ALLOWED_FORMATS = ["PDF", "XLSX", "CSV"];

// Publish a financial report-generation job.
export const publishReportJob = async ({
  reportId,
  clientId,
  reportType,
  periodStart,
  periodEnd,
  fileFormat,
  requestedBy,
}) => {
  // Validate required identifiers.
  if (!reportId || !clientId || !requestedBy) {
    throw new Error(
      "Report ID, client ID and requesting user ID are required."
    );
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
    !periodStart ||
    !periodEnd ||
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    startDate > endDate
  ) {
    throw new Error("Invalid report period.");
  }

  const channel = getRabbitMQChannel();

  await channel.assertQueue(REPORT_QUEUE, {
    durable: true,
  });

  const jobId = randomUUID();

  const payload = {
    jobId,
    reportId,
    clientId,
    reportType,
    periodStart: startDate.toISOString(),
    periodEnd: endDate.toISOString(),
    fileFormat,
    requestedBy,
    createdAt: new Date().toISOString(),
  };

  const message = Buffer.from(JSON.stringify(payload));

  const published = channel.sendToQueue(
    REPORT_QUEUE,
    message,
    {
      persistent: true,
      contentType: "application/json",
      messageId: jobId,
      timestamp: Date.now(),
      type: "FINANCIAL_REPORT_GENERATION",
    }
  );

  if (!published) {
    logger.warn("RabbitMQ channel is applying backpressure", {
      queue: REPORT_QUEUE,
      jobId,
      reportId,
    });
  }

  logger.info("Financial report job published", {
    jobId,
    reportId,
    clientId,
    reportType,
    queue: REPORT_QUEUE,
  });

  return {
    jobId,
    queue: REPORT_QUEUE,
    published,
  };
};
