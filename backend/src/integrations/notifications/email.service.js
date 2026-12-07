
import nodemailer from "nodemailer";

import environment from "../../config/environment.js";
import logger from "../../utils/logger.js";

let transporter = null;

// Check whether SMTP configuration is available.
const isEmailConfigured = () => {
  return Boolean(
    environment.SMTP_HOST &&
    environment.SMTP_PORT &&
    environment.SMTP_USER &&
    environment.SMTP_PASSWORD &&
    environment.SMTP_FROM
  );
};

// Initialize the SMTP transporter only when required.
const getTransporter = () => {
  if (!isEmailConfigured()) {
    const error = new Error(
      "Email service is not configured. Check SMTP environment variables."
    );

    error.statusCode = 503;
    throw error;
  }

  if (!transporter) {
    const port = Number(environment.SMTP_PORT);

    transporter = nodemailer.createTransport({
      host: environment.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: environment.SMTP_USER,
        pass: environment.SMTP_PASSWORD,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });
  }

  return transporter;
};

// Validate recipient email addresses.
const validateRecipients = (recipients) => {
  const list = Array.isArray(recipients)
    ? recipients
    : [recipients];

  if (
    list.length === 0 ||
    list.some(
      (email) =>
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    )
  ) {
    throw new Error("Valid recipient email address(es) are required.");
  }

  return list.map((email) => email.trim());
};

// Send an email.
export const sendEmail = async ({
  to,
  subject,
  text,
  html,
  cc,
  bcc,
  attachments,
}) => {
  if (!subject || typeof subject !== "string" || !subject.trim()) {
    throw new Error("Email subject is required.");
  }

  if (
    (!text || typeof text !== "string") &&
    (!html || typeof html !== "string")
  ) {
    throw new Error("Email text or HTML content is required.");
  }

  const recipients = validateRecipients(to);

  const mailOptions = {
    from: environment.SMTP_FROM,
    to: recipients,
    subject: subject.trim(),
    ...(text && { text }),
    ...(html && { html }),
    ...(cc && { cc }),
    ...(bcc && { bcc }),
    ...(attachments && { attachments }),
  };

  try {
    const activeTransporter = getTransporter();

    const result = await activeTransporter.sendMail(mailOptions);

    logger.info("Email sent successfully", {
      messageId: result.messageId,
      recipientCount: recipients.length,
    });

    return {
      messageId: result.messageId,
      accepted: result.accepted,
      rejected: result.rejected,
    };
  } catch (error) {
    logger.error("Email delivery failed", {
      errorMessage: error.message,
    });

    throw error;
  }
};

// Verify SMTP connectivity and credentials.
export const verifyEmailConnection = async () => {
  try {
    const activeTransporter = getTransporter();

    await activeTransporter.verify();

    logger.info("SMTP connection verified successfully");

    return true;
  } catch (error) {
    logger.error("SMTP connection verification failed", {
      errorMessage: error.message,
    });

    throw error;
  }
};

// Close the SMTP transporter.
export const closeEmailConnection = async () => {
  if (transporter) {
    transporter.close();
    transporter = null;

    logger.info("SMTP transporter closed");
  }
};
