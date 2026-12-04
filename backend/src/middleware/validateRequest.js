
const VALID_TARGETS = ["body", "params", "query"];

// ==========================================
// REQUEST VALIDATION MIDDLEWARE
// ==========================================

export const validateRequest = (schema, target = "body") => {
  if (!VALID_TARGETS.includes(target)) {
    throw new Error(
      `Invalid validation target: ${target}`
    );
  }

  return (req, res, next) => {
    try {
      // Get the request data to validate.
      const requestData = req[target];

      // Validate and transform the request data.
      const result = schema.safeParse(requestData);

      // Return validation errors if the data is invalid.
      if (!result.success) {
        const error = new Error(
          "Request validation failed."
        );

        error.statusCode = 400;
        error.details = result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        }));

        return next(error);
      }

      // Replace the request property with validated data.
      // This also preserves Zod transformations and defaults.
      Object.defineProperty(req, target, {
        value: result.data,
        writable: true,
        configurable: true,
        enumerable: true,
      });

      next();
    } catch (error) {
      next(error);
    }
  };
};
