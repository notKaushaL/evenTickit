import "../setup.js";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seedAdmin } from "../../prisma/seed.js";
import { createApp } from "../../src/app.js";
import { env } from "../../src/config/env.js";
import { prisma } from "../../src/config/prisma.js";
import { Prisma, type EventCategory } from "../../src/generated/prisma/client.js";

const app = createApp();

const TEST_USER_EMAIL = "member@seatgrid.local";
const TEST_USER_PASSWORD = "Password123!";

let adminToken: string;
let userToken: string;
let userId: string;
let eventCodeSequence = 0;

function nextEventCode(prefix = "EVT"): string {
  eventCodeSequence += 1;
  return `${prefix}-${String(eventCodeSequence).padStart(3, "0")}`;
}

/** Builds a deterministic UTC date offset from now, far from DST boundaries. */
function daysFromNow(days: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(12, 0, 0, 0);
  return date;
}

function futureIso(days: number): string {
  return daysFromNow(days).toISOString();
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
      ticketPrice: new Prisma.Decimal(input.ticketPrice ?? "99.00"),
      seatsAvailable: input.seatsAvailable ?? 50,
    },
  });
}

function buildEventPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    eventCode: nextEventCode("API"),
    name: "Future Summit",
    venue: "Grand Arena",
    category: "CONFERENCE",
    dateTime: futureIso(14),
    ticketPrice: 149.5,
    seatsAvailable: 100,
    ...overrides,
  };
}

