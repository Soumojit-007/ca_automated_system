
import { z } from "zod";

// ==========================================
// USER ROLE ENUM
// ==========================================

const userRoleSchema = z.enum([
  "ADMIN",
  "CA",
  "ACCOUNTANT",
  "CLIENT",
]);

// ==========================================
// CREATE USER VALIDATION
// ==========================================

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(100, "Name cannot exceed 100 characters."),

  email: z
    .string()
    .trim()
    .email("Please provide a valid email address.")
    .max(191, "Email cannot exceed 191 characters.")
    .transform((value) => value.toLowerCase()),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters.")
    .max(72, "Password cannot exceed 72 characters."),

  role: userRoleSchema,
});

// ==========================================
// UPDATE USER VALIDATION
// ==========================================

export const updateUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .optional(),

    email: z
      .string()
      .trim()
      .email()
      .max(191)
      .transform((value) => value.toLowerCase())
      .optional(),

    role: userRoleSchema.optional(),

    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided for update.",
    }
  );

// ==========================================
// USER ID PARAMETER VALIDATION
// ==========================================

export const userIdParamSchema = z.object({
  userId: z
    .string()
    .regex(/^[1-9]\d*$/, "User ID must be a positive integer.")
    .transform(Number)
    .refine(Number.isSafeInteger, "Invalid user ID."),
});

// ==========================================
// USER LIST QUERY VALIDATION
// ==========================================

export const userQuerySchema = z.object({
  role: userRoleSchema.optional(),

  isActive: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),
});
