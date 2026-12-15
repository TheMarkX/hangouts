import type { CookieOptions, Response } from "express";
import crypto from "node:crypto";
import { authConfig } from "../config/auth.js";

const base: CookieOptions = {
  secure: authConfig.cookieSecure,
  sameSite: authConfig.cookieSameSite,
  path: "/",
};

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
  refreshExpiresAt: Date
) {
  res.cookie(authConfig.accessCookieName, accessToken, {
    ...base,
    httpOnly: true,
    maxAge: 15 * 60 * 1000,
  });

  res.cookie(authConfig.refreshCookieName, refreshToken, {
    ...base,
    httpOnly: true,
    expires: refreshExpiresAt,
  });
}

export function setCsrfCookie(res: Response): string {
  const token = crypto.randomBytes(32).toString("hex");

  res.cookie(authConfig.csrfCookieName, token, {
    ...base,
    httpOnly: false,
    maxAge: 24 * 60 * 60 * 1000,
  });

  return token;
}

export function clearAuthCookies(res: Response) {
  for (const name of [
    authConfig.accessCookieName,
    authConfig.refreshCookieName,
    authConfig.csrfCookieName,
  ]) {
    res.clearCookie(name, {
      ...base,
      httpOnly: name !== authConfig.csrfCookieName,
    });
  }
}
