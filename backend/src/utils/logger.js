
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import environment from "../config/environment.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOG_DIRECTORY = path.resolve(__dirname, "../../logs");

const LOG_LEVELS = Object.freeze({
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
});

const configuredLevel = environment.LOG_LEVEL || "info";

const activeLevel =
  LOG_LEVELS[configuredLevel] !== undefined
    ? LOG_LEVELS[configuredLevel]
    : LOG_LEVELS.info;

// Ensure the log directory exists.
fs.mkdirSync(LOG_DIRECTORY, { recursive: true });

const getTimestamp = () => new Date().toISOString();

const serializeError = (error) => ({
  name: error.name,
  message: error.message,
  stack: error.stack,
});

const writeLog = (level, message, metadata = {}) => {
  if (LOG_LEVELS[level] > activeLevel) {
    return;
  }

  const logEntry = {
    timestamp: getTimestamp(),
    level: level.toUpperCase(),
    message:
      message instanceof Error
        ? message.message
        : String(message),
    ...(message instanceof Error && {
      error: serializeError(message),
    }),
    ...metadata,
  };

  const formattedLog = JSON.stringify(logEntry);

  // Always write logs to the console.
  const consoleMethod =
    level === "error"
      ? "error"
      : level === "warn"
        ? "warn"
        : "log";

  console[consoleMethod](formattedLog);

  // Write logs to separate files.
  const fileName =
    level === "error" ? "error.log" : "application.log";

  try {
    fs.appendFileSync(
      path.join(LOG_DIRECTORY, fileName),
      `${formattedLog}\n`,
      "utf8"
    );
  } catch (error) {
    console.error("Failed to write application log:", error);
  }
};

const logger = Object.freeze({
  error: (message, metadata) =>
    writeLog("error", message, metadata),

  warn: (message, metadata) =>
    writeLog("warn", message, metadata),

  info: (message, metadata) =>
    writeLog("info", message, metadata),

  debug: (message, metadata) =>
    writeLog("debug", message, metadata),
});

export default logger;
