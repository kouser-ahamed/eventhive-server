import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/common.validation";
import { bookingController } from "./booking.controller";
import { createBookingSchema } from "./booking.validation";

const router = Router();

router.post(
  "/",
  auth("attendee", "organizer"),
  validate({ body: createBookingSchema }),
  bookingController.createBooking,
);
router.get("/", auth(), bookingController.getUserBookings);
router.patch(
  "/:id/cancel",
  auth(),
  validate({ params: idParamSchema }),
  bookingController.cancelBooking,
);

export const bookingRoutes = router;
