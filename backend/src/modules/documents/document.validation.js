
import { z } from "zod";

// Document statuses defined in prisma/schema.prisma
const documentStatusSchema = z.enum([
  "UPLOADED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "ARCHIVED",
]);

// Validate metadata when uploading a new document.
export const createDocumentSchema = z.object({
  clientId: z.coerce
    .number()
    .int("Client ID must be an integer.")
    .positive("Client ID must be a positive number.")
    .refine(Number.isSafeInteger, "Invalid client ID."),

  documentName: z.string()
    .trim()
    .min(1, "Document name is required.")
    .max(191, "Document name cannot exceed 191 characters."),

  documentType: z.string()
    .trim()
    .min(1, "Document type is required.")
    .max(100, "Document type cannot exceed 100 characters."),

  description: z.string()
    .trim()
    .max(5000, "Description cannot exceed 5000 characters.")
    .optional(),
});

// Validate metadata updates.
export const updateDocumentSchema = z.object({
  documentName: z.string()
    .trim()
    .min(1, "Document name cannot be empty.")
    .max(191, "Document name cannot exceed 191 characters.")
    .optional(),

  documentType: z.string()
    .trim()
    .min(1, "Document type cannot be empty.")
    .max(100, "Document type cannot exceed 100 characters.")
    .optional(),

  description: z.string()
    .trim()
    .max(5000, "Description cannot exceed 5000 characters.")
    .nullable()
    .optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided for an update."
);

// Validate document ID from route parameters.
export const documentIdParamSchema = z.object({
  documentId: z.string()
    .regex(/^[1-9]\d*$/, "Document ID must be a positive integer.")
    .transform(Number)
    .refine(Number.isSafeInteger, "Invalid document ID."),
});

// Validate document listing filters and pagination.
export const documentQuerySchema = z.object({
  clientId: z.coerce
    .number()
    .int()
    .positive()
    .refine(Number.isSafeInteger)
    .optional(),

  status: documentStatusSchema.optional(),

  search: z.string()
    .trim()
    .max(191, "Search term cannot exceed 191 characters.")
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

// Export all document validation schemas.
export const documentValidationSchemas = {
  create: createDocumentSchema,
  update: updateDocumentSchema,
  params: documentIdParamSchema,
  query: documentQuerySchema,
};
