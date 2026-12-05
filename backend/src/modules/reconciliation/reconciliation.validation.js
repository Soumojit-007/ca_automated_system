
import { z } from "zod";

// Supported reconciliation statuses from Prisma.
const reconciliationStatusSchema = z.enum([
  "IN_PROGRESS",
  "COMPLETED",
  "REVIEW_REQUIRED",
]);

// Decimal(15, 2) maximum amount.
const MAX_AMOUNT = 9999999999999.99;

const amountSchema = z.coerce
  .number()
  .finite()
  .min(0)
  .max(MAX_AMOUNT);

// Validate positive integer IDs.
const positiveIdSchema = z.coerce
  .number()
  .int()
  .positive()
  .refine(Number.isSafeInteger, "Invalid ID.");

// 1. Create reconciliation.
export const createReconciliationSchema = z.object({
  clientId: positiveIdSchema,

  bankAccountId: positiveIdSchema,

  periodStart: z.coerce.date(),

  periodEnd: z.coerce.date(),

  openingBalance: amountSchema,

  closingBalance: amountSchema,

  notes: z.string()
    .trim()
    .max(5000)
    .optional(),
}).refine(
  (data) => data.periodStart <= data.periodEnd,
  {
    message: "Period start must be before or equal to period end.",
    path: ["periodEnd"],
  }
);

// 2. Update reconciliation details.
export const updateReconciliationSchema = z.object({
  periodStart: z.coerce.date().optional(),

  periodEnd: z.coerce.date().optional(),

  openingBalance: amountSchema.optional(),

  closingBalance: amountSchema.optional(),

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
    !data.periodStart ||
    !data.periodEnd ||
    data.periodStart <= data.periodEnd,
  {
    message: "Period start must be before or equal to period end.",
    path: ["periodEnd"],
  }
);

// 3. Validate reconciliation ID in URL.
export const reconciliationIdParamSchema = z.object({
  reconciliationId: z.string()
    .regex(/^[1-9]\d*$/, "Invalid reconciliation ID.")
    .transform(Number)
    .refine(Number.isSafeInteger, "Invalid reconciliation ID."),
});

// 4. Validate reconciliation filters and pagination.
export const reconciliationQuerySchema = z.object({
  clientId: positiveIdSchema.optional(),

  bankAccountId: positiveIdSchema.optional(),

  status: reconciliationStatusSchema.optional(),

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
}).refine(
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
export const reconciliationValidationSchemas = {
  create: createReconciliationSchema,
  update: updateReconciliationSchema,
  params: reconciliationIdParamSchema,
  query: reconciliationQuerySchema,
};
