import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createApp } from "../../src/app.js";
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../../src/errors.js";
import { Prisma } from "../../src/generated/prisma/client.js";
import { errorHandler } from "../../src/middleware/errorHandler.js";

function createErrorHarness(errFactory: () => unknown) {
  const app = express();
  app.get("/boom", (_req, _res, next) => {
    next(errFactory());
  });
  app.use(errorHandler);
  return app;
}

describe("Milestone 1: Health route, AppError hierarchy, and errorHandler", () => {
  it("GET /api/health returns 200 { status: 'ok' }", async () => {
    const res = await request(createApp()).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("returns 404 standard error JSON for unknown routes", async () => {
    const res = await request(createApp()).get("/api/non-existent");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: "NOT_FOUND",
        message: expect.any(String),
        details: null,
      },
    });
  });

  it("serializes AppError and HTTP subclasses with exact status codes and error envelope", async () => {
    const cases = [
      { err: new BadRequestError("Invalid range", { field: "from" }), status: 400, code: "BAD_REQUEST", details: { field: "from" } },
      { err: new UnauthorizedError("Token missing"), status: 401, code: "UNAUTHORIZED", details: null },
      { err: new ForbiddenError("Admin required"), status: 403, code: "FORBIDDEN", details: null },
      { err: new NotFoundError("Event not found"), status: 404, code: "NOT_FOUND", details: null },
      { err: new ConflictError("Duplicate event code"), status: 409, code: "CONFLICT", details: null },
      { err: new AppError(422, "UNPROCESSABLE", "Custom error", { reason: "limit" }), status: 422, code: "UNPROCESSABLE", details: { reason: "limit" } },
    ];

    for (const c of cases) {
      const res = await request(createErrorHarness(() => c.err)).get("/boom");
      expect(res.status).toBe(c.status);
      expect(res.body).toEqual({
        error: {
          code: c.code,
          message: c.err.message,
          details: c.details,
        },
      });
    }
  });

  it("normalizes ZodError and malformed JSON bodies to 400 standard error JSON", async () => {
    const schema = z.object({ tickets: z.number().int().min(1) });
    const parsed = schema.safeParse({ tickets: 0 });
    expect(parsed.success).toBe(false);

    const zodRes = await request(
      createErrorHarness(() => (parsed.success ? new Error("unreachable") : parsed.error)),
    ).get("/boom");

    expect(zodRes.status).toBe(400);
    expect(zodRes.body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: expect.any(String),
        details: expect.any(Array),
      },
    });

    const jsonRes = await request(createApp())
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{bad json");

    expect(jsonRes.status).toBe(400);
    expect(jsonRes.body).toEqual({
      error: {
        code: "INVALID_JSON",
        message: expect.any(String),
        details: null,
      },
    });
  });

  it("never leaks raw Prisma errors or unexpected internal error messages", async () => {
    const unexpectedRes = await request(
      createErrorHarness(() => new Error("SELECT * FROM \"User\" failed on 10.0.0.5:5432")),
    ).get("/boom");

    expect(unexpectedRes.status).toBe(500);
    expect(unexpectedRes.body).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
        details: null,
      },
    });
    expect(JSON.stringify(unexpectedRes.body)).not.toContain("10.0.0.5");

    const prismaUniqueErr = new Prisma.PrismaClientKnownRequestError(
      "Invalid `prisma.event.create()` invocation: Unique constraint failed on the fields: (`eventCode`)",
      { code: "P2002", clientVersion: "7.10.1" },
    );
    const prismaUniqueRes = await request(createErrorHarness(() => prismaUniqueErr)).get("/boom");

    expect(prismaUniqueRes.status).toBe(409);
    expect(prismaUniqueRes.body).toEqual({
      error: {
        code: "CONFLICT",
        message: expect.any(String),
        details: null,
      },
    });
    expect(JSON.stringify(prismaUniqueRes.body).toLowerCase()).not.toContain("prisma");

    const prismaUnknownErr = new Prisma.PrismaClientKnownRequestError(
      "Invalid `prisma.$queryRaw()` invocation on localhost:5432",
      { code: "P2010", clientVersion: "7.10.1" },
    );
    const prismaUnknownRes = await request(createErrorHarness(() => prismaUnknownErr)).get("/boom");

    expect(prismaUnknownRes.status).toBe(500);
    expect(prismaUnknownRes.body).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
        details: null,
      },
    });
    expect(JSON.stringify(prismaUnknownRes.body).toLowerCase()).not.toContain("prisma");
  });
});
