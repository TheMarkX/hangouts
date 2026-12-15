
import "dotenv/config";

const accessSecret = process.env.JWT_ACCESS_SECRET;

if (!accessSecret || accessSecret.length < 32) {
  throw new Error(
    "JWT_ACCESS_SECRET must contain at least 32 characters."
  );
}

export const authConfig = {
  accessSecret,

  issuer: process.env.JWT_ISSUER || "hangouts-api",

  audience: process.env.JWT_AUDIENCE || "hangouts-client",

  accessTokenTTL: process.env.ACCESS_TOKEN_TTL || "15m",

  refreshTokenDays: Number(
    process.env.REFRESH_TOKEN_DAYS || 30
  ),

  cookieSecure: process.env.COOKIE_SECURE === "true",

  accessCookieName: "hangouts_access",

  refreshCookieName: "hangouts_refresh",
};

if (
  !Number.isInteger(authConfig.refreshTokenDays) ||
  authConfig.refreshTokenDays < 1
) {
  throw new Error("REFRESH_TOKEN_DAYS must be a positive integer.");
}
