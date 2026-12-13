import {
  Prisma,
  type EventCategory,
  type PrismaClient,
} from "../../generated/prisma/client.js";
import { ConflictError, NotFoundError } from "../../errors.js";

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: Prisma.Decimal;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicEvent {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: Prisma.Decimal;
  seatsAvailable: number;
}

export type UpdateEventData = Partial<CreateEventData>;

export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: Date;
  to?: Date;
  minPrice?: Prisma.Decimal;
  maxPrice?: Prisma.Decimal;
  upcomingAfter?: Date;
}

export interface EventRepository {
  findUpcoming(now: Date): Promise<EventRecord[]>;
  search(criteria: EventSearchCriteria): Promise<EventRecord[]>;
  findById(id: string): Promise<EventRecord | null>;
  findByEventCode(eventCode: string): Promise<EventRecord | null>;
  create(data: CreateEventData): Promise<EventRecord>;
  update(id: string, data: UpdateEventData): Promise<EventRecord>;
  addSeats(id: string, seats: number): Promise<EventRecord>;
  delete(id: string): Promise<void>;
  countBookingsByEventId(eventId: string): Promise<number>;
}

export function toPublicEvent(event: EventRecord): PublicEvent {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime.toISOString(),
    ticketPrice: event.ticketPrice.toNumber(),
    seatsAvailable: event.seatsAvailable,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly db: PrismaClient) {}

  async findUpcoming(now: Date): Promise<EventRecord[]> {
    return this.db.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: "asc" },
    });
  }

  async search(criteria: EventSearchCriteria): Promise<EventRecord[]> {
    const where: Prisma.EventWhereInput = {};

    if (criteria.name) {
      where.name = { contains: criteria.name, mode: "insensitive" };
    }
    if (criteria.venue) {
      where.venue = { contains: criteria.venue, mode: "insensitive" };
    }
    if (criteria.category) {
      where.category = criteria.category;
    }

    const priceFilter: Prisma.DecimalFilter = {};
    if (criteria.minPrice) {
      priceFilter.gte = criteria.minPrice;
    }
    if (criteria.maxPrice) {
      priceFilter.lte = criteria.maxPrice;
    }
    if (Object.keys(priceFilter).length > 0) {
      where.ticketPrice = priceFilter;
    }

    const dateTimeFilter: Prisma.DateTimeFilter = {};
    if (criteria.from) {
      dateTimeFilter.gte = criteria.from;
    }
    if (criteria.to) {
      dateTimeFilter.lte = criteria.to;
    }
    if (criteria.upcomingAfter) {
      dateTimeFilter.gt = criteria.upcomingAfter;
    }
    if (Object.keys(dateTimeFilter).length > 0) {
      where.dateTime = dateTimeFilter;
    }

    return this.db.event.findMany({
      where,
      orderBy: { dateTime: "asc" },
    });
  }

  async findById(id: string): Promise<EventRecord | null> {
    return this.db.event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    return this.db.event.findUnique({ where: { eventCode } });
  }

  async create(data: CreateEventData): Promise<EventRecord> {
    try {
      return await this.db.event.create({ data });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictError("An event with this eventCode already exists");
      }
      throw err;
    }
  }

  async update(id: string, data: UpdateEventData): Promise<EventRecord> {
    try {
      return await this.db.event.update({ where: { id }, data });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2002") {
          throw new ConflictError("An event with this eventCode already exists");
        }
        if (err.code === "P2025") {
          throw new NotFoundError("Event not found");
        }
      }
      throw err;
    }
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    try {
      return await this.db.event.update({
        where: { id },
        data: { seatsAvailable: { increment: seats } },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
        throw new NotFoundError("Event not found");
      }
      throw err;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await this.db.event.delete({ where: { id } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2003") {
          throw new ConflictError("Event has existing bookings and cannot be deleted");
        }
        if (err.code === "P2025") {
          throw new NotFoundError("Event not found");
        }
      }
      throw err;
    }
  }

  async countBookingsByEventId(eventId: string): Promise<number> {
    return this.db.booking.count({ where: { eventId } });
  }
}
