
import { Router } from "express";

import * as taxController from "./tax.controller.js";

import {
  createTaxRecordSchema,
  updateTaxRecordSchema,
  taxRecordIdParamSchema,
  taxRecordQuerySchema,
} from "./tax.validation.js";

import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validateRequest.js";

const router = Router();

// All tax endpoints require authentication.
router.use(authenticate);

// Allowed roles for tax operations.
const taxAccess = authorize(
  "ADMIN",
  "CA",
  "ACCOUNTANT"
);

// POST /api/tax/records
// Create a new tax record.
router.post(
  "/records",
  taxAccess,
  validateRequest(createTaxRecordSchema),
  taxController.create
);

// GET /api/tax/records
// Retrieve tax records with filters and pagination.
router.get(
  "/records",
  taxAccess,
  validateRequest(taxRecordQuerySchema, "query"),
  taxController.getAll
);

// GET /api/tax/records/:taxRecordId
// Retrieve a specific tax record.
router.get(
  "/records/:taxRecordId",
  taxAccess,
  validateRequest(taxRecordIdParamSchema, "params"),
  taxController.getById
);

// PATCH /api/tax/records/:taxRecordId
// Update an existing draft tax record.
router.patch(
  "/records/:taxRecordId",
  taxAccess,
  validateRequest(taxRecordIdParamSchema, "params"),
  validateRequest(updateTaxRecordSchema),
  taxController.update
);

export default router;
