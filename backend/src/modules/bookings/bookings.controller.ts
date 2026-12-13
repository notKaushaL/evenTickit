import type { NextFunction, Request, Response } from "express";
import { NotFoundError, UnauthorizedError } from "../../errors.js";
import type { BookingsService } from "./bookings.service.js";
import { validateBookTicketsInput } from "./bookings.validator.js";

function requireUserId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError("Authentication required");
  }
  return req.user.id;
}

function requireParamId(value: string | string[] | undefined, message: string): string {
  const id = Array.isArray(value) ? value[0] : value;
  if (!id) {
    throw new NotFoundError(message);
  }
  return id;
}

export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = requireUserId(req);
      const eventId = requireParamId(req.params.id, "Event not found");
      const input = validateBookTicketsInput(req.body);
      const booking = await this.bookingsService.book(userId, eventId, input.tickets);
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  };

  listMine = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = requireUserId(req);
      const bookings = await this.bookingsService.listMine(userId);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = requireUserId(req);
      const bookingId = requireParamId(req.params.id, "Booking not found");
      const booking = await this.bookingsService.cancel(userId, bookingId);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  };
}
