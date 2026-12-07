
import { z } from "zod";

// Supported tax categories from Prisma.
const taxTypeSchema = z.enum([
  "GST",
  "INCOME_TAX",
  "TDS",
  "OTHER",
]);

// Supported tax record statuses from Prisma.
const taxRecordStatusSchema = z.enum([
  "DRAFT",
  "CALCULATED",
  "FILED",
  "AMENDED",
]);

// Decimal(15, 2) maximum supported amount.
const MAX_TAX_AMOUNT = 9999999999999.99;

const taxAmountSchema = z.coerce
  .number()
  .finite()
  .min(0)
  .max(MAX_TAX_AMOUNT);

// GST rate: 0–100%.
const taxRateSchema = z.coerce
  .number()
  .finite()
  .min(0)
  .max(100, "Tax rate cannot exceed 100%.");

// Validate a positive integer ID.
const positiveIdSchema = z.coerce
  .number()
  .int()
  .positive()
  .refine(Number.isSafeInteger, "Invalid ID.");

// 1. Create tax record.
export const createTaxRecordSchema = z.object({
  clientId: positiveIdSchema,

  transactionId: positiveIdSchema
    .nullable()
    .optional(),

  taxType: taxTypeSchema,

  taxPeriodStart: z.coerce.date(),

  taxPeriodEnd: z.coerce.date(),

  taxableAmount: taxAmountSchema,

  // Accepted for non-GST tax records.
  // GST components are calculated by the backend.
  cgstAmount: taxAmountSchema.optional(),

  sgstAmount: taxAmountSchema.optional(),

  igstAmount: taxAmountSchema.optional(),

  totalTaxAmount: taxAmountSchema.optional(),

  taxRate: taxRateSchema
    .nullable()
    .optional(),

  referenceNumber: z.string()
    .trim()
    .max(100)
    .optional(),

  notes: z.string()
    .trim()
    .max(5000)
    .optional(),
})
.superRefine((data, ctx) => {
  if (data.taxType === "GST") {
    if (!data.transactionId) {
      ctx.addIssue({
        code: "custom",
        message: "A linked transaction is required for GST records.",
        path: ["transactionId"],
      });
    }

    if (data.taxRate === undefined || data.taxRate === null) {
      ctx.addIssue({
        code: "custom",
        message: "GST rate is required.",
        path: ["taxRate"],
      });
    }
  }

  if (
    data.taxType !== "GST" &&
    data.totalTaxAmount === undefined
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Total tax amount is required.",
      path: ["totalTaxAmount"],
    });
  }

  if (data.taxPeriodStart > data.taxPeriodEnd) {
    ctx.addIssue({
      code: "custom",
      message: "Tax period start must be before or equal to tax period end.",
      path: ["taxPeriodEnd"],
    });
  }
});

// 2. Update an existing tax record.
export const updateTaxRecordSchema = z.object({
  taxType: taxTypeSchema.optional(),

  taxPeriodStart: z.coerce.date().optional(),

  taxPeriodEnd: z.coerce.date().optional(),

  taxableAmount: taxAmountSchema.optional(),

  // GST components are recalculated by the backend.
  totalTaxAmount: taxAmountSchema.optional(),

  taxRate: taxRateSchema
    .nullable()
    .optional(),

  referenceNumber: z.string()
    .trim()
    .max(100)
    .nullable()
    .optional(),

  notes: z.string()
    .trim()
    .max(5000)
    .nullable()
    .optional(),
})
.refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided for update.",
  }
)
.refine(
  (data) =>
    !data.taxPeriodStart ||
    !data.taxPeriodEnd ||
    data.taxPeriodStart <= data.taxPeriodEnd,
  {
    message: "Tax period start must be before or equal to tax period end.",
    path: ["taxPeriodEnd"],
  }
);

// 3. Validate tax record ID in URL.
export const taxRecordIdParamSchema = z.object({
  taxRecordId: z.string()
    .regex(/^[1-9]\d*$/, "Invalid tax record ID.")
    .transform(Number)
    .refine(Number.isSafeInteger, "Invalid tax record ID."),
});

// 4. Validate filters and pagination.
export const taxRecordQuerySchema = z.object({
  clientId: positiveIdSchema.optional(),

  taxType: taxTypeSchema.optional(),

  status: taxRecordStatusSchema.optional(),

  search: z.string()
    .trim()
    .max(100)
    .optional(),

  page: z.coerce.number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(10),
});

// Export all schemas together.
export const taxValidationSchemas = {
  create: createTaxRecordSchema,
  update: updateTaxRecordSchema,
  params: taxRecordIdParamSchema,
  query: taxRecordQuerySchema,
};
