import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors.js";
import { Prisma } from "../generated/prisma/client.js";

function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details: unknown = null,
): void {
  res.status(statusCode).json({
    error: {
      code,
      message,
      details,
    },
  });
}

function isMalformedJsonError(err: unknown): boolean {
  return (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: unknown }).status === 400 &&
    "body" in err
  );
}

const PRISMA_ERROR_MAP: Record<string, { statusCode: number; code: string; message: string }> = {
  P2002: { statusCode: 409, code: "CONFLICT", message: "Resource already exists" },
  P2003: { statusCode: 409, code: "CONFLICT", message: "Operation violates an existing reference" },
  P2023: { statusCode: 400, code: "BAD_REQUEST", message: "Invalid identifier format" },
  P2025: { statusCode: 404, code: "NOT_FOUND", message: "Resource not found" },
};

/** Centralized Express error middleware returning uniform JSON without leaking internals. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    sendError(res, 400, "VALIDATION_ERROR", "Validation failed", details);
    return;
  }

  if (isMalformedJsonError(err)) {
    sendError(res, 400, "INVALID_JSON", "Malformed JSON request body");
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = PRISMA_ERROR_MAP[err.code];
    if (mapped) {
      sendError(res, mapped.statusCode, mapped.code, mapped.message);
      return;
    }
  }

  sendError(res, 500, "INTERNAL_ERROR", "Internal server error");
}
