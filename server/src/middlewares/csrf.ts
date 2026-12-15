import type { Request, Response, NextFunction } from "express";
import { authConfig } from "../config/auth.js";
import { safeEqual } from "../utils/tokens.js";
import { setCsrfCookie } from "../utils/cookies.js";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export function issueCsrfToken(_req: Request, res: Response) {
  const token = setCsrfCookie(res);

  res.status(200).json({
    success: true,
    data: { csrfToken: token },
  });
}

export function validateBrowserSecurity(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const origin = req.get("Origin");

  if (!origin || !authConfig.trustedOrigins.includes(origin)) {
    res.status(403).json({
      success: false,
      message: "Request origin is not allowed.",
    });
    return;
  }

  if (safeMethods.has(req.method)) {
    next();
    return;
  }

  const cookieToken = req.cookies?.[authConfig.csrfCookieName];
  const headerToken = req.get("X-CSRF-Token");

  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string" ||
    !safeEqual(cookieToken, headerToken)
  ) {
    res.status(403).json({
      success: false,
      message: "CSRF validation failed.",
    });
    return;
  }

  next();
}
