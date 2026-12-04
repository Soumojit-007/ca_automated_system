
const VALID_ROLES = [
  "ADMIN",
  "CA",
  "ACCOUNTANT",
  "CLIENT",
];

// ==========================================
// ROLE-BASED AUTHORIZATION MIDDLEWARE
// ==========================================

export const authorize = (...allowedRoles) => {
  // Validate configured roles when defining the route.
  if (
    allowedRoles.length === 0 ||
    allowedRoles.some((role) => !VALID_ROLES.includes(role))
  ) {
    throw new Error("Invalid authorization role configuration.");
  }

  return (req, res, next) => {
    // Authentication must run before authorization.
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    // Check whether the authenticated user's role is permitted.
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
    }

    next();
  };
};
