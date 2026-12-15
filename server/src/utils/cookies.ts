
import type { CookieOptions, Response } from "express";

import { authConfig } from "../config/auth.js";

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: authConfig.cookieSecure,
  sameSite: "lax",
  path: "/",
};

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
  refreshExpiresAt: Date
): void {
  res.cookie(
    authConfig.accessCookieName,
    accessToken,
    {
      ...baseCookieOptions,
      maxAge: 15 * 60 * 1000,
    }
  );

  res.cookie(
    authConfig.refreshCookieName,
    refreshToken,
    {
      ...baseCookieOptions,
      expires: refreshExpiresAt,
    }
  );
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(authConfig.accessCookieName, {
    ...baseCookieOptions,
  });

  res.clearCookie(authConfig.refreshCookieName, {
    ...baseCookieOptions,
  });
}