function withAdmin(token: string): { Authorization: string } {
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

interface EventsResponseLike {
  body: { events: Array<{ id: string }> };
}

function expectEventIds(res: EventsResponseLike, expectedIds: string[]): void {
  const actualIds = res.body.events.map((event) => event.id).sort();
  expect(actualIds).toEqual([...expectedIds].sort());
}

interface SearchFixture {
  past: Awaited<ReturnType<typeof createEventRecord>>;
  summit: Awaited<ReturnType<typeof createEventRecord>>;
  symphony: Awaited<ReturnType<typeof createEventRecord>>;
  marathon: Awaited<ReturnType<typeof createEventRecord>>;
}

async function seedSearchFixture(): Promise<SearchFixture> {
  const past = await createEventRecord({
    eventCode: "PAST-01",
    name: "Past Gala",
    venue: "Old Hall",
    category: "THEATRE",
    dateTime: daysFromNow(-2),
    ticketPrice: "50.00",
    seatsAvailable: 20,
  });
  const summit = await createEventRecord({
    eventCode: "SUMMIT-01",
    name: "Global Summit",
    venue: "Royal Albert Hall",
    category: "CONFERENCE",
    dateTime: daysFromNow(3),
    ticketPrice: "120.00",
    seatsAvailable: 30,
  });
  const symphony = await createEventRecord({
    eventCode: "SYMPHONY-01",
    name: "Symphony Night",
    venue: "Grand Arena",
    category: "CONCERT",
    dateTime: daysFromNow(10),
    ticketPrice: "180.00",
    seatsAvailable: 40,
  });
  const marathon = await createEventRecord({
    eventCode: "MARATHON-01",
    name: "City Marathon",
    venue: "Stadium Park",
    category: "SPORTS",
    dateTime: daysFromNow(30),
    ticketPrice: "250.00",
    seatsAvailable: 500,
  });

  return { past, summit, symphony, marathon };
}

describe("Milestones 4–6: Events (create, list, search, update, delete)", () => {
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

    const userRegistration = await request(app).post("/api/auth/register").send({
      name: "Regular Member",
      email: TEST_USER_EMAIL,
      password: TEST_USER_PASSWORD,
    });
    userToken = userRegistration.body.token;
    userId = userRegistration.body.user.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe("access control", () => {
    it("returns 401 UNAUTHORIZED for unauthenticated GET /api/events and GET /api/events/search", async () => {
      const listRes = await request(app).get("/api/events");
      expectApiError(listRes, 401, "UNAUTHORIZED");

      const searchRes = await request(app).get("/api/events/search");
      expectApiError(searchRes, 401, "UNAUTHORIZED");
    });

    it("returns 403 FORBIDDEN when a USER calls POST, PUT, or DELETE on /api/events", async () => {
      const existing = await createEventRecord();
      const payload = buildEventPayload();

      const createRes = await request(app)
        .post("/api/events")
        .set(withAdmin(userToken))
        .send(payload);
      expectApiError(createRes, 403, "FORBIDDEN");

      const updateRes = await request(app)
        .put(`/api/events/${existing.id}`)
        .set(withAdmin(userToken))
        .send(payload);
      expectApiError(updateRes, 403, "FORBIDDEN");

      const deleteRes = await request(app)
        .delete(`/api/events/${existing.id}`)
        .set(withAdmin(userToken));
      expectApiError(deleteRes, 403, "FORBIDDEN");

      expect(await prisma.event.count()).toBe(1);
    });
  });

  describe("POST /api/events", () => {
    it("creates an event with a trimmed, uppercased eventCode and a case-insensitive category", async () => {
      const dateTime = futureIso(14);

      const res = await request(app).post("/api/events").set(withAdmin(adminToken)).send({
        eventCode: "  conf-01  ",
        name: "Future Summit",
        venue: "Grand Arena",
        category: "conference",
        dateTime,
        ticketPrice: 149.5,
        seatsAvailable: 100,
      });

      expect(res.status).toBe(201);
      expect(res.body.event).toEqual({
        id: expect.any(String),
        eventCode: "CONF-01",
        name: "Future Summit",
        venue: "Grand Arena",
        category: "CONFERENCE",
        dateTime: expect.any(String),
        ticketPrice: 149.5,
        seatsAvailable: 100,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      expect(new Date(res.body.event.dateTime).toISOString()).toBe(dateTime);
      expect(typeof res.body.event.ticketPrice).toBe("number");

      const stored = await prisma.event.findUnique({ where: { id: res.body.event.id } });
      expect(stored?.eventCode).toBe("CONF-01");
    });

    it("returns 409 CONFLICT for a duplicate eventCode with different casing and spacing", async () => {
      await createEventRecord({ eventCode: "CONF-01" });

      const res = await request(app)
        .post("/api/events")
        .set(withAdmin(adminToken))
        .send(buildEventPayload({ eventCode: "  conf-01  " }));

      expectApiError(res, 409, "CONFLICT");
      expect(await prisma.event.count()).toBe(1);
    });

    it("returns 400 for a dateTime in the past", async () => {
      const res = await request(app)
        .post("/api/events")
        .set(withAdmin(adminToken))
        .send(
          buildEventPayload({
            dateTime: new Date(Date.now() - 60_000).toISOString(),
          }),
        );

      expectBadRequest(res);
      expect(await prisma.event.count()).toBe(0);
    });

    it("returns 400 for a negative ticketPrice", async () => {
      const res = await request(app)
        .post("/api/events")
        .set(withAdmin(adminToken))
        .send(buildEventPayload({ ticketPrice: -10 }));

      expectBadRequest(res);
      expect(await prisma.event.count()).toBe(0);
    });

    it("returns 400 for an invalid category", async () => {
      const res = await request(app)
        .post("/api/events")
        .set(withAdmin(adminToken))
        .send(buildEventPayload({ category: "FESTIVAL" }));

      expectBadRequest(res);
      expect(await prisma.event.count()).toBe(0);
    });

    it("returns 400 for a negative seatsAvailable", async () => {
      const res = await request(app)
        .post("/api/events")
        .set(withAdmin(adminToken))
        .send(buildEventPayload({ seatsAvailable: -1 }));

      expectBadRequest(res);
      expect(await prisma.event.count()).toBe(0);
    });

    it("returns 400 for a non-integer seatsAvailable", async () => {
      const res = await request(app)
        .post("/api/events")
        .set(withAdmin(adminToken))
        .send(buildEventPayload({ seatsAvailable: 12.5 }));

      expectBadRequest(res);
      expect(await prisma.event.count()).toBe(0);
    });
  });

  describe("GET /api/events", () => {
    it("returns only upcoming events sorted by dateTime ascending", async () => {
      const past = await createEventRecord({
        name: "Past Gala",
        dateTime: daysFromNow(-1),
        ticketPrice: "10.00",
      });
      const third = await createEventRecord({
        name: "Far Future",
        dateTime: daysFromNow(20),
        ticketPrice: "75.25",
      });
      const first = await createEventRecord({
        name: "Soonest",
        dateTime: daysFromNow(3),
        ticketPrice: "49.99",
        seatsAvailable: 10,
      });
      const second = await createEventRecord({
        name: "Middle",
        dateTime: daysFromNow(10),
        ticketPrice: "60.00",
      });

      const res = await request(app).get("/api/events").set(withAdmin(userToken));

      expect(res.status).toBe(200);
      expect(res.body.events.map((event: { id: string }) => event.id)).toEqual([
        first.id,
        second.id,
        third.id,
      ]);
      expect(res.body.events.some((event: { id: string }) => event.id === past.id)).toBe(false);
      expect(res.body.events.every((event: { dateTime: string }) => Date.parse(event.dateTime) > Date.now())).toBe(true);

      expect(res.body.events[0]).toEqual({
        id: first.id,
        eventCode: first.eventCode,
        name: "Soonest",
        venue: "Grand Arena",
        category: "CONCERT",
        dateTime: first.dateTime.toISOString(),
        ticketPrice: 49.99,
        seatsAvailable: 10,
        createdAt: first.createdAt.toISOString(),
        updatedAt: first.updatedAt.toISOString(),
      });
      expect(typeof res.body.events[0].ticketPrice).toBe("number");
    });
  });

  describe("GET /api/events/search", () => {
    it("filters by name case-insensitive contains", async () => {
      const { summit } = await seedSearchFixture();

      const res = await request(app)
        .get("/api/events/search")
        .query({ name: "summit" })
        .set(withAdmin(userToken));

      expect(res.status).toBe(200);
      expectEventIds(res, [summit.id]);
    });

    it("filters by venue case-insensitive contains", async () => {
      const { summit } = await seedSearchFixture();

      const res = await request(app)
        .get("/api/events/search")
        .query({ venue: "ROYAL" })
        .set(withAdmin(userToken));

      expect(res.status).toBe(200);
      expectEventIds(res, [summit.id]);
    });

    it("filters by exact category matched case-insensitively", async () => {
      const { symphony } = await seedSearchFixture();

      const res = await request(app)
        .get("/api/events/search")
        .query({ category: "concert" })
        .set(withAdmin(userToken));

      expect(res.status).toBe(200);
      expectEventIds(res, [symphony.id]);
    });

    it("filters by from/to date range", async () => {
      const { summit, symphony } = await seedSearchFixture();

      const res = await request(app)
        .get("/api/events/search")
        .query({
          from: daysFromNow(1).toISOString(),
          to: daysFromNow(15).toISOString(),
        })
        .set(withAdmin(userToken));

      expect(res.status).toBe(200);
      expectEventIds(res, [summit.id, symphony.id]);
    });

    it("includes past events when an explicit date range is provided", async () => {
      const { past, summit } = await seedSearchFixture();

      const res = await request(app)
        .get("/api/events/search")
        .query({
          from: daysFromNow(-10).toISOString(),
          to: daysFromNow(5).toISOString(),
        })
        .set(withAdmin(userToken));

      expect(res.status).toBe(200);
      expectEventIds(res, [past.id, summit.id]);
    });

    it("filters by minPrice and maxPrice", async () => {
      const { summit, symphony } = await seedSearchFixture();

      const res = await request(app)
        .get("/api/events/search")
        .query({ minPrice: 120, maxPrice: 180 })
        .set(withAdmin(userToken));

      expect(res.status).toBe(200);
      expectEventIds(res, [summit.id, symphony.id]);
    });

    it("defaults to upcoming events only when neither from nor to is provided", async () => {
      const { summit, symphony, marathon } = await seedSearchFixture();

      const res = await request(app).get("/api/events/search").set(withAdmin(userToken));

      expect(res.status).toBe(200);
      expectEventIds(res, [summit.id, symphony.id, marathon.id]);
      expect(res.body.events.every((event: { dateTime: string }) => Date.parse(event.dateTime) > Date.now())).toBe(true);
    });

    it("returns 400 when from is after to", async () => {
      const res = await request(app)
        .get("/api/events/search")
        .query({
          from: daysFromNow(10).toISOString(),
          to: daysFromNow(1).toISOString(),
        })
        .set(withAdmin(userToken));

      expectBadRequest(res);
    });

    it("returns 400 when minPrice is greater than maxPrice", async () => {
      const res = await request(app)
        .get("/api/events/search")
        .query({ minPrice: 200, maxPrice: 100 })
        .set(withAdmin(userToken));

      expectBadRequest(res);
    });

    it("returns 400 for an invalid category", async () => {
      const res = await request(app)
        .get("/api/events/search")
        .query({ category: "festival" })
        .set(withAdmin(userToken));

      expectBadRequest(res);
    });
  });

  describe("PUT /api/events/:id", () => {
    it("returns 200 with the updated event while keeping its own eventCode", async () => {
      const original = await createEventRecord({
        eventCode: "SUMMIT-01",
        name: "Global Summit",
        venue: "Grand Arena",
        category: "CONFERENCE",
        dateTime: daysFromNow(5),
        ticketPrice: "120.00",
        seatsAvailable: 30,
      });
      const other = await createEventRecord({
        eventCode: "SUMMIT-02",
        name: "Other Event",
        dateTime: daysFromNow(8),
      });

      const updatedDateTime = futureIso(25);
      const res = await request(app)
        .put(`/api/events/${original.id}`)
        .set(withAdmin(adminToken))
        .send({
          eventCode: " summit-01 ",
          name: "Global Summit 2027",
          venue: "ExCeL London",
          category: "conference",
          dateTime: updatedDateTime,
          ticketPrice: 175.5,
          seatsAvailable: 75,
        });

      expect(res.status).toBe(200);
      expect(res.body.event).toEqual({
        id: original.id,
        eventCode: "SUMMIT-01",
        name: "Global Summit 2027",
        venue: "ExCeL London",
        category: "CONFERENCE",
        dateTime: expect.any(String),
        ticketPrice: 175.5,
        seatsAvailable: 75,
        createdAt: original.createdAt.toISOString(),
        updatedAt: expect.any(String),
      });
      expect(new Date(res.body.event.dateTime).toISOString()).toBe(updatedDateTime);
      expect(typeof res.body.event.ticketPrice).toBe("number");

      const otherStillIntact = await prisma.event.findUnique({ where: { id: other.id } });
      expect(otherStillIntact?.eventCode).toBe("SUMMIT-02");
    });

    it("returns 409 CONFLICT when updating to another event's eventCode", async () => {
      const original = await createEventRecord({ eventCode: "SUMMIT-01" });
      const other = await createEventRecord({ eventCode: "SUMMIT-02" });

      const res = await request(app)
        .put(`/api/events/${original.id}`)
        .set(withAdmin(adminToken))
        .send(buildEventPayload({ eventCode: " summit-02 " }));

      expectApiError(res, 409, "CONFLICT");

      const unchanged = await prisma.event.findUnique({ where: { id: original.id } });
      expect(unchanged?.eventCode).toBe("SUMMIT-01");
      expect(other.eventCode).toBe("SUMMIT-02");
    });

    it("returns 404 NOT_FOUND for a non-existent event id", async () => {
      const created = await request(app)
        .post("/api/events")
        .set(withAdmin(adminToken))
        .send(buildEventPayload());
      expect(created.status).toBe(201);

      const res = await request(app)
        .put(`/api/events/${randomUUID()}`)
        .set(withAdmin(adminToken))
        .send(buildEventPayload());

      expectApiError(res, 404, "NOT_FOUND");
    });
  });

  describe("DELETE /api/events/:id", () => {
    it("returns 204 with an empty body when the event has no bookings", async () => {
      const event = await createEventRecord();

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set(withAdmin(adminToken));

      expect(res.status).toBe(204);
      expect(res.text).toBe("");
      expect(await prisma.event.findUnique({ where: { id: event.id } })).toBeNull();
    });

    it("returns 409 CONFLICT when a booking references the event", async () => {
      const event = await createEventRecord();
      await prisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          tickets: 2,
          totalPrice: new Prisma.Decimal("198.00"),
        },
      });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set(withAdmin(adminToken));

      expectApiError(res, 409, "CONFLICT");
      expect(await prisma.event.findUnique({ where: { id: event.id } })).not.toBeNull();
    });

    it("returns 404 NOT_FOUND for a non-existent event id", async () => {
      const created = await request(app)
        .post("/api/events")
        .set(withAdmin(adminToken))
        .send(buildEventPayload());
      expect(created.status).toBe(201);

      const res = await request(app)
        .delete(`/api/events/${randomUUID()}`)
        .set(withAdmin(adminToken));

      expectApiError(res, 404, "NOT_FOUND");
    });
  });
});
