
import { Router } from "express";

import {
  create,
  getAll,
  getById,
  update,
} from "./report.controller.js";

import {
  createReportSchema,
  updateReportSchema,
  reportIdParamSchema,
  reportQuerySchema,
} from "./report.validation.js";

import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validateRequest.js";

const router = Router();

// All financial reporting routes require authentication.
router.use(authenticate);

// Only authorized accounting personnel can manage financial reports.
router.use(authorize("ADMIN", "CA", "ACCOUNTANT"));

// Create a financial report request.
router.post(
  "/",
  validateRequest({ body: createReportSchema }),
  create
);

// Retrieve all financial reports with filters and pagination.
router.get(
  "/",
  validateRequest({ query: reportQuerySchema }),
  getAll
);

// Retrieve a specific financial report.
router.get(
  "/:reportId",
  validateRequest({ params: reportIdParamSchema }),
  getById
);

// Update a report while it is still being generated.
router.patch(
  "/:reportId",
  validateRequest({
    params: reportIdParamSchema,
    body: updateReportSchema,
  }),
  update
);

export default router;
