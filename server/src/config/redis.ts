import { Redis } from "ioredis";

const url = process.env.REDIS_URL;

if (!url) {
  throw new Error("REDIS_URL is required.");
}

export const redis = new Redis(url, {
  maxRetriesPerRequest: 2,
  enableReadyCheck: true,
  lazyConnect: false,
});

redis.on("error", (error: Error) => {
  console.error("Redis connection error:", error.message);
});