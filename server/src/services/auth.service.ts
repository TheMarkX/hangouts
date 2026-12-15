import { prisma } from "../config/prisma.js";
import { authConfig } from "../config/auth.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import {
  generateAccessToken,
  generateOpaqueToken,
  hashToken,
} from "../utils/tokens.js";
import type { RegisterInput, LoginInput } from "../validators/auth.validator.js";

export class AuthError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
    this.name = "AuthError";
  }
}

const expiry = () =>
  new Date(Date.now() + authConfig.refreshTokenDays * 86400000);

async function event(
  type: string,
  userId?: string,
  ipAddress?: string,
  userAgent?: string
) {
  await prisma.securityEvent.create({
    data: {
      type,
      userId,
      ipAddress,
      userAgent,
    },
  }).catch(() => undefined);
}

function deviceData(req: {
  ip?: string;
  headers: { [key: string]: unknown };
}) {
  const rawUserAgent = req.headers["user-agent"];

  const userAgent =
    typeof rawUserAgent === "string"
      ? rawUserAgent
      : "";

  return {
    ipAddress: req.ip?.slice(0, 64),
    userAgent: userAgent.slice(0, 512),
  };
}

async function createSession(
  userId: string,
  req: Parameters<typeof deviceData>[0]
) {
  const refreshToken = generateOpaqueToken();
  const expiresAt = expiry();
  const device = deviceData(req);

  const session = await prisma.session.create({
    data: {
      userId,
      expiresAt,
      ...device,
      refreshTokens: {
        create: {
          tokenHash: hashToken(refreshToken),
          expiresAt,
        },
      },
    },
    select: { id: true },
  });

  return {
    sessionId: session.id,
    refreshToken,
    expiresAt,
    accessToken: generateAccessToken(userId, session.id),
  };
}

export async function registerUser(
  input: RegisterInput,
  req: Parameters<typeof deviceData>[0]
) {
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
      },
      select: { id: true, email: true, createdAt: true },
    });

    await event("account_registered", user.id, deviceData(req).ipAddress);

    return user;
  } catch (error: any) {
    if (error?.code === "P2002") {
      // Do not reveal whether the email address already exists.
      return null;
    }

    throw error;
  }
}

export async function loginUser(
  input: LoginInput,
  req: Parameters<typeof deviceData>[0]
) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  // Perform a dummy verification to reduce timing-based account discovery.
  const valid = user
    ? await verifyPassword(user.passwordHash, input.password)
    : await verifyPassword(
        await hashPassword("DummyPassword123!"),
        input.password
      );

  if (!user || !valid) {
    throw new AuthError("Invalid email or password.", 401);
  }

  if (!user.emailVerifiedAt) {
    throw new AuthError("Please verify your email before signing in.", 403);
  }

  const tokens = await createSession(user.id, req);

  await event("login_success", user.id, deviceData(req).ipAddress);

  return {
    user: {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt,
    },
    ...tokens,
  };
}

export async function refreshUserSession(refreshToken: string) {
  const tokenHash = hashToken(refreshToken);

  const record = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { session: true },
  });

  if (!record) {
    throw new AuthError("Invalid refresh token.", 401);
  }

  if (record.usedAt || record.revokedAt) {
    await prisma.session.update({
      where: { id: record.sessionId },
      data: { revokedAt: new Date() },
    });

    await prisma.refreshToken.updateMany({
      where: { sessionId: record.sessionId },
      data: { revokedAt: new Date() },
    });

    await event("refresh_token_reuse_detected", record.session.userId);

    throw new AuthError("Session revoked. Please sign in again.", 401);
  }

  const now = new Date();

  if (
    record.expiresAt <= now ||
    record.session.expiresAt <= now ||
    record.session.revokedAt
  ) {
    throw new AuthError("Session expired.", 401);
  }

  const nextToken = generateOpaqueToken();
  const nextHash = hashToken(nextToken);
  const nextExpiry = expiry();

  // Atomic claim: only one request can successfully consume this token.
  const claimed = await prisma.refreshToken.updateMany({
    where: {
      id: record.id,
      usedAt: null,
      revokedAt: null,
      expiresAt: { gt: now },
    },
    data: { usedAt: now },
  });

  if (claimed.count !== 1) {
    await prisma.session.update({
      where: { id: record.sessionId },
      data: { revokedAt: now },
    });

    await prisma.refreshToken.updateMany({
      where: { sessionId: record.sessionId },
      data: { revokedAt: now },
    });

    await event("refresh_token_reuse_detected", record.session.userId);

    throw new AuthError("Session revoked. Please sign in again.", 401);
  }

  const created = await prisma.refreshToken.create({
    data: {
      sessionId: record.sessionId,
      tokenHash: nextHash,
      expiresAt: nextExpiry,
    },
    select: { id: true },
  });

  await prisma.refreshToken.update({
    where: { id: record.id },
    data: { replacedById: created.id },
  });

  await prisma.session.update({
    where: { id: record.sessionId },
    data: { expiresAt: nextExpiry },
  });

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: record.session.userId },
    select: { id: true, email: true, createdAt: true },
  });

  return {
    user,
    accessToken: generateAccessToken(user.id, record.sessionId),
    refreshToken: nextToken,
    refreshExpiresAt: nextExpiry,
  };
}

// Logout does not require a valid access token.
// The refresh cookie identifies the session securely.
export async function logoutByRefreshToken(token?: string) {
  if (!token) return;

  const record = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, sessionId: true },
  });

  if (!record) return;

  const now = new Date();

  await prisma.$transaction([
    prisma.session.updateMany({
      where: { id: record.sessionId, revokedAt: null },
      data: { revokedAt: now },
    }),
    prisma.refreshToken.updateMany({
      where: { sessionId: record.sessionId },
      data: { revokedAt: now },
    }),
  ]);
}

export async function listUserSessions(userId: string) {
  return prisma.session.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    select: {
      id: true,
      userAgent: true,
      ipAddress: true,
      createdAt: true,
      expiresAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function revokeUserSession(userId: string, sessionId: string) {
  const session = await prisma.session.findFirst({
    where: { id: sessionId, userId, revokedAt: null },
    select: { id: true },
  });

  if (!session) throw new AuthError("Session not found.", 404);

  await prisma.$transaction([
    prisma.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.updateMany({
      where: { sessionId },
      data: { revokedAt: new Date() },
    }),
  ]);
}
