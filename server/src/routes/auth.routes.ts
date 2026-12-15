import { Router } from "express";

import {
  register,
  login,
  logout,
  refresh,
  me,
} from "../controllers/auth.controller.js";

import { authenticate } from "../middlewares/authenticate.js";
import { validateAuthOrigin } from "../middlewares/auth-origin.js";

import {
  loginRateLimit,
  registerRateLimit,
  refreshRateLimit,
} from "../middlewares/auth-rate-limit.js";

const router = Router();

// Registration
router.post(
  "/register",
  validateAuthOrigin,
  registerRateLimit,
  register
);

// Login
router.post(
  "/login",
  validateAuthOrigin,
  loginRateLimit,
  login
);

// Refresh session
router.post(
  "/refresh",
  validateAuthOrigin,
  refreshRateLimit,
  refresh
);

// Logout current session
router.post(
  "/logout",
  validateAuthOrigin,
  authenticate,
  logout
);

// Retrieve current authenticated user
router.get(
  "/me",
  authenticate,
  me
);

export default router;
