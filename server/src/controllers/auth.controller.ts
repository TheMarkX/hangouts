import type { Request, Response } from "express";

import {
  AuthError,
  registerUser,
  loginUser,
  refreshUserSession,
  getCurrentUser,
} from "../services/auth.service.js";

import {
  registerSchema,
  loginSchema,
} from "../validators/auth.validator.js"

import {
  setAuthCookies,
  clearAuthCookies,
} from "../utils/cookies.js";

import {
  hashRefreshToken,
} from "../utils/tokens.js";

import { prisma } from "../config/prisma.js";

function handleError(res: Response, error: unknown) {
  if (error instanceof AuthError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  console.error("Authentication error:", error);

  return res.status(500).json({
    success: false,
    message: "An unexpected authentication error occurred.",
  });
}

export async function register(
  req: Request,
  res: Response
) {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration details.",
        errors: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const result = await registerUser(parsed.data);

    setAuthCookies(
      res,
      result.accessToken,
      result.refreshToken,
      result.refreshExpiresAt
    );

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function login(
  req: Request,
  res: Response
) {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid login details.",
        errors: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const result = await loginUser(parsed.data);

    setAuthCookies(
      res,
      result.accessToken,
      result.refreshToken,
      result.refreshExpiresAt
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function refresh(
  req: Request,
  res: Response
) {
  try {
    const currentToken = req.cookies?.hangouts_refresh;

    if (
      typeof currentToken !== "string" ||
      currentToken.length !== 128
    ) {
      clearAuthCookies(res);

      return res.status(401).json({
        success: false,
        message: "Refresh token is missing or invalid.",
      });
    }

    const result = await refreshUserSession(currentToken);

    setAuthCookies(
      res,
      result.accessToken,
      result.refreshToken,
      result.refreshExpiresAt
    );

    return res.status(200).json({
      success: true,
      message: "Session refreshed successfully.",
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    clearAuthCookies(res);
    return handleError(res, error);
  }
}

export async function logout(
  req: Request,
  res: Response
) {
  try {
    const refreshToken = req.cookies?.hangouts_refresh;

    if (req.auth && typeof refreshToken === "string") {
      const refreshHash = hashRefreshToken(refreshToken);

      // Only revoke the session whose refresh credential
      // matches the authenticated session.
      await prisma.session.updateMany({
        where: {
          id: req.auth.sessionId,
          userId: req.auth.userId,
          refreshTokenHash: refreshHash,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
    }

    clearAuthCookies(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function me(
  req: Request,
  res: Response
) {
  try {
    if (!req.auth) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const user = await getCurrentUser(req.auth.userId);

    return res.status(200).json({
      success: true,
      data: {
        user,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
}
