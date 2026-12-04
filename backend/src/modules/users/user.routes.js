
import { Router } from "express";

import {
  createUserController,
  getUsersController,
  getUserByIdController,
  updateUserController,
} from "./user.controller.js";

import {
  createUserSchema,
  updateUserSchema,
  userIdParamSchema,
  userQuerySchema,
} from "./user.validation.js";

import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validateRequest.js";

const router = Router();

// All user-management routes require authentication.
router.use(authenticate);

// ==========================================
// USER MANAGEMENT ROUTES
// ==========================================

// GET /api/v1/users
// ADMIN: View all users.
router.get(
  "/",
  authorize("ADMIN","CA"),
  validateRequest(userQuerySchema, "query"),
  getUsersController
);

// POST /api/v1/users
// ADMIN: Create a new user.
router.post(
  "/",
  authorize("ADMIN"),
  validateRequest(createUserSchema),
  createUserController
);

// GET /api/v1/users/:userId
// ADMIN: View a specific user.
router.get(
  "/:userId",
  authorize("ADMIN"),
  validateRequest(userIdParamSchema, "params"),
  getUserByIdController
);

// PATCH /api/v1/users/:userId
// ADMIN: Update user details.
router.patch(
  "/:userId",
  authorize("ADMIN"),
  validateRequest(userIdParamSchema, "params"),
  validateRequest(updateUserSchema),
  updateUserController
);

export default router;
