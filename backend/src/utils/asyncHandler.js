
/**
 * Wraps an asynchronous Express route handler.
 *
 * Automatically forwards rejected promises to Express
 * error-handling middleware using next(error).
 *
 * @param {Function} requestHandler - Async Express handler.
 * @returns {Function} Express-compatible middleware.
 */
const asyncHandler = (requestHandler) => {
  return (req, res, next) => {
    Promise.resolve(requestHandler(req, res, next)).catch(next);
  };
};

export default asyncHandler;
