
import { getRabbitMQChannel } from "../../config/rabbitmq.js";
import { OCR_QUEUE } from "../producers/ocr.producer.js";
import logger from "../../utils/logger.js";

// Validate the incoming OCR job.
const validateOcrJob = (job) => {
  return (
    job &&
    typeof job === "object" &&
    job.jobId &&
    job.documentId &&
    job.versionId &&
    job.storageKey &&
    job.mimeType
  );
};

// Start consuming OCR jobs.
export const startOcrConsumer = async ({
  processOcrJob,
  prefetch = 1,
} = {}) => {
  if (typeof processOcrJob !== "function") {
    throw new Error("An OCR job processor function is required.");
  }

  const channel = getRabbitMQChannel();

  await channel.assertQueue(OCR_QUEUE, {
    durable: true,
  });

  await channel.prefetch(prefetch);

  const { consumerTag } = await channel.consume(
    OCR_QUEUE,
    async (message) => {
      if (!message) {
        logger.warn("OCR consumer was cancelled by RabbitMQ.");
        return;
      }

      let job;

      try {
        job = JSON.parse(message.content.toString());

        if (!validateOcrJob(job)) {
          throw new Error("Invalid OCR job payload.");
        }

        logger.info("Processing OCR job", {
          jobId: job.jobId,
          documentId: job.documentId,
        });

        await processOcrJob(job);

        channel.ack(message);

        logger.info("OCR job completed", {
          jobId: job.jobId,
          documentId: job.documentId,
        });
      } catch (error) {
        logger.error("OCR job processing failed", {
          jobId: job?.jobId ?? message.properties.messageId,
          error: error.message,
        });

        // Do not endlessly requeue failed messages.
        channel.nack(message, false, false);
      }
    },
    {
      noAck: false,
    }
  );

  logger.info("OCR consumer started", {
    queue: OCR_QUEUE,
    consumerTag,
  });

  return {
    consumerTag,

    stop: async () => {
      await channel.cancel(consumerTag);

      logger.info("OCR consumer stopped", {
        consumerTag,
      });
    },
  };
};
