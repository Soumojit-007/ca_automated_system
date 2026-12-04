
import { z } from "zod";

// ==========================================
// LOGIN VALIDATION
// ==========================================

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address.")
    .max(191, "Email cannot exceed 191 characters.")
    .transform((value) => value.toLowerCase()),

  password: z
    .string()
    .min(1, "Password is required.")
    .max(128, "Password is too long."),
});

// ==========================================
// REFRESH TOKEN VALIDATION
// ==========================================

export const refreshTokenSchema = z.object({
  refreshToken: z
    .string()
    .min(1, "Refresh token is required."),
});

// ==========================================
// VALIDATION MIDDLEWARE SCHEMAS
// ==========================================

export const authValidationSchemas = {
  login: loginSchema,
  refreshToken: refreshTokenSchema,
};
