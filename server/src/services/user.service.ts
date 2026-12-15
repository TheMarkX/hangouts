import { prisma } from "../config/prisma.js";
import { AuthError } from "./auth.service.js";

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      emailVerifiedAt: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new AuthError("User account not found.", 404);
  }

  return user;
}
