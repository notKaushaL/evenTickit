import cors from "cors";
import express, { type Express, type Router } from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { NotFoundError } from "./errors.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { AuthController } from "./modules/auth/auth.controller.js";
import { PrismaAuthRepository } from "./modules/auth/auth.repository.js";
import { createAuthRouter } from "./modules/auth/auth.routes.js";
import { AuthService } from "./modules/auth/auth.service.js";
import { BookingsController } from "./modules/bookings/bookings.controller.js";
import { PrismaBookingRepository } from "./modules/bookings/bookings.repository.js";
import {
  createBookingsRouter,
  createEventBookingsRouter,
} from "./modules/bookings/bookings.routes.js";
import { BookingsService } from "./modules/bookings/bookings.service.js";
import { EventsController } from "./modules/events/events.controller.js";
import { PrismaEventRepository } from "./modules/events/events.repository.js";
import { createEventsRouter } from "./modules/events/events.routes.js";
import { EventsService } from "./modules/events/events.service.js";

export interface CreateAppOptions {
  corsOrigin?: string;
  authRouter?: Router;
  eventsRouter?: Router;
  bookingsRouter?: Router;
  eventBookingsRouter?: Router;
}

const DEFAULT_CORS_ORIGIN = "http://localhost:5173";

const LOOPBACK_DEV_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
];

/** Trims an origin and removes trailing slashes so comparisons are stable. */
function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, "");
}

/** Resolves the comma-separated CORS allowlist, adding loopback origins outside production. */
export function resolveCorsOrigins(configured?: string): string[] {
  const origins = (configured ?? process.env.CORS_ORIGIN ?? "")
    .split(",")
    .map(normalizeOrigin)
    .filter((origin) => origin.length > 0);

  if (origins.length === 0) {
    origins.push(DEFAULT_CORS_ORIGIN);
  }

  const nodeEnv = process.env.NODE_ENV ?? "development";
  if (nodeEnv !== "production") {
    for (const devOrigin of LOOPBACK_DEV_ORIGINS) {
      if (!origins.includes(devOrigin)) {
        origins.push(devOrigin);
      }
    }
  }

  return origins;
}

/** Builds and configures the Express application with security middleware, routes, and error handling. */
export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  const allowedOrigins = resolveCorsOrigins(options.corsOrigin);

  // CORS runs first so preflights and error responses always carry the correct headers.
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      optionsSuccessStatus: 204,
    }),
  );
  app.use(helmet());
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  const authRouter =
    options.authRouter ??
    createAuthRouter(
      new AuthController(
        new AuthService(new PrismaAuthRepository(prisma), {
          secret: env.JWT_SECRET,
          expiresIn: env.JWT_EXPIRES_IN,
        }),
      ),
    );

  app.use("/api/auth", authRouter);

  const bookingsController = new BookingsController(
    new BookingsService(new PrismaBookingRepository(prisma)),
  );

  const bookingsRouter = options.bookingsRouter ?? createBookingsRouter(bookingsController);
  const eventBookingsRouter =
    options.eventBookingsRouter ?? createEventBookingsRouter(bookingsController);

  app.use("/api/bookings", bookingsRouter);
  app.use("/api/events", eventBookingsRouter);

  const eventsRouter =
    options.eventsRouter ??
    createEventsRouter(
      new EventsController(new EventsService(new PrismaEventRepository(prisma))),
    );

  app.use("/api/events", eventsRouter);

  app.use((_req, _res, next) => {
    next(new NotFoundError("Route not found"));
  });

  app.use(errorHandler);

  return app;
}
