
import { Router } from "express";

import {
  create,
  getAll,
  getById,
  update,
} from "./filing.controller.js";

import {
  createFilingSchema,
  updateFilingSchema,
  filingIdParamSchema,
  filingQuerySchema,
} from "./filing.validation.js";

import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validateRequest.js";

const router = Router();

// All filing endpoints require authentication.
router.use(authenticate);

// Only authorized accounting personnel can manage filings.
router.use(authorize("ADMIN", "CA", "ACCOUNTANT"));

// Create a filing.
router.post(
  "/",
  validateRequest({ body: createFilingSchema }),
  create
);

// Retrieve all filings with filters and pagination.
router.get(
  "/",
  validateRequest({ query: filingQuerySchema }),
  getAll
);

// Retrieve a specific filing.
router.get(
  "/:filingId",
  validateRequest({ params: filingIdParamSchema }),
  getById
);

// Update an existing draft filing.
router.patch(
  "/:filingId",
  validateRequest({
    params: filingIdParamSchema,
    body: updateFilingSchema,
  }),
  update
);

export default router;
