import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/common.validation";
import { eventController } from "./event.controller";
import { createEventSchema, listEventsQuerySchema } from "./event.validation";

const router = Router();

router.post(
  "/",
  auth("organizer"),
  validate({ body: createEventSchema }),
  eventController.createEvent,
);
router.get("/", validate({ query: listEventsQuerySchema }), eventController.getAllEvents);
router.get("/:id", validate({ params: idParamSchema }), eventController.getEventById);

export const eventRoutes = router;
