
import { z } from "zod";

// ==========================================
// CREATE CLIENT VALIDATION
// ==========================================

export const createClientSchema = z.object({
  clientName: z
    .string()
    .trim()
    .min(2, "Client name must contain at least 2 characters.")
    .max(191, "Client name cannot exceed 191 characters."),

  userId: z
    .number()
    .int()
    .positive()
    .optional(),

  pan: z
    .string()
    .trim()
    .length(10, "PAN must contain exactly 10 characters.")
    .transform((value) => value.toUpperCase())
    .optional()
    .or(z.literal("")),

  gstin: z
    .string()
    .trim()
    .length(15, "GSTIN must contain exactly 15 characters.")
    .transform((value) => value.toUpperCase())
    .optional()
    .or(z.literal("")),

  contact: z
    .string()
    .trim()
    .max(20, "Contact number cannot exceed 20 characters.")
    .optional(),
});

// ==========================================
// UPDATE CLIENT VALIDATION
// ==========================================

export const updateClientSchema = z
  .object({
    clientName: z
      .string()
      .trim()
      .min(2)
      .max(191)
      .optional(),

    userId: z
      .number()
      .int()
      .positive()
      .nullable()
      .optional(),

    pan: z
      .string()
      .trim()
      .length(10)
      .transform((value) => value.toUpperCase())
      .nullable()
      .optional(),

    gstin: z
      .string()
      .trim()
      .length(15)
      .transform((value) => value.toUpperCase())
      .nullable()
      .optional(),

    contact: z
      .string()
      .trim()
      .max(20)
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

// ==========================================
// CLIENT ID PARAMETER VALIDATION
// ==========================================

export const clientIdParamSchema = z.object({
  clientId: z
    .string()
    .regex(/^[1-9]\d*$/, "Client ID must be a positive integer.")
    .transform(Number)
    .refine(Number.isSafeInteger, "Invalid client ID."),
});

// ==========================================
// CLIENT LIST QUERY VALIDATION
// ==========================================

export const clientQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(191)
    .optional(),

  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10),
});
