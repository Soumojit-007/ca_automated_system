
import { Router } from "express";

import * as reconciliationController from "./reconciliation.controller.js";

import {
  createReconciliationSchema,
  updateReconciliationSchema,
  reconciliationIdParamSchema,
  reconciliationQuerySchema,
} from "./reconciliation.validation.js";

import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validateRequest.js";

const router = Router();

// All reconciliation endpoints require authentication.
router.use(authenticate);

// Allowed roles for reconciliation operations.
const reconciliationAccess = authorize(
  "ADMIN",
  "CA",
  "ACCOUNTANT"
);

// POST /api/reconciliation
// Create a new reconciliation.
router.post(
  "/",
  reconciliationAccess,
  validateRequest(createReconciliationSchema),
  reconciliationController.create
);

// GET /api/reconciliation
// Retrieve reconciliations with filters and pagination.
router.get(
  "/",
  reconciliationAccess,
  validateRequest(reconciliationQuerySchema, "query"),
  reconciliationController.getAll
);

// GET /api/reconciliation/:reconciliationId
// Retrieve a specific reconciliation.
router.get(
  "/:reconciliationId",
  reconciliationAccess,
  validateRequest(reconciliationIdParamSchema, "params"),
  reconciliationController.getById
);

// PATCH /api/reconciliation/:reconciliationId
// Update an existing in-progress reconciliation.
router.patch(
  "/:reconciliationId",
  reconciliationAccess,
  validateRequest(reconciliationIdParamSchema, "params"),
  validateRequest(updateReconciliationSchema),
  reconciliationController.update
);

export default router;
