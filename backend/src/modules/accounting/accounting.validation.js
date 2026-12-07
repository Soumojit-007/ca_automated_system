
import { z } from "zod";

// Transaction enums defined in prisma/schema.prisma.
const transactionTypeSchema = z.enum([
  "INCOME",
  "EXPENSE",
  "TRANSFER",
  "ADJUSTMENT",
]);

const transactionStatusSchema = z.enum([
  "DRAFT",
  "POSTED",
  "VOID",
]);

import {validateGSTIN} from "../../integrations/gst/gst.service.js";
// Maximum value for Decimal(15, 2).
const MAX_TRANSACTION_AMOUNT = 9999999999999.99;

// Validate monetary amounts.
const amountSchema = z.coerce
  .number()
  .finite("Amount must be a valid number.")
  .positive("Amount must be greater than zero.")
  .max(
    MAX_TRANSACTION_AMOUNT,
    "Amount exceeds the maximum permitted value."
  );
const supplierGstinSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .refine((value) => validateGSTIN(value).valid, {
    message: "Invalid supplier GSTIN format or state code.",
});

const stateCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{2}$/, "State code must contain exactly 2 digits.");

// Validate transaction creation.
export const createTransactionSchema = z.object({
  clientId: z.coerce
    .number()
    .int("Client ID must be an integer.")
    .positive("Client ID must be positive.")
    .refine(Number.isSafeInteger, "Invalid client ID."),

  transactionType: transactionTypeSchema,

  referenceNumber: z.string()
    .trim()
    .max(100, "Reference number cannot exceed 100 characters.")
    .optional(),

  description: z.string()
    .trim()
    .min(1, "Transaction description is required."),

  category: z.string()
    .trim()
    .max(100, "Category cannot exceed 100 characters.")
    .optional(),

  amount: amountSchema,

  taxAmount: z.coerce
    .number()
    .finite("Tax amount must be a valid number.")
    .min(0, "Tax amount cannot be negative.")
    .max(MAX_TRANSACTION_AMOUNT)
    .optional(),

  currency: z.string()
    .trim()
    .length(3, "Currency must contain exactly 3 characters.")
    .transform((value) => value.toUpperCase())
    .optional(),
    supplierGstin: supplierGstinSchema.optional(),
    supplierStateCode: stateCodeSchema.optional(),
    placeOfSupplyStateCode: stateCodeSchema.optional(),

  transactionDate: z.coerce
    .date()
    .refine(
      (date) => !Number.isNaN(date.getTime()),
      "Invalid transaction date."
    ),
});

// Validate transaction updates.
export const updateTransactionSchema = z.object({
  transactionType: transactionTypeSchema.optional(),

  referenceNumber: z.string()
    .trim()
    .max(100)
    .nullable()
    .optional(),

  description: z.string()
    .trim()
    .min(1, "Description cannot be empty.")
    .optional(),

  category: z.string()
    .trim()
    .max(100)
    .nullable()
    .optional(),

  amount: amountSchema.optional(),

  taxAmount: z.coerce
    .number()
    .finite()
    .min(0, "Tax amount cannot be negative.")
    .max(MAX_TRANSACTION_AMOUNT)
    .optional(),

  currency: z.string()
    .trim()
    .length(3)
    .transform((value) => value.toUpperCase())
    .optional(),

    supplierGstin: supplierGstinSchema.nullable().optional(),
    supplierStateCode: stateCodeSchema.nullable().optional(),
    placeOfSupplyStateCode: stateCodeSchema.nullable().optional(),

  transactionDate: z.coerce.date().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided for an update."
);

// Validate transaction ID from route parameters.
export const transactionIdParamSchema = z.object({
  transactionId: z.string()
    .regex(
      /^[1-9]\d*$/,
      "Transaction ID must be a positive integer."
    )
    .transform(Number)
    .refine(Number.isSafeInteger, "Invalid transaction ID."),
});

// Validate transaction listing filters.
export const transactionQuerySchema = z.object({
  clientId: z.coerce
    .number()
    .int()
    .positive()
    .refine(Number.isSafeInteger)
    .optional(),

  transactionType: transactionTypeSchema.optional(),

  status: transactionStatusSchema.optional(),

  search: z.string()
    .trim()
    .max(191)
    .optional(),

  dateFrom: z.coerce.date().optional(),

  dateTo: z.coerce.date().optional(),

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
}).refine(
  (data) =>
    !data.dateFrom ||
    !data.dateTo ||
    data.dateFrom <= data.dateTo,
  {
    message: "Start date cannot be later than end date.",
    path: ["dateFrom"],
  }
);

// Export all accounting validation schemas.
export const accountingValidationSchemas = {
  create: createTransactionSchema,
  update: updateTransactionSchema,
  params: transactionIdParamSchema,
  query: transactionQuerySchema,
};
