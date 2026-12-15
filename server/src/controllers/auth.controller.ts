import type { Request, Response } from "express";
import { z } from "zod";
import {
  loginUser,
  refreshUserSession,
  logoutByRefreshToken,
  listUserSessions,
  revokeUserSession,
  AuthError,
} from "../services/auth.service.js";
import {
  registerWithVerification,
  verifyEmail,
  resendVerification,
  requestPasswordReset,
  resetPassword,
  changePassword,
} from "../services/account.service.js";
import { getCurrentUser } from "../services/user.service.js";
import { authConfig } from "../config/auth.js";
import { setAuthCookies, clearAuthCookies } from "../utils/cookies.js";
import { securityLog } from "../utils/security-log.js";

const emailSchema = z
  .string()
  .trim()
  .max(254)
  .pipe(z.email())
  .transform((value: string) => value.toLowerCase());

const passwordSchema = z.string()
  .min(12)
  .max(128)
  .regex(/[a-z]/)
  .regex(/[A-Z]/)
  .regex(/\d/);

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
}) satisfies z.ZodType<{
  email: string;
  password: string;
}>;

function handleError(res: Response, error: unknown) {
  if (error instanceof AuthError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  securityLog.error({
    event: "authentication_operation_failed",
    details: {
      errorType:
        error instanceof Error ? error.name : "UnknownError",
    },
  });

  res.status(500).json({
    success: false,
    message: "An unexpected error occurred.",
  });
}

function requestInfo(req: Request) {
  return {
    ip: req.ip,
    headers: req.headers,
  };
}

export async function register(req: Request, res: Response) {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid registration details.",
        errors: parsed.error.issues.map(issue => ({
          field: String(issue.path[0] || ""),
          message: issue.message,
        })),
      });
      return;
    }

    await registerWithVerification(
      parsed.data.email,
      parsed.data.password
    );

    securityLog.info({
  event: "registration_requested",
  ipAddress: req.ip,
});

    res.status(202).json({
      success: true,
      message: "If registration is available for this address, a verification email will be sent.",
    });
  } catch (error) {
    handleError(res, error);
  }
}

export async function login(req: Request, res: Response) {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    const result = await loginUser(parsed.data, requestInfo(req));

    securityLog.info({
  event: "login_success",
  userId: result.user.id,
  ipAddress: req.ip,
});

    setAuthCookies(
      res,
      result.accessToken,
      result.refreshToken,
      result.expiresAt
    );

    res.status(200).json({
      success: true,
      message: "Login successful.",
      data: { user: result.user },
    });
  } catch (error) {
  securityLog.warn({
    event: "login_failed",
    ipAddress: req.ip,
    details: {
      errorType:
        error instanceof Error ? error.name : "UnknownError",
    },
  });
    handleError(res, error);
  }
}

export async function refresh(req: Request, res: Response) {
  try {
    const token = req.cookies?.[authConfig.refreshCookieName];

    if (typeof token !== "string" || token.length !== 128) {
      clearAuthCookies(res);
      res.status(401).json({
        success: false,
        message: "Refresh token is missing or invalid.",
      });
      return;
    }

    const result = await refreshUserSession(token);

    setAuthCookies(
      res,
      result.accessToken,
      result.refreshToken,
      result.refreshExpiresAt
    );

    res.status(200).json({
      success: true,
      data: { user: result.user },
    });
  } catch (error) {
    clearAuthCookies(res);
    handleError(res, error);
  }
}

export async function logout(req: Request, res: Response) {
  try {
    const token = req.cookies?.[authConfig.refreshCookieName];

    await logoutByRefreshToken(
      typeof token === "string" ? token : undefined
    );

    clearAuthCookies(res);

    res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    clearAuthCookies(res);
    handleError(res, error);
  }
}

export async function me(req: Request, res: Response) {
  try {
    const user = await getCurrentUser(req.auth!.userId);

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    handleError(res, error);
  }
}

export async function sessions(req: Request, res: Response) {
  try {
    const data = await listUserSessions(req.auth!.userId);

    res.status(200).json({ success: true, data });
  } catch (error) {
    handleError(res, error);
  }
}

export async function revokeSession(req: Request, res: Response) {
  try {
    const id = z.uuid().safeParse(req.params.id);

    if (!id.success) {
      res.status(400).json({ success: false, message: "Invalid session ID." });
      return;
    }

    await revokeUserSession(req.auth!.userId, id.data);

    res.status(200).json({
      success: true,
      message: "Session revoked.",
    });
  } catch (error) {
    handleError(res, error);
  }
}

export async function verifyEmailController(req: Request, res: Response) {
  try {
    const parsed = z.string().min(128).max(128).safeParse(req.body.token);

    if (!parsed.success) {
      res.status(400).json({ success: false, message: "Invalid verification token." });
      return;
    }

    await verifyEmail(parsed.data);

    res.status(200).json({
      success: true,
      message: "Email verified. You can now sign in.",
    });
  } catch (error) {
    handleError(res, error);
  }
}

export async function resendVerificationController(req: Request, res: Response) {
  try {
    const parsed = emailSchema.safeParse(req.body.email);

    if (!parsed.success) {
      res.status(400).json({ success: false, message: "Enter a valid email address." });
      return;
    }

    await resendVerification(parsed.data);

    res.status(202).json({
      success: true,
      message: "If the account requires verification, an email will be sent.",
    });
  } catch (error) {
    handleError(res, error);
  }
}

export async function forgotPassword(req: Request, res: Response) {
  try {
    const parsed = emailSchema.safeParse(req.body.email);

    if (!parsed.success) {
      res.status(400).json({ success: false, message: "Enter a valid email address." });
      return;
    }

    await requestPasswordReset(parsed.data);

    res.status(202).json({
      success: true,
      message: "If an account exists for that address, password reset instructions will be sent.",
    });
  } catch (error) {
    handleError(res, error);
  }
}

export async function resetPasswordController(req: Request, res: Response) {
  try {
    const parsed = z.object({
      token: z.string().length(128),
      password: passwordSchema,
    }).safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ success: false, message: "Invalid reset details." });
      return;
    }

    await resetPassword(parsed.data.token, parsed.data.password);
    clearAuthCookies(res);

    res.status(200).json({
      success: true,
      message: "Password reset successfully. Please sign in again.",
    });
  } catch (error) {
    handleError(res, error);
  }
}

export async function changePasswordController(req: Request, res: Response) {
  try {
    const parsed = z.object({
      currentPassword: z.string().min(1).max(128),
      newPassword: passwordSchema,
    }).safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ success: false, message: "Invalid password details." });
      return;
    }

    await changePassword(
      req.auth!.userId,
      parsed.data.currentPassword,
      parsed.data.newPassword
    );

    clearAuthCookies(res);

    res.status(200).json({
      success: true,
      message: "Password changed. Please sign in again.",
    });
  } catch (error) {
    handleError(res, error);
  }
}
