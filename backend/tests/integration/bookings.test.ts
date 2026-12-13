import "../setup.js";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seedAdmin } from "../../prisma/seed.js";
import { createApp } from "../../src/app.js";
import { env } from "../../src/config/env.js";
import { prisma } from "../../src/config/prisma.js";
import {
  Prisma,
  type BookingStatus,
  type EventCategory,
} from "../../src/generated/prisma/client.js";

const app = createApp();

const TEST_PASSWORD = "Password123!";

let adminToken: string;
let userToken: string;
let otherUserToken: string;
let userId: string;
let otherUserId: string;
let eventCodeSequence = 0;

function nextEventCode(prefix = "BOOK"): string {
  eventCodeSequence += 1;
  return `${prefix}-${String(eventCodeSequence).padStart(3, "0")}`;
}

function daysFromNow(days: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(12, 0, 0, 0);
  return date;
}

function hoursAgo(hours: number): Date {
  const date = new Date(Date.now() - hours * 60 * 60 * 1000);
  date.setUTCMilliseconds(0);
  return date;
}

interface EventRecordInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateTime?: Date;
  ticketPrice?: string;
  seatsAvailable?: number;
}

async function createEventRecord(input: EventRecordInput = {}) {
  return prisma.event.create({
    data: {
      eventCode: input.eventCode ?? nextEventCode(),
      name: input.name ?? "Seatgrid Live",
      venue: input.venue ?? "Grand Arena",
      category: input.category ?? "CONCERT",
      dateTime: input.dateTime ?? daysFromNow(7),
      ticketPrice: new Prisma.Decimal(input.ticketPrice ?? "100.00"),
      seatsAvailable: input.seatsAvailable ?? 50,
    },
  });
}

interface BookingRecordInput {
  eventId: string;
  userId?: string;
  tickets?: number;
  totalPrice?: string;
  status?: BookingStatus;
  bookedAt?: Date;
}

async function createBookingRecord(input: BookingRecordInput) {
  return prisma.booking.create({
    data: {
      userId: input.userId ?? userId,
      eventId: input.eventId,
      tickets: input.tickets ?? 1,
      totalPrice: new Prisma.Decimal(input.totalPrice ?? "100.00"),
      status: input.status ?? "CONFIRMED",
      ...(input.bookedAt ? { bookedAt: input.bookedAt } : {}),
    },
  });
}

