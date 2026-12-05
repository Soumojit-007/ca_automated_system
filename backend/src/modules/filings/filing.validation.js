
import { z } from "zod";

// Supported filing categories.
export const filingTypeSchema = z.enum([
  "GSTR1",
  "GSTR3B",
  "INCOME_TAX_RETURN",
  "TDS_RETURN",
  "OTHER",
]);

// Filing lifecycle statuses.
export const filingStatusSchema = z.enum([
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "REJECTED",
  "SUBMITTED",
  "ACKNOWLEDGED",
  "FAILED",
]);

// Reusable date validation.
const dateSchema = z.coerce.date({
  error: "A valid date is required.",
});

// Reusable filing-period validation.
const filingPeriodSchema = z
  .object({
    periodStart: dateSchema,
    periodEnd: dateSchema,
  })
  .refine(
    (data) => data.periodEnd >= data.periodStart,
    {
      message: "Period end must be on or after period start.",
      path: ["periodEnd"],
    }
  );

// Create filing validation.
export const createFilingSchema = z
  .object({
    clientId: z.coerce
      .number()
      .int()
      .positive(),

    filingType: filingTypeSchema,

    periodStart: dateSchema,

    periodEnd: dateSchema,

    dueDate: dateSchema.optional(),

    remarks: z
      .string()
      .trim()
      .max(2000)
      .optional(),
  })
  .refine(
    (data) => data.periodEnd >= data.periodStart,
    {
      message: "Period end must be on or after period start.",
      path: ["periodEnd"],
    }
  );

// Update filing details.
// Status transitions will be handled separately
// through the filing workflow.
export const updateFilingSchema = z
  .object({
    filingType: filingTypeSchema.optional(),

    periodStart: dateSchema.optional(),

    periodEnd: dateSchema.optional(),

    dueDate: dateSchema.nullable().optional(),

    remarks: z
      .string()
      .trim()
      .max(2000)
      .nullable()
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided.",
    }
  )
  .refine(
    (data) =>
      !data.periodStart ||
      !data.periodEnd ||
      data.periodEnd >= data.periodStart,
    {
      message: "Period end must be on or after period start.",
      path: ["periodEnd"],
    }
  );

// Filing ID validation.
export const filingIdParamSchema = z.object({
  filingId: z.coerce
    .number()
    .int()
    .positive(),
});

// Filing list filters and pagination.
export const filingQuerySchema = z.object({
  clientId: z.coerce
    .number()
    .int()
    .positive()
    .optional(),

  filingType: filingTypeSchema.optional(),

  status: filingStatusSchema.optional(),

  periodStart: dateSchema.optional(),

  periodEnd: dateSchema.optional(),

  page: z.coerce
    .number()
    .int()
    .positive()
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10),
});
