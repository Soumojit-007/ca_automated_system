
import jwt from "jsonwebtoken";

import { prisma } from "../config/database.js";
import environment from "../config/environment.js";

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

export const authenticate = async (req, res, next) => {
  try {
    const authorizationHeader = req.headers.authorization;

    // Check whether the Authorization header exists.
    if (!authorizationHeader || !authorizationHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required.",
      });
    }

    // Extract the JWT token.
    const token = authorizationHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    // Verify the JWT token.
    const decoded = jwt.verify(token, environment.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    // Retrieve the authenticated user.
    const user = await prisma.user.findUnique({
      where: {
        userId: Number(decoded.sub),
      },
      select: {
        userId: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    // Check whether the user exists.
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    // Prevent inactive accounts from accessing the system.
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated.",
      });
    }

    // Attach authenticated user to the request.
    req.user = user;

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Authentication token has expired.",
      });
    }

    if (
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    next(error);
  }
};
