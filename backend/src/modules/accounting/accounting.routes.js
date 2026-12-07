
import { Router } from "express";

import * as accountingController from "./accounting.controller.js";

import {
  createTransactionSchema,
  updateTransactionSchema,
  transactionIdParamSchema,
  transactionQuerySchema,
} from "./accounting.validation.js";

import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validateRequest.js";

const router = Router();

// Every accounting endpoint requires authentication.
router.use(authenticate);

// Only these roles can access accounting operations.
const accountingAccess = authorize(
  "ADMIN",
  "CA",
  "ACCOUNTANT"
);

// POST /api/accounting/transactions
// Create a new financial transaction.
router.post(
  "/transactions",
  accountingAccess,
  validateRequest(createTransactionSchema),
  accountingController.create
);

// GET /api/accounting/transactions
// Retrieve transactions with filters and pagination.
router.get(
  "/transactions",
  accountingAccess,
  validateRequest(transactionQuerySchema, "query"),
  accountingController.getAll
);

// GET /api/accounting/transactions/:transactionId
// Retrieve a specific transaction.
router.get(
  "/transactions/:transactionId",
  accountingAccess,
  validateRequest(transactionIdParamSchema, "params"),
  accountingController.getById
);

// PATCH /api/accounting/transactions/:transactionId
// Update an existing draft transaction.
router.patch(
  "/transactions/:transactionId",
  accountingAccess,
  validateRequest(transactionIdParamSchema, "params"),
  validateRequest(updateTransactionSchema),
  accountingController.update
);

export default router;
