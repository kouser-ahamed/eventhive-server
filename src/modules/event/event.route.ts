import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/common.validation";
import { eventController } from "./event.controller";
import {
  createEventSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from "./event.validation";

const router = Router();

router.post(
  "/",
  auth("organizer"),
  validate({ body: createEventSchema }),
  eventController.createEvent,
);
router.get("/", validate({ query: listEventsQuerySchema }), eventController.getAllEvents);
router.get("/:id", validate({ params: idParamSchema }), eventController.getEventById);
router.patch(
  "/:id",
  auth("organizer"),
  validate({ params: idParamSchema, body: updateEventSchema }),
  eventController.updateEvent,
);
router.delete(
  "/:id",
  auth("organizer"),
  validate({ params: idParamSchema }),
  eventController.deleteEvent,
);

export const eventRoutes = router;
