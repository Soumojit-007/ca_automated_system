
import { getRabbitMQChannel } from "../../config/rabbitmq.js";
import { REPORT_QUEUE } from "../producers/report.producer.js";
import logger from "../../utils/logger.js";

// Validate incoming report-generation jobs.
const validateReportJob = (job) => {
  return (
    job &&
    typeof job === "object" &&
    job.jobId &&
    job.reportId &&
    job.clientId &&
    job.requestedBy &&
    job.reportType &&
    job.periodStart &&
    job.periodEnd &&
    job.fileFormat
  );
};

// Start consuming report-generation jobs.
export const startReportConsumer = async ({
  processReportJob,
  prefetch = 1,
} = {}) => {
  if (typeof processReportJob !== "function") {
    throw new Error("A report job processor function is required.");
  }

  const channel = getRabbitMQChannel();

  await channel.assertQueue(REPORT_QUEUE, {
    durable: true,
  });

  await channel.prefetch(prefetch);

  const { consumerTag } = await channel.consume(
    REPORT_QUEUE,
    async (message) => {
      if (!message) {
        logger.warn("Report consumer was cancelled by RabbitMQ.");
        return;
      }

      let job;

      try {
        job = JSON.parse(message.content.toString());

        if (!validateReportJob(job)) {
          throw new Error("Invalid report job payload.");
        }

        logger.info("Processing financial report job", {
          jobId: job.jobId,
          reportId: job.reportId,
          clientId: job.clientId,
          reportType: job.reportType,
        });

        await processReportJob(job);

        channel.ack(message);

        logger.info("Financial report job completed", {
          jobId: job.jobId,
          reportId: job.reportId,
        });
      } catch (error) {
        logger.error("Financial report job failed", {
          jobId: job?.jobId ?? message.properties.messageId,
          reportId: job?.reportId,
          error: error.message,
        });

        // Reject without immediate requeue.
        channel.nack(message, false, false);
      }
    },
    {
      noAck: false,
    }
  );

  logger.info("Report consumer started", {
    queue: REPORT_QUEUE,
    consumerTag,
  });

  return {
    consumerTag,

    stop: async () => {
      await channel.cancel(consumerTag);

      logger.info("Report consumer stopped", {
        consumerTag,
      });
    },
  };
};
