
/**
 * Sends a standardized successful API response.
 *
 * @param {Object} res - Express response object.
 * @param {Object} options - Response configuration.
 * @returns {Object} Express response.
 */
export const sendSuccess = (
  res,
  {
    statusCode = 200,
    message = "Request successful.",
    data = null,
    pagination = undefined,
  } = {}
) => {
  const response = {
    success: true,
    message,
    data,
  };

  if (pagination !== undefined) {
    response.pagination = pagination;
  }

  return res.status(statusCode).json(response);
};

/**
 * Sends a standardized error response.
 *
 * @param {Object} res - Express response object.
 * @param {Object} options - Error configuration.
 * @returns {Object} Express response.
 */
export const sendError = (
  res,
  {
    statusCode = 500,
    message = "An unexpected error occurred.",
    errors = undefined,
  } = {}
) => {
  const response = {
    success: false,
    message,
  };

  if (errors !== undefined) {
    response.errors = errors;
  }

  return res.status(statusCode).json(response);
};

/**
 * Sends a standardized paginated API response.
 *
 * @param {Object} res - Express response object.
 * @param {Object} options - Pagination configuration.
 * @returns {Object} Express response.
 */
export const sendPaginated = (
  res,
  {
    message = "Records retrieved successfully.",
    data = [],
    pagination = {},
    statusCode = 200,
  } = {}
) => {
  return sendSuccess(res, {
    statusCode,
    message,
    data,
    pagination,
  });
};
