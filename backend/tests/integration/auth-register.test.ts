import "../setup.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { env } from "../../src/config/env.js";
import { prisma } from "../../src/config/prisma.js";

describe("Milestone 2: POST /api/auth/register", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("registers a USER with hashed password, returns 201 { token, user }, and omits passwordHash", async () => {
    const res = await request(createApp())
      .post("/api/auth/register")
      .send({
        name: "  Elena Vance  ",
        email: "Elena.Vance@Studio.co",
        password: "Password123!",
      });

    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe("string");
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: "Elena Vance",
      email: "elena.vance@studio.co",
      role: "USER",
      createdAt: expect.any(String),
    });
    expect(res.body.user).not.toHaveProperty("passwordHash");
    expect(Number.isNaN(Date.parse(res.body.user.createdAt))).toBe(false);

    const decoded = jwt.verify(res.body.token, env.JWT_SECRET) as jwt.JwtPayload;
    expect(decoded.sub).toBe(res.body.user.id);
    expect(decoded.role).toBe("USER");

    const dbUser = await prisma.user.findUnique({ where: { id: res.body.user.id } });
    expect(dbUser).not.toBeNull();
    expect(dbUser?.passwordHash).not.toBe("Password123!");
    expect(await bcrypt.compare("Password123!", dbUser!.passwordHash)).toBe(true);
  });

  it("never assigns ADMIN role on public signup even when role: 'ADMIN' is sent", async () => {
    const res = await request(createApp())
      .post("/api/auth/register")
      .send({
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

  it("returns 409 CONFLICT when registering a duplicate email (case-insensitive)", async () => {
    const first = await request(createApp()).post("/api/auth/register").send({
      name: "Elena Vance",
      email: "elena@seatgrid.local",
      password: "Password123!",
    });
    expect(first.status).toBe(201);

    const dup = await request(createApp()).post("/api/auth/register").send({
      name: "Elena Clone",
      email: "  ELENA@Seatgrid.Local ",
      password: "AnotherPassword123!",
    });

    expect(dup.status).toBe(409);
    expect(dup.body).toEqual({
      error: {
        code: "CONFLICT",
        message: expect.any(String),
        details: null,
      },
    });
  });

  it("returns 400 VALIDATION_ERROR for blank name, invalid email, or password shorter than 8 characters", async () => {
    const payloads = [
      { name: "   ", email: "user@seatgrid.local", password: "Password123!" },
      { name: "Elena", email: "not-an-email", password: "Password123!" },
      { name: "Elena", email: "user@seatgrid.local", password: "short7" },
      {},
    ];

    for (const payload of payloads) {
      const res = await request(createApp()).post("/api/auth/register").send(payload);
      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: {
          code: "VALIDATION_ERROR",
          message: expect.any(String),
          details: expect.any(Array),
        },
      });
    }
  });
});
