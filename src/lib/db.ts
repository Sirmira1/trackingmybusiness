import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * The MVP runs as a single-user app, but every row is already scoped to a user
 * so multi-user / team support is a matter of swapping this resolver for a real
 * session lookup — nothing else in the app reaches for a user id directly.
 */
export const DEFAULT_USER_EMAIL = "owner@devbiz.local";

export async function getCurrentUser() {
  const existing = await prisma.user.findFirst({
    where: { email: DEFAULT_USER_EMAIL },
    include: { settings: true },
  });
  if (existing?.settings) return existing;

  if (existing && !existing.settings) {
    const settings = await prisma.settings.create({ data: { userId: existing.id } });
    return { ...existing, settings };
  }

  const created = await prisma.user.create({
    data: {
      email: DEFAULT_USER_EMAIL,
      name: "Owner",
      settings: { create: {} },
    },
    include: { settings: true },
  });
  return created;
}

export async function getUserId() {
  return (await getCurrentUser()).id;
}

export async function getSettings() {
  const user = await getCurrentUser();
  return user.settings!;
}
