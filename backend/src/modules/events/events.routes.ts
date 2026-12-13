import { Router } from "express";
import { authenticate, requireAdmin } from "../../middleware/auth.js";
import type { EventsController } from "./events.controller.js";

export function createEventsRouter(controller: EventsController): Router {
  const router = Router();

  router.use(authenticate);

  router.get("/search", controller.search);
  router.get("/", controller.list);
  router.post("/", requireAdmin, controller.create);
  router.post("/:id/add-seats", requireAdmin, controller.addSeats);
  router.put("/:id", requireAdmin, controller.update);
  router.delete("/:id", requireAdmin, controller.remove);

  return router;
}
