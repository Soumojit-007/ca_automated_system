
import { randomUUID } from "node:crypto";

import { getRabbitMQChannel } from "../../config/rabbitmq.js";
import logger from "../../utils/logger.js";

// Queue name shared with the OCR consumer.
export const OCR_QUEUE = "document.ocr";

// Publish a document OCR job to RabbitMQ.
export const publishOcrJob = async ({
  documentId,
  versionId,
  storageKey,
  mimeType,
}) => {
  // Validate required job information.
  if (!documentId || !versionId || !storageKey || !mimeType) {
    throw new Error(
      "Document ID, version ID, storage key and MIME type are required."
    );
  }

  const channel = getRabbitMQChannel();

  // Ensure the queue exists and survives broker restarts.
  await channel.assertQueue(OCR_QUEUE, {
    durable: true,
  });

  const jobId = randomUUID();

  // Only metadata is sent through RabbitMQ.
  // The actual document remains in file storage.
  const payload = {
    jobId,
    documentId,
    versionId,
    storageKey,
    mimeType,
    createdAt: new Date().toISOString(),
  };

  const message = Buffer.from(JSON.stringify(payload));

  const published = channel.sendToQueue(
    OCR_QUEUE,
    message,
    {
      persistent: true,
      contentType: "application/json",
      messageId: jobId,
      timestamp: Date.now(),
      type: "DOCUMENT_OCR",
    }
  );

  if (!published) {
    logger.warn("RabbitMQ channel is applying backpressure", {
      queue: OCR_QUEUE,
      jobId,
    });
  }

  logger.info("OCR job published", {
    jobId,
    documentId,
    versionId,
    queue: OCR_QUEUE,
  });

  return {
    jobId,
    queue: OCR_QUEUE,
    published,
  };
};
