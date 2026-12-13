import { Prisma } from "../../generated/prisma/client.js";
import { ConflictError, NotFoundError } from "../../errors.js";
import {
  toPublicEvent,
  type EventRepository,
  type PublicEvent,
  type UpdateEventData,
} from "./events.repository.js";
import type {
  CreateEventInput,
  SearchEventsInput,
  UpdateEventInput,
} from "./events.validator.js";

export class EventsService {
  constructor(private readonly eventsRepo: EventRepository) {}

  async create(input: CreateEventInput): Promise<PublicEvent> {
    const existing = await this.eventsRepo.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError("An event with this eventCode already exists");
    }

    const event = await this.eventsRepo.create({
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: input.dateTime,
      ticketPrice: new Prisma.Decimal(input.ticketPrice),
      seatsAvailable: input.seatsAvailable,
    });

    return toPublicEvent(event);
  }

  async listUpcoming(): Promise<PublicEvent[]> {
    const events = await this.eventsRepo.findUpcoming(new Date());
    return events.map(toPublicEvent);
  }

  async search(input: SearchEventsInput): Promise<PublicEvent[]> {
    const hasExplicitRange = input.from !== undefined || input.to !== undefined;

    const events = await this.eventsRepo.search({
      name: input.name,
      venue: input.venue,
      category: input.category,
      from: input.from,
      to: input.to,
      minPrice: input.minPrice !== undefined ? new Prisma.Decimal(input.minPrice) : undefined,
      maxPrice: input.maxPrice !== undefined ? new Prisma.Decimal(input.maxPrice) : undefined,
      upcomingAfter: hasExplicitRange ? undefined : new Date(),
    });

    return events.map(toPublicEvent);
  }

  async update(id: string, input: UpdateEventInput): Promise<PublicEvent> {
    const existing = await this.eventsRepo.findById(id);
    if (!existing) {
      throw new NotFoundError("Event not found");
    }

    if (input.eventCode !== undefined) {
      const codeOwner = await this.eventsRepo.findByEventCode(input.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError("An event with this eventCode already exists");
      }
    }

    const data: UpdateEventData = {};
    if (input.eventCode !== undefined) data.eventCode = input.eventCode;
    if (input.name !== undefined) data.name = input.name;
    if (input.venue !== undefined) data.venue = input.venue;
    if (input.category !== undefined) data.category = input.category;
    if (input.dateTime !== undefined) data.dateTime = input.dateTime;
    if (input.ticketPrice !== undefined) {
      data.ticketPrice = new Prisma.Decimal(input.ticketPrice);
    }
    if (input.seatsAvailable !== undefined) data.seatsAvailable = input.seatsAvailable;

    const event = await this.eventsRepo.update(id, data);
    return toPublicEvent(event);
  }

  async addSeats(id: string, seats: number): Promise<PublicEvent> {
    const existing = await this.eventsRepo.findById(id);
    if (!existing) {
      throw new NotFoundError("Event not found");
    }

    const event = await this.eventsRepo.addSeats(id, seats);
    return toPublicEvent(event);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.eventsRepo.findById(id);
    if (!existing) {
      throw new NotFoundError("Event not found");
    }

    const bookingCount = await this.eventsRepo.countBookingsByEventId(id);
    if (bookingCount > 0) {
      throw new ConflictError("Event has existing bookings and cannot be deleted");
    }

    await this.eventsRepo.delete(id);
  }
}
