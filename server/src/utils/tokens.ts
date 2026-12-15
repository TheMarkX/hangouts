import crypto from "node:crypto";
import jwt from "jsonwebtoken";

import { authConfig } from "../config/auth.js";

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  iat: number;
  exp: number;
}

export function generateAccessToken(
  userId: string,
  sessionId: string
): string {
  return jwt.sign(
    {},
    authConfig.accessSecret,
    {
      algorithm: "HS256",
      subject: userId,
      jwtid: sessionId,
      expiresIn: authConfig.accessTokenTTL as jwt.SignOptions["expiresIn"],
      issuer: authConfig.issuer,
      audience: authConfig.audience,
    }
  );
}

export function verifyAccessToken(
  token: string
): AccessTokenPayload {
  const decoded = jwt.verify(
    token,
    authConfig.accessSecret,
    {
      algorithms: ["HS256"],
      issuer: authConfig.issuer,
      audience: authConfig.audience,
    }
  );

  if (
    typeof decoded === "string" ||
    !decoded.sub ||
    !decoded.jti ||
    typeof decoded.iat !== "number" ||
    typeof decoded.exp !== "number"
  ) {
    throw new Error("Invalid access token payload.");
  }

  return {
    sub: decoded.sub,
    sid: decoded.jti,
    iat: decoded.iat,
    exp: decoded.exp,
  };
}

export function generateRefreshToken(): string {
  return crypto.randomBytes(64).toString("hex");
}

export function hashRefreshToken(token: string): string {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
}
