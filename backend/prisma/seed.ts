import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { env } from "../src/config/env.js";
import { prisma } from "../src/config/prisma.js";
import type { PrismaClient } from "../src/generated/prisma/client.js";
import { Prisma } from "../src/generated/prisma/client.js";

export interface SeedAdminConfig {
  name: string;
  email: string;
  password: string;
}

interface SampleEventSeed {
  eventCode: string;
  name: string;
  venue: string;
  category: "CONCERT" | "CONFERENCE" | "SPORTS" | "THEATRE" | "WORKSHOP" | "OTHER";
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: number;
}

const BCRYPT_SALT_ROUNDS = 10;

/**
 * Six upcoming demo events in 2027 across every category, including one
 * low-seat event and one sold-out event so the UI shows rich states.
 */
export const SAMPLE_EVENTS: readonly SampleEventSeed[] = [
  {
    eventCode: "AURORA-LIVE",
    name: "Aurora Live: Monochrome Sessions",
    venue: "The Grand Hall, 42 Mercer Street",
    category: "CONCERT",
    dateTime: "2027-02-14T19:30:00.000Z",
    ticketPrice: "85.00",
    seatsAvailable: 120,
  },
  {
    eventCode: "DESIGN-SUMMIT",
    name: "Design Systems Summit 2027",
    venue: "Convention Center, Hall B",
    category: "CONFERENCE",
    dateTime: "2027-03-05T09:00:00.000Z",
    ticketPrice: "249.50",
    seatsAvailable: 60,
  },
  {
    eventCode: "MIDNIGHT-COURT",
    name: "Midnight Court Finals",
    venue: "Riverside Arena",
    category: "SPORTS",
    dateTime: "2027-01-23T20:00:00.000Z",
    ticketPrice: "65.00",
    seatsAvailable: 4,
  },
  {
    eventCode: "GLASS-HOUR",
    name: "The Glass Hour",
    venue: "Studio 42, West End",
    category: "THEATRE",
    dateTime: "2027-04-18T18:00:00.000Z",
    ticketPrice: "45.00",
    seatsAvailable: 0,
  },
  {
    eventCode: "TYPE-CRAFT",
    name: "Type Craft Workshop",
    venue: "Atelier North",
    category: "WORKSHOP",
    dateTime: "2027-05-09T13:30:00.000Z",
    ticketPrice: "120.00",
    seatsAvailable: 26,
  },
  {
    eventCode: "NIGHT-MARKET",
    name: "Night Market Soundcheck",
    venue: "Harbour Warehouse",
    category: "OTHER",
    dateTime: "2027-06-12T21:00:00.000Z",
    ticketPrice: "35.00",
    seatsAvailable: 200,
  },
];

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

/** Idempotently inserts demo events keyed by eventCode without resetting live inventory. */
export async function seedSampleEvents(db: PrismaClient): Promise<number> {
  for (const event of SAMPLE_EVENTS) {
    await db.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: {
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: new Date(event.dateTime),
        ticketPrice: new Prisma.Decimal(event.ticketPrice),
        seatsAvailable: event.seatsAvailable,
      },
    });
  }

  return SAMPLE_EVENTS.length;
}

/** Validates the admin seed values that are only required when seeding runs. */
export function resolveAdminSeedConfig(
  source: Pick<NodeJS.ProcessEnv, "ADMIN_NAME" | "ADMIN_EMAIL" | "ADMIN_PASSWORD"> = process.env,
): SeedAdminConfig {
  const name = source.ADMIN_NAME?.trim();
  const email = source.ADMIN_EMAIL?.trim().toLowerCase();
  const password = source.ADMIN_PASSWORD;

  const missing = [
    !name ? "ADMIN_NAME" : null,
    !email ? "ADMIN_EMAIL" : null,
    !password ? "ADMIN_PASSWORD" : null,
  ].filter((key): key is string => key !== null);

  if (missing.length > 0) {
    throw new Error(
      `Cannot seed the admin account. Set ${missing.join(", ")} before running the seed script.`,
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email!)) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }

  if (password!.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters.");
  }

  return { name: name!, email: email!, password: password! };
}

async function runSeedCli(): Promise<void> {
  try {
    const admin = await seedAdmin(prisma, resolveAdminSeedConfig());
    console.log(`Seeded admin account: ${admin.email}`);

    const eventCount = await seedSampleEvents(prisma);
    console.log(`Seeded ${eventCount} sample events.`);
  } finally {
    // Prisma's pg adapter owns the pool, so disconnecting releases it.
    await prisma.$disconnect();
  }
}

const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]!) === fileURLToPath(import.meta.url);

if (isMainModule) {
  runSeedCli().catch((err) => {
    console.error("Failed to seed database:", err);
    process.exitCode = 1;
  });
}
