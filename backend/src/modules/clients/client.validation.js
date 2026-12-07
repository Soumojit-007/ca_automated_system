
import { z } from "zod";
import { validateGSTIN } from "../../integrations/gst/gst.service.js";

// ==========================================
// SHARED GSTIN VALIDATION
// ==========================================

const gstinSchema = z.preprocess(
  (value) => {
    if (typeof value === "string") {
      const trimmed = value.trim();
      return trimmed === "" ? null : trimmed.toUpperCase();
    }

    return value;
  },
  z.string()
    .refine((value) => validateGSTIN(value).valid, {
      message: "Invalid GSTIN format or state code.",
    })
    .nullable()
);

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

  gstin: gstinSchema.optional(),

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

    gstin: gstinSchema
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

