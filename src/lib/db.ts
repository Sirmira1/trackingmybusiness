import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  /** In-flight "make sure the account exists" promise, resolving to its id. */
  bootstrap?: Promise<string>;
};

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

/**
 * On a brand-new database several server components bootstrap at once, so the
 * first request would race to create the same account. Sharing one in-flight
 * promise — and falling back to a re-read if another process won — makes it
 * safe. Only the creation is shared; settings are always read fresh.
 */
async function ensureAccount(): Promise<string> {
  const existing = await prisma.user.findUnique({
    where: { email: DEFAULT_USER_EMAIL },
    select: { id: true },
  });
  if (existing) return existing.id;

  try {
    const created = await prisma.user.create({
      data: { email: DEFAULT_USER_EMAIL, name: "Owner", settings: { create: {} } },
      select: { id: true },
    });
    return created.id;
  } catch {
    // Someone else created it between the read and the write.
    const raced = await prisma.user.findUnique({
      where: { email: DEFAULT_USER_EMAIL },
      select: { id: true },
    });
    if (raced) return raced.id;
    throw new Error("Could not create the account");
  }
}

async function accountId(): Promise<string> {
  if (!globalForPrisma.bootstrap) {
    globalForPrisma.bootstrap = ensureAccount().catch((err) => {
      globalForPrisma.bootstrap = undefined;
      throw err;
    });
  }
  return globalForPrisma.bootstrap;
}

export async function getCurrentUser() {
  let id = await accountId();
  let user = await prisma.user.findUnique({
    where: { id },
    include: { settings: true },
  });

  // The database was reset underneath a running server — bootstrap again.
  if (!user) {
    globalForPrisma.bootstrap = undefined;
    id = await accountId();
    user = await prisma.user.findUnique({
      where: { id },
      include: { settings: true },
    });
  }
  if (!user) throw new Error("Account is missing");

  if (!user.settings) {
    const settings = await prisma.settings.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
    return { ...user, settings };
  }

  return user;
}

export async function getUserId() {
  return (await getCurrentUser()).id;
}

export async function getSettings() {
  return (await getCurrentUser()).settings!;
}
