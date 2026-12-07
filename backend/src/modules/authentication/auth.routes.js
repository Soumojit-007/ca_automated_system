
import { Router } from "express";

import { login } from "./auth.controller.js";
import { loginSchema } from "./auth.validation.js";
import { validateRequest } from "../../middleware/validateRequest.js";

// ==========================================
// AUTHENTICATION ROUTER
// ==========================================

const router = Router();

// ==========================================
// AUTHENTICATION ENDPOINTS
// ==========================================

// POST /api/v1/auth/login
router.post(
  "/login",
  validateRequest(loginSchema),
  login
);

export default router;
