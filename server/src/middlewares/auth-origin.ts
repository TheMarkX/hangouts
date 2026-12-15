import type { Request, Response, NextFunction } from "express";

const allowedOrigin = new URL(
  process.env.CLIENT_URL || "http://localhost:5173"
).origin;

export function validateAuthOrigin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const origin = req.get("Origin");

  if (!origin || origin !== allowedOrigin) {
    res.status(403).json({
      success: false,
      message: "Request origin is not allowed.",
    });
    return;
  }

  next();
}
