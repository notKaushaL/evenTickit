import type { NextFunction, Request, Response } from "express";
import { NotFoundError } from "../../errors.js";
import type { EventsService } from "./events.service.js";
import {
  validateAddSeatsInput,
  validateCreateEventInput,
  validateSearchEventsQuery,
  validateUpdateEventInput,
} from "./events.validator.js";

function requireEventId(id: string | string[] | undefined): string {
  const value = Array.isArray(id) ? id[0] : id;
  if (!value) {
    throw new NotFoundError("Event not found");
  }
  return value;
}

export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = validateCreateEventInput(req.body);
      const event = await this.eventsService.create(input);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  list = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await this.eventsService.listUpcoming();
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = validateSearchEventsQuery(req.query);
      const events = await this.eventsService.search(query);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = requireEventId(req.params.id);
      const input = validateUpdateEventInput(req.body);
      const event = await this.eventsService.update(id, input);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = requireEventId(req.params.id);
      const input = validateAddSeatsInput(req.body);
      const event = await this.eventsService.addSeats(id, input.seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = requireEventId(req.params.id);
      await this.eventsService.remove(id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}
