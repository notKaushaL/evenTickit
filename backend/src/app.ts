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

/** Builds and configures the Express application with security middleware, routes, and error handling. */
export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: options.corsOrigin ?? process.env.CORS_ORIGIN ?? "http://localhost:5173",
    }),
  );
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
