import "../setup.js";
import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seedAdmin } from "../../prisma/seed.js";
import { createApp } from "../../src/app.js";
import { env } from "../../src/config/env.js";
import { prisma } from "../../src/config/prisma.js";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import { authenticate, requireAdmin } from "../../src/middleware/auth.js";

function createAuthMiddlewareHarness() {
  const app = express();
  app.get("/protected", authenticate, (req, res) => {
    res.status(200).json({ user: req.user });
  });
  app.get("/admin-only", authenticate, requireAdmin, (req, res) => {
    res.status(200).json({ ok: true, user: req.user });
  });
  app.use(errorHandler);
  return app;
}

describe("Milestones 2 & 3: Auth integration (register, login, middleware, seed)", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe("POST /api/auth/register", () => {
    it("returns 201 with { token, user } and omits passwordHash", async () => {
      const res = await request(createApp()).post("/api/auth/register").send({
        name: "Elena Vance",
        email: "elena@seatgrid.local",
        password: "Password123!",
      });

      expect(res.status).toBe(201);
      expect(typeof res.body.token).toBe("string");
      expect(res.body.user).toEqual({
        id: expect.any(String),
        name: "Elena Vance",
        email: "elena@seatgrid.local",
        role: "USER",
        createdAt: expect.any(String),
      });
      expect(res.body.user).not.toHaveProperty("passwordHash");
    });

    it("forces role USER even when role: 'ADMIN' is passed in signup payload", async () => {
      const res = await request(createApp()).post("/api/auth/register").send({
        name: "Mallory",
        email: "mallory@seatgrid.local",
        password: "Password123!",
        role: "ADMIN",
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe("USER");

      const dbUser = await prisma.user.findUnique({ where: { email: "mallory@seatgrid.local" } });
      expect(dbUser?.role).toBe("USER");
    });

    it("returns 409 CONFLICT for duplicate email", async () => {
      await request(createApp()).post("/api/auth/register").send({
        name: "Elena",
        email: "dup@seatgrid.local",
        password: "Password123!",
      });

      const res = await request(createApp()).post("/api/auth/register").send({
        name: "Elena Two",
        email: "DUP@seatgrid.local",
        password: "Password123!",
      });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        error: {
          code: "CONFLICT",
          message: expect.any(String),
          details: null,
        },
      });
    });

    it("returns 400 VALIDATION_ERROR when password is under 8 characters", async () => {
      const res = await request(createApp()).post("/api/auth/register").send({
        name: "Elena",
        email: "shortpw@seatgrid.local",
        password: "1234567",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: {
          code: "VALIDATION_ERROR",
          message: expect.any(String),
          details: expect.any(Array),
        },
      });
    });
  });

  describe("POST /api/auth/login", () => {
    it("returns 200 { token, user } without passwordHash for valid credentials", async () => {
      await request(createApp()).post("/api/auth/register").send({
        name: "Elena Vance",
        email: "elena@seatgrid.local",
        password: "Password123!",
      });

      const res = await request(createApp()).post("/api/auth/login").send({
        email: "  ELENA@Seatgrid.Local ",
        password: "Password123!",
      });

      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe("string");
      expect(res.body.user).toEqual({
        id: expect.any(String),
        name: "Elena Vance",
        email: "elena@seatgrid.local",
        role: "USER",
        createdAt: expect.any(String),
      });
      expect(res.body.user).not.toHaveProperty("passwordHash");

      const decoded = jwt.verify(res.body.token, env.JWT_SECRET) as jwt.JwtPayload;
      expect(decoded.sub).toBe(res.body.user.id);
      expect(decoded.role).toBe("USER");
    });

    it("returns 401 UNAUTHORIZED for wrong password or unknown email", async () => {
      await request(createApp()).post("/api/auth/register").send({
        name: "Elena Vance",
        email: "elena@seatgrid.local",
        password: "Password123!",
      });

      const wrongPassword = await request(createApp()).post("/api/auth/login").send({
        email: "elena@seatgrid.local",
        password: "WrongPassword!",
      });
      expect(wrongPassword.status).toBe(401);
      expect(wrongPassword.body).toEqual({
        error: {
          code: "UNAUTHORIZED",
          message: expect.any(String),
          details: null,
        },
      });

      const unknownEmail = await request(createApp()).post("/api/auth/login").send({
        email: "nobody@seatgrid.local",
        password: "Password123!",
      });
      expect(unknownEmail.status).toBe(401);
      expect(unknownEmail.body).toEqual({
        error: {
          code: "UNAUTHORIZED",
          message: expect.any(String),
          details: null,
        },
      });
    });

    it("returns 400 VALIDATION_ERROR for malformed login payload", async () => {
      const res = await request(createApp()).post("/api/auth/login").send({
        email: "not-an-email",
        password: "",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: {
          code: "VALIDATION_ERROR",
          message: expect.any(String),
          details: expect.any(Array),
        },
      });
    });
  });

  describe("authenticate & requireAdmin middleware + idempotent seedAdmin", () => {
    it("authenticate rejects missing or invalid Bearer tokens with 401 and accepts valid JWT", async () => {
      const harness = createAuthMiddlewareHarness();

      const missingHeader = await request(harness).get("/protected");
      expect(missingHeader.status).toBe(401);
      expect(missingHeader.body.error.code).toBe("UNAUTHORIZED");

      const badScheme = await request(harness).get("/protected").set("Authorization", "Basic abc123");
      expect(badScheme.status).toBe(401);

      const invalidToken = await request(harness)
        .get("/protected")
        .set("Authorization", "Bearer not.a.valid.jwt");
      expect(invalidToken.status).toBe(401);

      const wrongSecretToken = jwt.sign({ sub: "u1", role: "USER" }, "wrong-secret");
      const wrongSig = await request(harness)
        .get("/protected")
        .set("Authorization", `Bearer ${wrongSecretToken}`);
      expect(wrongSig.status).toBe(401);

      const regRes = await request(createApp()).post("/api/auth/register").send({
        name: "Elena",
        email: "elena@seatgrid.local",
        password: "Password123!",
      });

      const validRes = await request(harness)
        .get("/protected")
        .set("Authorization", `Bearer ${regRes.body.token}`);
      expect(validRes.status).toBe(200);
      expect(validRes.body.user).toEqual({
        id: regRes.body.user.id,
        role: "USER",
      });
    });

    it("requireAdmin returns 403 FORBIDDEN for USER and passes for seeded ADMIN", async () => {
      const harness = createAuthMiddlewareHarness();

      const userReg = await request(createApp()).post("/api/auth/register").send({
        name: "Normal User",
        email: "user@seatgrid.local",
        password: "Password123!",
      });

      const userForbidden = await request(harness)
        .get("/admin-only")
        .set("Authorization", `Bearer ${userReg.body.token}`);
      expect(userForbidden.status).toBe(403);
      expect(userForbidden.body).toEqual({
        error: {
          code: "FORBIDDEN",
          message: expect.any(String),
          details: null,
        },
      });

      await seedAdmin(prisma, {
        name: env.ADMIN_NAME,
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
      });
      await seedAdmin(prisma, {
        name: env.ADMIN_NAME,
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
      });

      const adminCount = await prisma.user.count({
        where: { email: env.ADMIN_EMAIL.toLowerCase() },
      });
      expect(adminCount).toBe(1);

      const adminLogin = await request(createApp()).post("/api/auth/login").send({
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
      });
      expect(adminLogin.status).toBe(200);
      expect(adminLogin.body.user.role).toBe("ADMIN");

      const adminAllowed = await request(harness)
        .get("/admin-only")
        .set("Authorization", `Bearer ${adminLogin.body.token}`);
      expect(adminAllowed.status).toBe(200);
      expect(adminAllowed.body).toEqual({
        ok: true,
        user: {
          id: adminLogin.body.user.id,
          role: "ADMIN",
        },
      });
    });
  });
});
