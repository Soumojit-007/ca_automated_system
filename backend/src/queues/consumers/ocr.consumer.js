
import { getRabbitMQChannel } from "../../config/rabbitmq.js";
import { OCR_QUEUE } from "../producers/ocr.producer.js";

import {
  saveOcrResult,
  markOcrFailed,
} from "../../modules/documents/document.service.js";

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
          versionId: job.versionId,
        });

        // Extract text from the stored document.
        const ocrResult = await processOcrJob(job);

        // Persist OCR output before acknowledging the job.
        await saveOcrResult({
          versionId: job.versionId,
          extractedText: ocrResult.extractedText,
          confidence: ocrResult.confidence,
          hasText: ocrResult.hasText,
          characterCount: ocrResult.extractedText.length,
          wordCount: ocrResult.wordCount,
          processedAt: ocrResult.processedAt,
        });

        channel.ack(message);

        logger.info("OCR job completed", {
          jobId: job.jobId,
          documentId: job.documentId,
          versionId: job.versionId,
          wordCount: ocrResult.wordCount,
          confidence: ocrResult.confidence,
        });
      } catch (error) {
        logger.error("OCR job processing failed", {
          jobId: job?.jobId ?? message.properties.messageId,
          documentId: job?.documentId,
          versionId: job?.versionId,
          error: error.message,
        });

        // Record the failure when a valid version ID is available.
        if (
          job &&
          validateOcrJob(job) &&
          Number.isInteger(job.versionId)
        ) {
          try {
            await markOcrFailed({
              versionId: job.versionId,
              error: error.message,
            });
          } catch (persistenceError) {
            logger.error("Failed to persist OCR failure status", {
              jobId: job.jobId,
              versionId: job.versionId,
              error: persistenceError.message,
            });
          }
        }

        // Failed messages are not requeued by the current policy.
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
