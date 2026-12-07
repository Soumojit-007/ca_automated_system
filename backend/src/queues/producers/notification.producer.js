
import { randomUUID } from "node:crypto";

import { getRabbitMQChannel } from "../../config/rabbitmq.js";
import logger from "../../utils/logger.js";

import {
  createNotificationRecord,
  markNotificationFailed,
} from "../../modules/notifications/notification.service.js";

export const NOTIFICATION_QUEUE = "notifications";

const ALLOWED_CHANNELS = ["EMAIL", "SMS"];

const ALLOWED_NOTIFICATION_TYPES = [
  "OTP",
  "FILING_APPROVED",
  "FILING_REJECTED",
  "FILING_REMINDER",
  "DOCUMENT_UPLOADED",
  "REPORT_GENERATED",
  "GENERAL",
];

// Publish a notification job to RabbitMQ.
export const publishNotificationJob = async ({
  channel: notificationChannel,
  recipient,
  subject,
  message,
  notificationType,
  metadata = {},
}) => {
  if (!ALLOWED_CHANNELS.includes(notificationChannel)) {
    throw new Error("Unsupported notification channel.");
  }

  if (typeof recipient !== "string" || !recipient.trim()) {
    throw new Error("A valid notification recipient is required.");
  }

  if (typeof message !== "string" || !message.trim()) {
    throw new Error("Notification message cannot be empty.");
  }

  if (!ALLOWED_NOTIFICATION_TYPES.includes(notificationType)) {
    throw new Error("Unsupported notification type.");
  }

  if (
    notificationChannel === "EMAIL" &&
    (typeof subject !== "string" || !subject.trim())
  ) {
    throw new Error("Email notifications require a subject.");
  }

  if (
    !metadata ||
    typeof metadata !== "object" ||
    Array.isArray(metadata)
  ) {
    throw new Error("Notification metadata must be an object.");
  }

  const jobId = randomUUID();

  const payload = {
    jobId,
    channel: notificationChannel,
    recipient: recipient.trim(),
    subject: subject?.trim() ?? null,
    message: message.trim(),
    notificationType,
    metadata,
    createdAt: new Date().toISOString(),
  };

  // Persist the notification before publishing the job.
  await createNotificationRecord(payload);

  try {
    const channel = getRabbitMQChannel();

    await channel.assertQueue(NOTIFICATION_QUEUE, {
      durable: true,
    });

    const published = channel.sendToQueue(
      NOTIFICATION_QUEUE,
      Buffer.from(JSON.stringify(payload)),
      {
        persistent: true,
        contentType: "application/json",
        messageId: jobId,
        timestamp: Date.now(),
        type: "NOTIFICATION",
      }
    );

    if (!published) {
      logger.warn("RabbitMQ channel is applying backpressure", {
        queue: NOTIFICATION_QUEUE,
        jobId,
      });
    }

    logger.info("Notification job published", {
      jobId,
      channel: notificationChannel,
      notificationType,
      queue: NOTIFICATION_QUEUE,
    });

    return {
      jobId,
      queue: NOTIFICATION_QUEUE,
      published,
    };
  } catch (error) {
    try {
      await markNotificationFailed(jobId, error.message);
    } catch (databaseError) {
      logger.error("Failed to update notification after publish error", {
        jobId,
        error: databaseError.message,
      });
    }

    logger.error("Notification publishing failed", {
      jobId,
      error: error.message,
    });

    throw error;
  }
};
