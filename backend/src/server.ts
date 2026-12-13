import "dotenv/config";

import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";

const host = process.env.HOST?.trim();

const app = createApp({ corsOrigin: env.CORS_ORIGIN });

const server = host
  ? app.listen(env.PORT, host, () => {
      console.log(`Seatgrid API listening on http://${host}:${env.PORT}`);
    })
  : app.listen(env.PORT, () => {
      console.log(`Seatgrid API listening on http://localhost:${env.PORT}`);
    });

let isShuttingDown = false;

/** Stops accepting requests, disconnects Prisma, then exits. */
async function shutdown(signal: NodeJS.Signals): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  console.log(`Received ${signal}. Shutting down Seatgrid API...`);

  const forceExitTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out.");
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  server.close(() => {
    prisma
      .$disconnect()
      .then(() => process.exit(0))
      .catch((err: unknown) => {
        console.error("Failed to disconnect Prisma during shutdown:", err);
        process.exit(1);
      });
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
