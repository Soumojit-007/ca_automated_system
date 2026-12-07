
import { getRabbitMQChannel } from "../../config/rabbitmq.js";
import { NOTIFICATION_QUEUE } from "../producers/notification.producer.js";
import logger from "../../utils/logger.js";
import {markNotificationProcessing} from "../../modules/notifications/notification.service.js";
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

// Validate incoming notification jobs.
const validateNotificationJob = (job) => {
  return (
    job &&
    typeof job === "object" &&
    typeof job.jobId === "string" &&
    ALLOWED_CHANNELS.includes(job.channel) &&
    typeof job.recipient === "string" &&
    job.recipient.trim().length > 0 &&
    typeof job.message === "string" &&
    job.message.trim().length > 0 &&
    ALLOWED_NOTIFICATION_TYPES.includes(job.notificationType)
  );
};

// Start consuming notification jobs.
export const startNotificationConsumer = async ({
  processNotificationJob,
  prefetch = 1,
} = {}) => {
  if (typeof processNotificationJob !== "function") {
    throw new Error(
      "A notification job processor function is required."
    );
  }

  const channel = getRabbitMQChannel();

  await channel.assertQueue(NOTIFICATION_QUEUE, {
    durable: true,
  });

  await channel.prefetch(prefetch);

  const { consumerTag } = await channel.consume(
    NOTIFICATION_QUEUE,
    async (message) => {
      if (!message) {
        logger.warn("Notification consumer was cancelled by RabbitMQ.");
        return;
      }

      let job;

      try {
        job = JSON.parse(message.content.toString());

        if (!validateNotificationJob(job)) {
          throw new Error("Invalid notification job payload.");
        }
        const processing = await markNotificationProcessing(job.jobId);
        if(!processing){
            logger.warn("Notification job is not in PENDING state, skipping the duplicate job" ,{
                jobId: job.jobId,
            });
            channel.ack(message);
            return;
        }
        logger.info("Processing notification job", {
          jobId: job.jobId,
          channel: job.channel,
          notificationType: job.notificationType,
        });

        await processNotificationJob(job);

        channel.ack(message);

        logger.info("Notification job completed", {
          jobId: job.jobId,
          channel: job.channel,
        });
      } catch (error) {
        logger.error("Notification job processing failed", {
          jobId: job?.jobId ?? message.properties.messageId,
          channel: job?.channel,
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

  logger.info("Notification consumer started", {
    queue: NOTIFICATION_QUEUE,
    consumerTag,
  });

  return {
    consumerTag,

    stop: async () => {
      await channel.cancel(consumerTag);

      logger.info("Notification consumer stopped", {
        consumerTag,
      });
    },
  };
};
