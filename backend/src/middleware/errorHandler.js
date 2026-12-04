
import environment from "../config/environment.js";

// ==========================================
// ERROR HANDLER MIDDLEWARE
// ==========================================

export const errorHandler = (error, req, res, next) => {
  let statusCode = error.statusCode || 500;
  let message = error.message || "Internal server error.";
  let details = error.details || undefined;

  // ==========================================
  // PRISMA DATABASE ERRORS
  // ==========================================

  if (error.code === "P2002") {
    statusCode = 409;
    message = "A record with this information already exists.";
  }

  if (error.code === "P2025") {
    statusCode = 404;
    message = "The requested database record was not found.";
  }

  if (error.code === "P2003") {
    statusCode = 400;
    message = "The operation references a record that does not exist.";
  }

  if (error.code === "P2024") {
    statusCode = 503;
    message = "Database connection pool is temporarily unavailable.";
  }

  // ==========================================
  // VALIDATION ERRORS
  // ==========================================

  if (error.name === "ZodError") {
    statusCode = 400;
    message = "Request validation failed.";

    details = error.issues?.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
  }

  // ==========================================
  // SAFE STATUS CODE
  // ==========================================

  if (
    !Number.isInteger(statusCode) ||
    statusCode < 400 ||
    statusCode > 599
  ) {
    statusCode = 500;
  }

  // Never expose internal error messages for server errors.
  if (statusCode >= 500) {
    message = "Internal server error.";
    details = undefined;
  }

  // ==========================================
  // SERVER-SIDE ERROR LOGGING
  // ==========================================

  if (statusCode >= 500) {
    console.error("Server Error:", {
      message: error.message,
      path: req.originalUrl,
      method: req.method,
      stack:
        environment.NODE_ENV === "development"
          ? error.stack
          : undefined,
    });
  }

  // ==========================================
  // STANDARD API ERROR RESPONSE
  // ==========================================

  return res.status(statusCode).json({
    success: false,
    message,
    ...(details && { details }),
    ...(environment.NODE_ENV === "development" &&
      statusCode >= 500 && {
        debug: error.message,
      }),
  });
};
