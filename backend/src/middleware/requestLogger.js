
import environment from "../config/environment.js";

// ==========================================
// REQUEST LOGGER MIDDLEWARE
// ==========================================

export const requestLogger = (req, res, next) => {
  const startTime = process.hrtime.bigint();

  const requestId =
    req.headers["x-request-id"] ||
    `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  req.requestId = requestId;

  // Capture response details when the response finishes.
  res.on("finish", () => {
    const endTime = process.hrtime.bigint();

    const durationMs =
      Number(endTime - startTime) / 1_000_000;

    const logData = {
      requestId,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
      timestamp: new Date().toISOString(),
    };

    // Use error level for server errors.
    if (res.statusCode >= 500) {
      console.error("[HTTP ERROR]", logData);
      return;
    }

    // Use warning level for client errors.
    if (res.statusCode >= 400) {
      console.warn("[HTTP WARNING]", logData);
      return;
    }

    // Log successful requests.
    if (environment.LOG_LEVEL === "debug") {
      console.log("[HTTP REQUEST]", logData);
    }
  });

  next();
};
