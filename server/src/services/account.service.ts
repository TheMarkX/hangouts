import { prisma } from "../config/prisma.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { generateOpaqueToken, hashToken } from "../utils/tokens.js";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "./email.service.js";
import { AuthError } from "./auth.service.js";

export async function registerWithVerification(email: string, password: string) {
  const passwordHash = await hashPassword(password);

  let user;

  try {
    user = await prisma.user.create({
      data: { email, passwordHash },
      select: { id: true, email: true },
    });
  } catch (error: any) {
    if (error?.code === "P2002") return;
    throw error;
  }

  const token = generateOpaqueToken();

  await prisma.emailVerificationToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  await sendVerificationEmail(user.email, token);
}

export async function verifyEmail(token: string) {
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (!record || record.usedAt || record.expiresAt <= new Date()) {
    throw new AuthError("Verification link is invalid or expired.", 400);
  }

  const now = new Date();

  const claimed = await prisma.emailVerificationToken.updateMany({
    where: {
      id: record.id,
      usedAt: null,
      expiresAt: { gt: now },
    },
    data: { usedAt: now },
  });

  if (claimed.count !== 1) {
    throw new AuthError("Verification link is invalid or expired.", 400);
  }

  await prisma.user.update({
    where: { id: record.userId },
    data: { emailVerifiedAt: now },
  });
}

export async function resendVerification(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, emailVerifiedAt: true },
  });

  // Same outward response whether the account exists or not.
  if (!user || user.emailVerifiedAt) return;

  const token = generateOpaqueToken();

  await prisma.emailVerificationToken.updateMany({
    where: { userId: user.id, usedAt: null },
    data: { usedAt: new Date() },
  });

  await prisma.emailVerificationToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  await sendVerificationEmail(user.email, token);
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true },
  });

  if (!user) return;

  const token = generateOpaqueToken();

  await prisma.passwordResetToken.updateMany({
    where: { userId: user.id, usedAt: null },
    data: { usedAt: new Date() },
  });

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    },
  });

  await sendPasswordResetEmail(user.email, token);
}

export async function resetPassword(token: string, newPassword: string) {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (!record || record.usedAt || record.expiresAt <= new Date()) {
    throw new AuthError("Password reset link is invalid or expired.", 400);
  }

  const now = new Date();

  await prisma.$transaction(async tx => {
    const claimed = await tx.passwordResetToken.updateMany({
      where: {
        id: record.id,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now },
    });

    if (claimed.count !== 1) {
      throw new AuthError("Password reset link is invalid or expired.", 400);
    }

    await tx.user.update({
      where: { id: record.userId },
      data: {
        passwordHash: await hashPassword(newPassword),
        passwordChangedAt: now,
      },
    });

    await tx.session.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: now },
    });

    await tx.refreshToken.updateMany({
      where: {
        session: { userId: record.userId },
        revokedAt: null,
      },
      data: { revokedAt: now },
    });

    await tx.securityEvent.create({
      data: {
        userId: record.userId,
        type: "password_reset_completed",
      },
    });
  });
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user || !(await verifyPassword(user.passwordHash, currentPassword))) {
    throw new AuthError("Current password is incorrect.", 400);
  }

  if (currentPassword === newPassword) {
    throw new AuthError("New password must be different.", 400);
  }

  const now = new Date();
  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction(async tx => {
    await tx.user.update({
      where: { id: userId },
      data: { passwordHash, passwordChangedAt: now },
    });

    await tx.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });

    await tx.refreshToken.updateMany({
      where: { session: { userId }, revokedAt: null },
      data: { revokedAt: now },
    });

    await tx.securityEvent.create({
      data: { userId, type: "password_changed" },
    });
  });
}
