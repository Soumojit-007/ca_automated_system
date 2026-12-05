
import { Router } from "express";

import {
  create,
  getAll,
  getById,
  update,
} from "./document.controller.js";

import {
  createDocumentSchema,
  updateDocumentSchema,
  documentIdParamSchema,
  documentQuerySchema,
} from "./document.validation.js";

import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { uploadDocument } from "../../middleware/uploadMiddleware.js";

const router = Router();

// All document routes require authentication.
router.use(authenticate);

// Roles currently permitted to manage documents.
// Client-assignment checks will be added separately.
const documentAccess = authorize("ADMIN", "CA", "ACCOUNTANT");

// Upload a new document.
router.post(
  "/",
  documentAccess,
  uploadDocument,
  validateRequest(createDocumentSchema),
  create
);

// Retrieve documents with filters and pagination.
router.get(
  "/",
  documentAccess,
  validateRequest(documentQuerySchema, "query"),
  getAll
);

// Retrieve a document by ID.
router.get(
  "/:documentId",
  documentAccess,
  validateRequest(documentIdParamSchema, "params"),
  getById
);

// Update document metadata.
router.patch(
  "/:documentId",
  documentAccess,
  validateRequest(documentIdParamSchema, "params"),
  validateRequest(updateDocumentSchema),
  update
);

export default router;
