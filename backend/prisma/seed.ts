import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { env } from "../src/config/env.js";
import { prisma } from "../src/config/prisma.js";
import type { PrismaClient } from "../src/generated/prisma/client.js";

export interface SeedAdminConfig {
  name: string;
  email: string;
  password: string;
}

const BCRYPT_SALT_ROUNDS = 10;

/** Idempotently provisions or updates the configured ADMIN account. */
export async function seedAdmin(db: PrismaClient, config: SeedAdminConfig) {
  const email = config.email.trim().toLowerCase();
  const name = config.name.trim();
  const passwordHash = await bcrypt.hash(config.password, BCRYPT_SALT_ROUNDS);

  return db.user.upsert({
    where: { email },
    update: { name, passwordHash, role: "ADMIN" },
    create: { name, email, passwordHash, role: "ADMIN" },
  });
}

async function runSeedCli(): Promise<void> {
  try {
    const admin = await seedAdmin(prisma, {
      name: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
    });
    console.log(`Seeded admin account: ${admin.email}`);
  } finally {
    await prisma.$disconnect();
  }
}

const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]!) === fileURLToPath(import.meta.url);

if (isMainModule) {
  runSeedCli().catch((err) => {
    console.error("Failed to seed admin account:", err);
    process.exitCode = 1;
  });
}
