import { z } from "zod";
import { MAX_INT } from "../../utils/common.validation";

export const createBookingSchema = z.object({
  event_id: z.number().int().positive().max(MAX_INT),
  tickets_booked: z.number().int().min(1, "Must be at least 1").max(MAX_INT),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
