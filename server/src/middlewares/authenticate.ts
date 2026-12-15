import type { Request, Response, NextFunction } from "express";

import { prisma } from "../config/prisma.js";
import { authConfig } from "../config/auth.js";
import { verifyAccessToken } from "../utils/tokens.js";

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const token = req.cookies?.[authConfig.accessCookieName];

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const payload = verifyAccessToken(token);

    const session = await prisma.session.findFirst({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      select: {
        id: true,
      },
    });

    if (!session) {
      res.status(401).json({
        success: false,
        message: "Session expired or invalid.",
      });
      return;
    }

    req.auth = {
      userId: payload.sub,
      sessionId: payload.sid,
    };

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired authentication.",
    });
  }
}
