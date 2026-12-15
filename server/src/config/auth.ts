import "dotenv/config";

const production = process.env.NODE_ENV === "production";

const accessSecret = process.env.JWT_ACCESS_SECRET;
if (!accessSecret || accessSecret.length < 32) {
  throw new Error("JWT_ACCESS_SECRET must be at least 32 characters.");
}

const sameSite = (process.env.COOKIE_SAME_SITE || "lax").toLowerCase();

if (!["strict", "lax", "none"].includes(sameSite)) {
  throw new Error("Invalid COOKIE_SAME_SITE setting.");
}

const cookieSecure = process.env.COOKIE_SECURE === "true";

if (production && !cookieSecure) {
  throw new Error("COOKIE_SECURE must be true in production.");
}

if (sameSite === "none" && !cookieSecure) {
  throw new Error("SameSite=None requires Secure cookies.");
}

const origins = (process.env.TRUSTED_ORIGINS || process.env.CLIENT_URL || "")
  .split(",")
  .map(value => value.trim())
  .filter(Boolean)
  .map(value => {
    const url = new URL(value);

    if (production && url.protocol !== "https:") {
      throw new Error("Production trusted origins must use HTTPS.");
    }

    return url.origin;
  });

if (!origins.length) {
  throw new Error("At least one trusted origin is required.");
}

export const authConfig = {
  accessSecret,
  issuer: process.env.JWT_ISSUER || "hangouts-api",
  audience: process.env.JWT_AUDIENCE || "hangouts-client",
  accessTokenTTL: process.env.ACCESS_TOKEN_TTL || "15m",
  refreshTokenDays: Number(process.env.REFRESH_TOKEN_DAYS || 30),

  cookieSecure,
  cookieSameSite: sameSite as "strict" | "lax" | "none",

  accessCookieName: "hangouts_access",
  refreshCookieName: "hangouts_refresh",
  csrfCookieName: "hangouts_csrf",

  trustedOrigins: origins,
};

if (
  !Number.isInteger(authConfig.refreshTokenDays) ||
  authConfig.refreshTokenDays < 1
) {
  throw new Error("REFRESH_TOKEN_DAYS must be positive.");
}
