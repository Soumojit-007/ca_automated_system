
import { Router } from "express";

import {
  createClientController,
  getClientsController,
  getClientByIdController,
  updateClientController,
} from "./client.controller.js";

import {
  createClientSchema,
  updateClientSchema,
  clientIdParamSchema,
  clientQuerySchema,
} from "./client.validation.js";

import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validateRequest.js";

const router = Router();

// All client-management routes require authentication.
router.use(authenticate);

// ==========================================
// CLIENT MANAGEMENT ROUTES
// ==========================================

// GET /api/v1/clients
// ADMIN and CA: View clients.
router.get(
  "/",
  authorize("ADMIN", "CA"),
  validateRequest(clientQuerySchema, "query"),
  getClientsController
);

// POST /api/v1/clients
// ADMIN and CA: Create a client.
router.post(
  "/",
  authorize("ADMIN", "CA"),
  validateRequest(createClientSchema),
  createClientController
);

// GET /api/v1/clients/:clientId
// ADMIN and CA: View a specific client.
router.get(
  "/:clientId",
  authorize("ADMIN", "CA"),
  validateRequest(clientIdParamSchema, "params"),
  getClientByIdController
);

// PATCH /api/v1/clients/:clientId
// ADMIN and CA: Update client information.
router.patch(
  "/:clientId",
  authorize("ADMIN", "CA"),
  validateRequest(clientIdParamSchema, "params"),
  validateRequest(updateClientSchema),
  updateClientController
);

export default router;
