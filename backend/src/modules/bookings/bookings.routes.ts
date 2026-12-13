import { Router } from "express";
import { authenticate } from "../../middleware/auth.js";
import type { BookingsController } from "./bookings.controller.js";

export function createBookingsRouter(controller: BookingsController): Router {
  const router = Router();

  router.use(authenticate);
  router.get("/me", controller.listMine);
  router.post("/:id/cancel", controller.cancel);

  return router;
}

export function createEventBookingsRouter(controller: BookingsController): Router {
  const router = Router();

  router.use(authenticate);
  router.post("/:id/book", controller.book);

  return router;
}
