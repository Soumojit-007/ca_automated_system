import logger from "../utils/logger.js";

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
import {
  markNotificationFailed,
  markNotificationSent,
} from "../modules/notifications/notification.service.js";
// import { join } from "@prisma/client/runtime/client";
const validateNotificationJob = (job) => {
  if (!job || typeof job !== "object" || Array.isArray(job)) {
    throw new Error("Invalid notification job payload.");
  }

  const {
    jobId,
    channel,
    recipient,
    subject,
    message,
    notificationType,
    metadata = {},
  } = job;
  
  if (typeof jobId !== "string" || !jobId.trim()) {
    throw new Error("A valid notification job ID is required.");
  }

  if (!ALLOWED_CHANNELS.includes(channel)) {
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

  if (channel === "EMAIL" && (typeof subject !== "string" || !subject.trim())) {
    throw new Error("Email notifications require a subject.");
  }

  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    throw new Error("Notification metadata must be an object.");
  }

  return {
    jobId: jobId.trim(),
    channel,
    recipient: recipient.trim(),
    subject: subject?.trim() ?? null,
    message: message.trim(),
    notificationType,
    metadata,
  };
};

// Create a notification processor using the delivery services.


export const createNotificationProcessor = ({ sendEmail, sendSms } = {}) => {
  if (typeof sendEmail !== "function") {
    throw new Error("An email delivery function is required.");
  }

  if (typeof sendSms !== "function") {
    throw new Error("An SMS delivery function is required.");
  }

  return async (job) => {
    let notification;

    try {
      notification = validateNotificationJob(job);

      const {
        jobId,
        channel,
        recipient,
        subject,
        message,
        notificationType,
        metadata,
      } = notification;

      logger.info("Notification worker started", {
        jobId,
        channel,
        notificationType,
      });

      let deliveryResult;

      if (channel === "EMAIL") {
        deliveryResult = await sendEmail({
          to: recipient,
          subject,
          text: message,
          metadata,
        });
      } else if (channel === "SMS") {
        deliveryResult = await sendSms({
          to: recipient,
          message,
          metadata,
        });
      }

      await markNotificationSent(
        jobId,
        deliveryResult?.messageId ?? null
      );

      logger.info("Notification delivered successfully", {
        jobId,
        channel,
        notificationType,
      });

      return {
        jobId,
        channel,
        notificationType,
        delivered: true,
        deliveryResult,
        processedAt: new Date().toISOString(),
      };

    } catch (error) {
      const jobId = notification?.jobId ?? job?.jobId;

      logger.error("Notification worker failed", {
        jobId,
        channel: notification?.channel ?? job?.channel,
        notificationType:
          notification?.notificationType ?? job?.notificationType,
        error: error.message,
      });

      if (typeof jobId === "string" && jobId.trim()) {
        try {
          await markNotificationFailed(jobId, error.message);
        } catch (databaseError) {
          logger.error("Failed to persist notification failure", {
            jobId,
            error: databaseError.message,
          });
        }
      }

      throw error;
    }
  };
};