function withAuth(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

interface ApiResponseLike {
  status: number;
  body: unknown;
}

function expectApiError(res: ApiResponseLike, status: number, code: string): void {
  expect(res.status).toBe(status);
  expect(res.body).toEqual({
    error: {
      code,
      message: expect.any(String),
      details: null,
    },
  });
}

function expectBadRequest(res: ApiResponseLike): void {
  expect(res.status).toBe(400);
  expect(res.body).toMatchObject({
    error: {
      message: expect.any(String),
    },
  });
}

describe("Milestones 7–10: Bookings & concurrency", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    await seedAdmin(prisma, {
      name: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
    });

    const adminLogin = await request(app).post("/api/auth/login").send({
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
    });
    adminToken = adminLogin.body.token;

    const primaryRegistration = await request(app).post("/api/auth/register").send({
      name: "Primary Member",
      email: "primary@seatgrid.local",
      password: TEST_PASSWORD,
    });
    userToken = primaryRegistration.body.token;
    userId = primaryRegistration.body.user.id;

    const otherRegistration = await request(app).post("/api/auth/register").send({
      name: "Other Member",
      email: "other@seatgrid.local",
      password: TEST_PASSWORD,
    });
    otherUserToken = otherRegistration.body.token;
    otherUserId = otherRegistration.body.user.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe("POST /api/events/:id/book", () => {
    it("decrements seats and returns 201 with a CONFIRMED booking and snapshotted totalPrice", async () => {
      const event = await createEventRecord({
        name: "Snapshot Live",
        ticketPrice: "120.50",
        seatsAvailable: 10,
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(withAuth(userToken))
        .send({ tickets: 4 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        id: expect.any(String),
        userId,
        eventId: event.id,
        tickets: 4,
        totalPrice: 482,
        status: "CONFIRMED",
        bookedAt: expect.any(String),
      });
      expect(typeof res.body.booking.totalPrice).toBe("number");
      expect(Number.isNaN(Date.parse(res.body.booking.bookedAt))).toBe(false);

      const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(updatedEvent.seatsAvailable).toBe(6);

      const booking = await prisma.booking.findUniqueOrThrow({
        where: { id: res.body.booking.id },
      });
      expect(booking.status).toBe("CONFIRMED");
      expect(booking.totalPrice.toNumber()).toBe(482);

      await prisma.event.update({
        where: { id: event.id },
        data: { ticketPrice: new Prisma.Decimal("999.00") },
      });

      const mine = await request(app).get("/api/bookings/me").set(withAuth(userToken));
      expect(mine.status).toBe(200);
      const snapshot = mine.body.bookings.find(
        (item: { id: string }) => item.id === res.body.booking.id,
      );
      expect(snapshot.totalPrice).toBe(482);
      expect(snapshot.event.ticketPrice).toBe(999);
    });

    it("returns 400 for 0, negative, decimal, or missing tickets without changing seats", async () => {
      const event = await createEventRecord({ seatsAvailable: 10 });
      const invalidPayloads = [{ tickets: 0 }, { tickets: -1 }, { tickets: 1.5 }, {}];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set(withAuth(userToken))
          .send(payload);
        expectBadRequest(res);
      }

      const unchanged = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(unchanged.seatsAvailable).toBe(10);
      expect(await prisma.booking.count()).toBe(0);
    });

    it("returns 404 for a missing event", async () => {
      const controlEvent = await createEventRecord({ seatsAvailable: 5 });
      const control = await request(app)
        .post(`/api/events/${controlEvent.id}/book`)
        .set(withAuth(userToken))
        .send({ tickets: 1 });
      expect(control.status).toBe(201);

      const res = await request(app)
        .post(`/api/events/${randomUUID()}/book`)
        .set(withAuth(userToken))
        .send({ tickets: 1 });

      expectApiError(res, 404, "NOT_FOUND");
    });

    it("returns 409 for a past event without changing seats", async () => {
      const event = await createEventRecord({
        dateTime: daysFromNow(-1),
        seatsAvailable: 5,
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(withAuth(userToken))
        .send({ tickets: 1 });

      expectApiError(res, 409, "CONFLICT");

      const unchanged = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(unchanged.seatsAvailable).toBe(5);
      expect(await prisma.booking.count()).toBe(0);
    });

    it("returns 409 when tickets exceed seatsAvailable without changing seats", async () => {
      const event = await createEventRecord({ seatsAvailable: 2 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(withAuth(userToken))
        .send({ tickets: 3 });

      expectApiError(res, 409, "CONFLICT");

      const unchanged = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(unchanged.seatsAvailable).toBe(2);
      expect(await prisma.booking.count()).toBe(0);
    });
  });

  describe("POST /api/events/:id/add-seats", () => {
    it("increments seatsAvailable as ADMIN and returns 200 with { event }", async () => {
      const event = await createEventRecord({ seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(withAuth(adminToken))
        .send({ seats: 5 });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({
        id: event.id,
        eventCode: event.eventCode,
        seatsAvailable: 15,
      });
      expect(res.body.event.ticketPrice).toBe(100);

      const updated = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(updated.seatsAvailable).toBe(15);
    });

    it("returns 403 FORBIDDEN when a USER tries to add seats", async () => {
      const event = await createEventRecord({ seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(withAuth(userToken))
        .send({ seats: 5 });

      expectApiError(res, 403, "FORBIDDEN");

      const unchanged = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(unchanged.seatsAvailable).toBe(10);
    });

    it("returns 404 NOT_FOUND for a missing event", async () => {
      const controlEvent = await createEventRecord({ seatsAvailable: 10 });
      const control = await request(app)
        .post(`/api/events/${controlEvent.id}/add-seats`)
        .set(withAuth(adminToken))
        .send({ seats: 1 });
      expect(control.status).toBe(200);

      const res = await request(app)
        .post(`/api/events/${randomUUID()}/add-seats`)
        .set(withAuth(adminToken))
        .send({ seats: 1 });

      expectApiError(res, 404, "NOT_FOUND");
    });

    it("returns 400 for 0, negative, or non-integer seats without changing seats", async () => {
      const event = await createEventRecord({ seatsAvailable: 10 });
      const invalidPayloads = [{ seats: 0 }, { seats: -3 }, { seats: 2.5 }];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set(withAuth(adminToken))
          .send(payload);
        expectBadRequest(res);
      }

      const unchanged = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(unchanged.seatsAvailable).toBe(10);
    });
  });

  describe("GET /api/bookings/me", () => {
    it("returns only the caller's bookings with event summaries, sorted bookedAt DESC", async () => {
      const olderEvent = await createEventRecord({
        eventCode: "ME-OLDER",
        name: "Older Show",
        venue: "Old Hall",
        category: "THEATRE",
        dateTime: daysFromNow(5),
        ticketPrice: "80.00",
        seatsAvailable: 20,
      });
      const newerEvent = await createEventRecord({
        eventCode: "ME-NEWER",
        name: "Newer Show",
        venue: "New Hall",
        category: "CONFERENCE",
        dateTime: daysFromNow(9),
        ticketPrice: "120.00",
        seatsAvailable: 30,
      });

      const olderBooking = await createBookingRecord({
        eventId: olderEvent.id,
        tickets: 1,
        totalPrice: "80.00",
        bookedAt: hoursAgo(30),
      });
      const newerBooking = await createBookingRecord({
        eventId: newerEvent.id,
        tickets: 2,
        totalPrice: "240.00",
        bookedAt: hoursAgo(1),
      });
      const otherBooking = await createBookingRecord({
        eventId: olderEvent.id,
        userId: otherUserId,
        tickets: 3,
        totalPrice: "240.00",
        bookedAt: hoursAgo(0),
      });

      const res = await request(app).get("/api/bookings/me").set(withAuth(userToken));

      expect(res.status).toBe(200);
      expect(res.body.bookings.map((booking: { id: string }) => booking.id)).toEqual([
        newerBooking.id,
        olderBooking.id,
      ]);
      expect(
        res.body.bookings.some((booking: { id: string }) => booking.id === otherBooking.id),
      ).toBe(false);
      expect(res.body.bookings.every((booking: { userId: string }) => booking.userId === userId)).toBe(
        true,
      );

      expect(res.body.bookings[0]).toMatchObject({
        id: newerBooking.id,
        userId,
        eventId: newerEvent.id,
        tickets: 2,
        totalPrice: 240,
        bookedAt: newerBooking.bookedAt.toISOString(),
        status: "CONFIRMED",
        event: {
          id: newerEvent.id,
          eventCode: "ME-NEWER",
          name: "Newer Show",
          venue: "New Hall",
          category: "CONFERENCE",
          dateTime: newerEvent.dateTime.toISOString(),
          ticketPrice: 120,
        },
      });
      expect(typeof res.body.bookings[0].totalPrice).toBe("number");
      expect(typeof res.body.bookings[0].event.ticketPrice).toBe("number");
    });
  });

  describe("POST /api/bookings/:id/cancel", () => {
    it("cancels an upcoming booking, restores seats, and returns 200 with { booking }", async () => {
      const event = await createEventRecord({ ticketPrice: "100.00", seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(withAuth(userToken))
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);
      const bookingId = bookRes.body.booking.id;

      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set(withAuth(userToken));

      expect(res.status).toBe(200);
      expect(res.body.booking).toMatchObject({
        id: bookingId,
        userId,
        eventId: event.id,
        tickets: 2,
        totalPrice: 200,
        status: "CANCELLED",
      });

      const booking = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
      expect(booking.status).toBe("CANCELLED");

      const restored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(restored.seatsAvailable).toBe(10);
    });

    it("returns 403 FORBIDDEN when cancelling another user's booking", async () => {
      const event = await createEventRecord({ seatsAvailable: 8 });
      const booking = await createBookingRecord({
        eventId: event.id,
        tickets: 2,
        totalPrice: "200.00",
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set(withAuth(otherUserToken));

      expectApiError(res, 403, "FORBIDDEN");

      const unchangedBooking = await prisma.booking.findUniqueOrThrow({
        where: { id: booking.id },
      });
      expect(unchangedBooking.status).toBe("CONFIRMED");

      const unchangedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(unchangedEvent.seatsAvailable).toBe(8);
    });

    it("returns 404 NOT_FOUND for a missing booking", async () => {
      const event = await createEventRecord({ seatsAvailable: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(withAuth(userToken))
        .send({ tickets: 1 });
      expect(bookRes.status).toBe(201);

      const control = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set(withAuth(userToken));
      expect(control.status).toBe(200);

      const res = await request(app)
        .post(`/api/bookings/${randomUUID()}/cancel`)
        .set(withAuth(userToken));

      expectApiError(res, 404, "NOT_FOUND");
    });

    it("returns 409 for a started event without changing booking or seats", async () => {
      const event = await createEventRecord({
        dateTime: daysFromNow(-2),
        seatsAvailable: 4,
      });
      const booking = await createBookingRecord({
        eventId: event.id,
        tickets: 2,
        totalPrice: "200.00",
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set(withAuth(userToken));

      expectApiError(res, 409, "CONFLICT");

      const unchangedBooking = await prisma.booking.findUniqueOrThrow({
        where: { id: booking.id },
      });
      expect(unchangedBooking.status).toBe("CONFIRMED");

      const unchangedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(unchangedEvent.seatsAvailable).toBe(4);
    });

    it("returns 409 for an already cancelled booking without changing seats", async () => {
      const event = await createEventRecord({ seatsAvailable: 4 });
      const booking = await createBookingRecord({
        eventId: event.id,
        tickets: 2,
        totalPrice: "200.00",
        status: "CANCELLED",
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set(withAuth(userToken));

      expectApiError(res, 409, "CONFLICT");

      const unchangedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(unchangedEvent.seatsAvailable).toBe(4);
    });
  });

  describe("authentication", () => {
    it("returns 401 UNAUTHORIZED for all booking routes without a token", async () => {
      const event = await createEventRecord({ seatsAvailable: 10 });
      const booking = await createBookingRecord({
        eventId: event.id,
        tickets: 1,
        totalPrice: "100.00",
      });

      const bookRes = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
      expectApiError(bookRes, 401, "UNAUTHORIZED");

      const addSeatsRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .send({ seats: 1 });
      expectApiError(addSeatsRes, 401, "UNAUTHORIZED");

      const listRes = await request(app).get("/api/bookings/me");
      expectApiError(listRes, 401, "UNAUTHORIZED");

      const cancelRes = await request(app).post(`/api/bookings/${booking.id}/cancel`);
      expectApiError(cancelRes, 401, "UNAUTHORIZED");
    });
  });

  describe("concurrency", () => {
    it("allows exactly one of two simultaneous bookings when only 3 seats remain", async () => {
      const event = await createEventRecord({ seatsAvailable: 3 });

      const [first, second] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set(withAuth(userToken))
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set(withAuth(userToken))
          .send({ tickets: 2 }),
      ]);

      expect([first.status, second.status].sort()).toEqual([201, 409]);

      const updated = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(updated.seatsAvailable).toBe(1);
      expect(await prisma.booking.count({ where: { eventId: event.id } })).toBe(1);
    });

    it("cancels exactly once when two cancellations race for the same booking", async () => {
      const event = await createEventRecord({ seatsAvailable: 8 });
      const booking = await createBookingRecord({
        eventId: event.id,
        tickets: 2,
        totalPrice: "200.00",
      });

      const [first, second] = await Promise.all([
        request(app)
          .post(`/api/bookings/${booking.id}/cancel`)
          .set(withAuth(userToken)),
        request(app)
          .post(`/api/bookings/${booking.id}/cancel`)
          .set(withAuth(userToken)),
      ]);

      expect([first.status, second.status].sort()).toEqual([200, 409]);

      const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(updatedEvent.seatsAvailable).toBe(10);

      const updatedBooking = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
      expect(updatedBooking.status).toBe("CANCELLED");
    });
  });
});
