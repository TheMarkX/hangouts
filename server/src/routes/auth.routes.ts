import { Router } from "express";
import {
  register,
  login,
  refresh,
  logout,
  me,
  sessions,
  revokeSession,
  verifyEmailController,
  resendVerificationController,
  forgotPassword,
  resetPasswordController,
  changePasswordController,
} from "../controllers/auth.controller.js";

import { authenticate } from "../middlewares/authenticate.js";
import { validateBrowserSecurity } from "../middlewares/csrf.js";

import {
  loginRateLimit,
  registerRateLimit,
  refreshRateLimit,
  sensitiveActionRateLimit,
  passwordResetRateLimit,
  verificationRateLimit,
} from "../middlewares/auth-rate-limit.js";

const router = Router();

// Registration and authentication
router.post("/register", validateBrowserSecurity, registerRateLimit, register);
router.post("/login", validateBrowserSecurity, loginRateLimit, login);
router.post("/refresh", validateBrowserSecurity, refreshRateLimit, refresh);
router.post("/logout", validateBrowserSecurity, logout);

// Current user and session management
router.get("/me", authenticate, me);
router.get("/sessions", authenticate, sessions);
router.delete(
  "/sessions/:id",
  validateBrowserSecurity,
  authenticate,
  sensitiveActionRateLimit,
  revokeSession
);

// Email verification
router.post(
  "/verify-email",
  validateBrowserSecurity,
  verificationRateLimit,
  verifyEmailController
);

router.post(
  "/resend-verification",
  validateBrowserSecurity,
  verificationRateLimit,
  resendVerificationController
);

// Password reset
router.post(
  "/forgot-password",
  validateBrowserSecurity,
  passwordResetRateLimit,
  forgotPassword
);

router.post(
  "/reset-password",
  validateBrowserSecurity,
  passwordResetRateLimit,
  resetPasswordController
);

// Password change
router.post(
  "/change-password",
  validateBrowserSecurity,
  authenticate,
  sensitiveActionRateLimit,
  changePasswordController
);

export default router;
