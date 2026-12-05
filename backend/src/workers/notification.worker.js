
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

// Create a notification processor using the delivery services.
export const createNotificationProcessor = ({
  sendEmail,
  sendSms,
}) => {
  if (typeof sendEmail !== "function") {
    throw new Error("An email delivery function is required.");
  }

  if (typeof sendSms !== "function") {
    throw new Error("An SMS delivery function is required.");
  }

  // Process one notification job.
  return async (job) => {
    const {
      jobId,
      channel,
      recipient,
      subject,
      message,
      notificationType,
      metadata = {},
    } = job;

    logger.info("Notification worker started", {
      jobId,
      channel,
      notificationType,
    });

    try {
      if (
        !jobId ||
        !recipient ||
        !message ||
        !notificationType
      ) {
        throw new Error("Required notification fields are missing.");
      }

      if (!ALLOWED_CHANNELS.includes(channel)) {
        throw new Error("Unsupported notification channel.");
      }

      if (!ALLOWED_NOTIFICATION_TYPES.includes(notificationType)) {
        throw new Error("Unsupported notification type.");
      }

      let deliveryResult;

      if (channel === "EMAIL") {
        if (!subject || !subject.trim()) {
          throw new Error("Email notifications require a subject.");
        }

        deliveryResult = await sendEmail({
          to: recipient,
          subject,
          text: message,
          metadata,
        });
      }

      if (channel === "SMS") {
        deliveryResult = await sendSms({
          to: recipient,
          message,
          metadata,
        });
      }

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
      logger.error("Notification worker failed", {
        jobId,
        channel,
        notificationType,
        error: error.message,
      });

      throw error;
    }
  };
};
