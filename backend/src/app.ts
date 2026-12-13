import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { NotFoundError } from "./errors.js";
import { errorHandler } from "./middleware/errorHandler.js";

export interface CreateAppOptions {
  corsOrigin?: string;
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

  app.use((_req, _res, next) => {
    next(new NotFoundError("Route not found"));
  });

  app.use(errorHandler);

  return app;
}
