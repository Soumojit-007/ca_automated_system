
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { prisma } from "../../config/database.js";
import environment from "../../config/environment.js";

// ==========================================
// USER LOGIN SERVICE
// ==========================================

export const loginUser = async ({ email, password }) => {
  // Find user by email
  const user = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  // Use a generic error to avoid revealing
  // whether an email exists in the system.
  if (!user || !user.isActive) {
    throw new Error("Invalid email or password.");
  }

  // Verify password against stored hash
  const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw new Error("Invalid email or password.");
  }

  // Generate JWT access token
  const accessToken = jwt.sign(
    {
      role: user.role,
    },
    environment.JWT_SECRET,
    {
      subject: String(user.userId),
      expiresIn: environment.JWT_EXPIRES_IN,
      algorithm: "HS256",
    }
  );

  // Return user details without password hash
  return {
    user: {
      userId: user.userId,
      name: user.name,
      email: user.email,
      role: user.role,
    },

    accessToken,
    tokenType: "Bearer",
    expiresIn: environment.JWT_EXPIRES_IN,
  };
};
