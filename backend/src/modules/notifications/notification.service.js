
import { prisma } from "../../config/database.js";
import logger from "../../utils/logger.js";

const notificationSelect = {
  notificationId: true,
  jobId: true,
  channel: true,
  recipient: true,
  subject: true,
  notificationType: true,
  status: true,
  providerMessageId: true,
  failureReason: true,
  sentAt: true,
  createdAt: true,
  updatedAt: true,
};

// Create a notification record before processing.
export const createNotificationRecord = async ({
  jobId,
  channel,
  recipient,
  subject,
  message,
  notificationType,
  metadata = {},
}) => {
  const notification = await prisma.notification.create({
    data: {
      jobId,
      channel,
      recipient,
      subject,
      message,
      notificationType,
      metadata,
      status: "PENDING",
    },
    select: notificationSelect,
  });

  logger.info("Notification record created", {
    jobId,
    notificationId: notification.notificationId,
  });

  return notification;
};

// Mark a notification as currently processing.
export const markNotificationProcessing = async (jobId) => {
  const result = await prisma.notification.updateMany({
    where: {
      jobId,
      status: "PENDING",
    },
    data: {
      status: "PROCESSING",
    },
  });

  if (result.count === 0) {
    logger.warn("Notification was not moved to PROCESSING", {
      jobId,
    });
  }

  return result.count > 0;
};

// Mark a notification as successfully delivered.
export const markNotificationSent = async (
  jobId,
  providerMessageId = null
) => {
  const notification = await prisma.notification.update({
    where: { jobId },
    data: {
      status: "SENT",
      providerMessageId,
      failureReason: null,
      sentAt: new Date(),
    },
    select: notificationSelect,
  });

  logger.info("Notification status updated to SENT", {
    jobId,
    notificationId: notification.notificationId,
  });

  return notification;
};

// Mark a notification as failed.
export const markNotificationFailed = async (
  jobId,
  failureReason
) => {
  const notification = await prisma.notification.update({
    where: { jobId },
    data: {
      status: "FAILED",
      failureReason:
        typeof failureReason === "string"
          ? failureReason
          : "Notification delivery failed.",
    },
    select: notificationSelect,
  });

  logger.warn("Notification status updated to FAILED", {
    jobId,
    notificationId: notification.notificationId,
  });

  return notification;
};

// Retrieve a notification by its job ID.
export const getNotificationByJobId = async (jobId) => {
  return prisma.notification.findUnique({
    where: { jobId },
    select: notificationSelect,
  });
};
