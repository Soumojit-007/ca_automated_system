
import logger from "../../utils/logger.js";

let smsProvider = null;

// Validate international phone numbers in E.164 format.
const validatePhoneNumber = (phoneNumber) => {
  if (
    typeof phoneNumber !== "string" ||
    !/^\+[1-9]\d{7,14}$/.test(phoneNumber)
  ) {
    throw new Error(
      "Phone number must be in valid international E.164 format."
    );
  }

  return phoneNumber;
};

// Register an SMS provider adapter.
// The adapter must implement an asynchronous sendMessage() method.
export const configureSmsProvider = (provider) => {
  if (
    !provider ||
    typeof provider.sendMessage !== "function"
  ) {
    throw new Error(
      "SMS provider must implement an asynchronous sendMessage() method."
    );
  }

  smsProvider = provider;

  logger.info("SMS provider configured successfully");
};

// Send an SMS through the configured provider.
export const sendSms = async ({
  to,
  message,
}) => {
  const phoneNumber = validatePhoneNumber(to);

  if (
    typeof message !== "string" ||
    !message.trim()
  ) {
    throw new Error("SMS message cannot be empty.");
  }

  if (message.length > 1600) {
    throw new Error(
      "SMS message exceeds the maximum supported length."
    );
  }

  if (!smsProvider) {
    const error = new Error(
      "SMS provider has not been configured."
    );

    error.statusCode = 503;
    throw error;
  }

  try {
    const result = await smsProvider.sendMessage({
      to: phoneNumber,
      message: message.trim(),
    });

    logger.info("SMS submitted successfully", {
      recipient: `${phoneNumber.slice(0, 3)}******`,
      providerMessageId: result?.messageId ?? null,
    });

    return {
      success: true,
      messageId: result?.messageId ?? null,
      status: result?.status ?? "SUBMITTED",
    };
  } catch (error) {
    logger.error("SMS delivery request failed", {
      errorMessage: error.message,
    });

    throw error;
  }
};

// Remove the currently configured provider.
export const disconnectSmsProvider = () => {
  smsProvider = null;

  logger.info("SMS provider disconnected");
};
