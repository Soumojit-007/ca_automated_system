
import { z } from "zod";

// Supported report types from Prisma.
const financialReportTypeSchema = z.enum([
  "PROFIT_AND_LOSS",
  "BALANCE_SHEET",
  "CASH_FLOW",
  "TRIAL_BALANCE",
  "GENERAL_LEDGER",
]);

// Supported report statuses from Prisma.
const financialReportStatusSchema = z.enum([
  "GENERATING",
  "GENERATED",
  "FAILED",
]);

// Supported output formats.
const reportFormatSchema = z.enum([
  "PDF",
  "XLSX",
  "CSV",
]);

// Validate positive integer IDs.
const positiveIdSchema = z.coerce
  .number()
  .int()
  .positive()
  .refine(Number.isSafeInteger, "Invalid ID.");

// 1. Create a financial report.
export const createReportSchema = z.object({
  clientId: positiveIdSchema,

  reportType: financialReportTypeSchema,

  periodStart: z.coerce.date(),

  periodEnd: z.coerce.date(),

  fileFormat: reportFormatSchema.optional(),
}).refine(
  (data) => data.periodStart <= data.periodEnd,
  {
    message: "Period start must be before or equal to period end.",
    path: ["periodEnd"],
  }
);

// 2. Update report metadata.
export const updateReportSchema = z.object({
  fileFormat: reportFormatSchema.optional(),
})
.refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided for update.",
  }
);

// 3. Validate report ID in URL.
export const reportIdParamSchema = z.object({
  reportId: z.string()
    .regex(/^[1-9]\d*$/, "Invalid report ID.")
    .transform(Number)
    .refine(Number.isSafeInteger, "Invalid report ID."),
});

// 4. Validate report filters and pagination.
export const reportQuerySchema = z.object({
  clientId: positiveIdSchema.optional(),

  reportType: financialReportTypeSchema.optional(),

  status: financialReportStatusSchema.optional(),

  periodStart: z.coerce.date().optional(),

  periodEnd: z.coerce.date().optional(),

  page: z.coerce.number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(10),
})
.refine(
  (data) =>
    !data.periodStart ||
    !data.periodEnd ||
    data.periodStart <= data.periodEnd,
  {
    message: "Period start must be before or equal to period end.",
    path: ["periodEnd"],
  }
);

// Export all validation schemas.
export const reportValidationSchemas = {
  create: createReportSchema,
  update: updateReportSchema,
  params: reportIdParamSchema,
  query: reportQuerySchema,
};
