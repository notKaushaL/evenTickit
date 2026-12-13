import {
  Prisma,
  type BookingStatus,
  type EventCategory,
  type PrismaClient,
} from "../../generated/prisma/client.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../../errors.js";

export interface BookingEventSummaryRecord {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: Prisma.Decimal;
}

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: Prisma.Decimal;
  bookedAt: Date;
  status: BookingStatus;
}

export interface BookingWithEventRecord extends BookingRecord {
  event: BookingEventSummaryRecord;
}

export interface PublicBookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
}

export interface PublicBooking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface PublicBookingWithEvent extends PublicBooking {
  event: PublicBookingEventSummary;
}

export interface BookingRepository {
  book(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<BookingRecord>;
  findForUser(userId: string): Promise<BookingWithEventRecord[]>;
  cancel(bookingId: string, userId: string, now: Date): Promise<BookingRecord>;
}

export function toPublicBooking(booking: BookingRecord): PublicBooking {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: booking.totalPrice.toNumber(),
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
  };
}

export function toPublicBookingWithEvent(
  booking: BookingWithEventRecord,
): PublicBookingWithEvent {
  return {
    ...toPublicBooking(booking),
    event: {
      id: booking.event.id,
      eventCode: booking.event.eventCode,
      name: booking.event.name,
      venue: booking.event.venue,
      category: booking.event.category,
      dateTime: booking.event.dateTime.toISOString(),
      ticketPrice: booking.event.ticketPrice.toNumber(),
    },
  };
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly db: PrismaClient) {}

  async book(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<BookingRecord> {
    return this.db.$transaction(async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: eventId },
        select: {
          id: true,
          dateTime: true,
          ticketPrice: true,
          seatsAvailable: true,
        },
      });

      if (!event) {
        throw new NotFoundError("Event not found");
      }
      if (event.dateTime.getTime() <= now.getTime()) {
        throw new ConflictError("Event has already started");
      }
      if (event.seatsAvailable < tickets) {
        throw new ConflictError("Not enough seats available");
      }

      const update = await tx.event.updateMany({
        where: {
          id: eventId,
          dateTime: { gt: now },
          seatsAvailable: { gte: tickets },
        },
        data: { seatsAvailable: { decrement: tickets } },
      });

      if (update.count === 0) {
        const current = await tx.event.findUnique({
          where: { id: eventId },
          select: { dateTime: true, seatsAvailable: true },
        });

        if (!current) {
          throw new NotFoundError("Event not found");
        }
        if (current.dateTime.getTime() <= now.getTime()) {
          throw new ConflictError("Event has already started");
        }
        throw new ConflictError("Not enough seats available");
      }

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice: event.ticketPrice.mul(tickets),
          status: "CONFIRMED",
        },
      });
    });
  }

  async findForUser(userId: string): Promise<BookingWithEventRecord[]> {
    return this.db.booking.findMany({
      where: { userId },
      orderBy: { bookedAt: "desc" },
      include: {
        event: {
          select: {
            id: true,
            eventCode: true,
            name: true,
            venue: true,
            category: true,
            dateTime: true,
            ticketPrice: true,
          },
        },
      },
    });
  }

  async cancel(bookingId: string, userId: string, now: Date): Promise<BookingRecord> {
    return this.db.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: { select: { dateTime: true } } },
      });

      if (!booking) {
        throw new NotFoundError("Booking not found");
      }
      if (booking.userId !== userId) {
        throw new ForbiddenError("You can only cancel your own bookings");
      }
      if (booking.event.dateTime.getTime() <= now.getTime()) {
        throw new ConflictError("Event has already started");
      }
      if (booking.status === "CANCELLED") {
        throw new ConflictError("Booking is already cancelled");
      }

      const update = await tx.booking.updateMany({
        where: { id: bookingId, userId, status: "CONFIRMED" },
        data: { status: "CANCELLED" },
      });

      if (update.count === 0) {
        const current = await tx.booking.findUnique({
          where: { id: bookingId },
          select: { userId: true },
        });
        if (!current) {
          throw new NotFoundError("Booking not found");
        }
        if (current.userId !== userId) {
          throw new ForbiddenError("You can only cancel your own bookings");
        }
        throw new ConflictError("Booking is no longer eligible for cancellation");
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      return tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
    });
  }
}
