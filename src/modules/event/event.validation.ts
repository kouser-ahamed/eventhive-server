import { z } from "zod";
import { MAX_INT } from "../../utils/common.validation";

// NUMERIC(10, 2) limit
const MAX_PRICE = 99999999.99;

// maxLength matches the VARCHAR column size in schema.sql
const requiredText = (label: string, maxLength?: number) => {
  const field = z.string().trim().min(1, `${label} is required`);
  return maxLength ? field.max(maxLength) : field;
};

// An ISO date-time without a timezone, such as "2026-12-10T10:00:00"
const ISO_WITHOUT_TIMEZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

// Accepts any date string JavaScript can parse, such as
// "2026-12-10T10:00:00.000Z" or "2026-12-10T10:00:00".
// A date-time without a timezone is read as UTC, so the result
// does not depend on the server's local timezone.
const toDate = (value: string) =>
  new Date(ISO_WITHOUT_TIMEZONE.test(value) ? `${value}Z` : value);

const dateField = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(toDate(value).getTime()), "Invalid date")
  .transform(toDate);

// Unknown keys (organizer_id, available_seats, ...) are stripped by Zod
export const createEventSchema = z.object({
  title: requiredText("Title", 255),
  description: requiredText("Description"),
  category: requiredText("Category", 100),
  date: dateField,
  location: requiredText("Location", 255),
  total_seats: z.number().int().positive().max(MAX_INT),
  price: z.number().min(0).max(MAX_PRICE),
});

// Same fields as create, all optional, but at least one is required
export const updateEventSchema = createEventSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, "At least one field is required to update");

export const listEventsQuerySchema = z.object({
  search: z.string().trim().optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
