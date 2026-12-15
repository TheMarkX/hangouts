import { rateLimit } from "express-rate-limit";
import { RedisStore, type RedisReply } from "rate-limit-redis";
import { redis } from "../config/redis.js";

function createLimiter(
  prefix: string,
  windowMs: number,
  limit: number,
  message: string
) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
      prefix,
      sendCommand: (...args: string[]): Promise<RedisReply> =>
        redis.call(...(args as [string, ...string[]])) as Promise<RedisReply>,
    }),
    message: {
      success: false,
      message,
    },
  });
}

export const loginRateLimit = createLimiter(
  "rl:login:",
  15 * 60 * 1000,
  10,
  "Too many login attempts. Please try again later."
);

export const registerRateLimit = createLimiter(
  "rl:register:",
  60 * 60 * 1000,
  5,
  "Too many registration attempts. Please try again later."
);

export const refreshRateLimit = createLimiter(
  "rl:refresh:",
  15 * 60 * 1000,
  30,
  "Too many refresh attempts. Please try again later."
);

export const sensitiveActionRateLimit = createLimiter(
  "rl:sensitive:",
  15 * 60 * 1000,
  5,
  "Too many sensitive requests. Please try again later."
);

export const passwordResetRateLimit = createLimiter(
  "rl:password-reset:",
  60 * 60 * 1000,
  5,
  "Too many password reset requests. Please try again later."
);

export const verificationRateLimit = createLimiter(
  "rl:verification:",
  60 * 60 * 1000,
  5,
  "Too many verification requests. Please try again later."
);
