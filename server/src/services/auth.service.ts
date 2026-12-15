import { prisma } from "../config/prisma.js";
import { authConfig } from "../config/auth.js";

import {
  hashPassword,
  verifyPassword,
} from "../utils/password.js";

import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} from "../utils/tokens.js";

import type {
  RegisterInput,
  LoginInput,
} from "../validators/auth.validator.ts";

export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function createSessionExpiry(): Date {
  return new Date(
    Date.now() + authConfig.refreshTokenDays * 24 * 60 * 60 * 1000
  );
}

export async function registerUser(input: RegisterInput) {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AuthError("Unable to register with this email address.", 409);
  }

  const passwordHash = await hashPassword(input.password);
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken);
  const expiresAt = createSessionExpiry();

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        createdAt: true,
      },
    });

    const session = await tx.session.create({
      data: {
        userId: user.id,
        refreshTokenHash,
        expiresAt,
      },
      select: {
        id: true,
      },
    });

    return { user, session };
  });

  const accessToken = generateAccessToken(
    result.user.id,
    result.session.id
  );

  return {
    user: result.user,
    accessToken,
    refreshToken,
    refreshExpiresAt: expiresAt,
  };
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new AuthError("Invalid email or password.", 401);
  }

  const passwordValid = await verifyPassword(
    user.passwordHash,
    input.password
  );

  if (!passwordValid) {
    throw new AuthError("Invalid email or password.", 401);
  }

  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken);
  const expiresAt = createSessionExpiry();

  const session = await prisma.session.create({
    data: {
      userId: user.id,
      refreshTokenHash,
      expiresAt,
    },
    select: {
      id: true,
    },
  });

  const accessToken = generateAccessToken(
    user.id,
    session.id
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt,
    },
    accessToken,
    refreshToken,
    refreshExpiresAt: expiresAt,
  };
}

export async function refreshUserSession(
  currentRefreshToken: string
) {
  const currentHash = hashRefreshToken(currentRefreshToken);

  const session = await prisma.session.findUnique({
    where: {
      refreshTokenHash: currentHash,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          createdAt: true,
        },
      },
    },
  });

  if (
    !session ||
    session.revokedAt ||
    session.expiresAt <= new Date()
  ) {
    throw new AuthError("Invalid or expired refresh token.", 401);
  }

  const newRefreshToken = generateRefreshToken();
  const newRefreshHash = hashRefreshToken(newRefreshToken);
  const newExpiry = createSessionExpiry();

  // Atomic compare-and-swap prevents two concurrent refreshes
  // from successfully rotating the same token.
  const rotation = await prisma.session.updateMany({
    where: {
      id: session.id,
      refreshTokenHash: currentHash,
      revokedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    data: {
      refreshTokenHash: newRefreshHash,
      expiresAt: newExpiry,
    },
  });

  if (rotation.count !== 1) {
    throw new AuthError("Refresh token has already been used.", 401);
  }

  const accessToken = generateAccessToken(
    session.user.id,
    session.id
  );

  return {
    user: session.user,
    accessToken,
    refreshToken: newRefreshToken,
    refreshExpiresAt: newExpiry,
  };
}

export async function logoutUser(
  sessionId: string,
  userId: string
) {
  await prisma.session.updateMany({
    where: {
      id: sessionId,
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      email: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new AuthError("User account not found.", 404);
  }

  return user;
}
