import { z } from "zod";

// PostgreSQL INTEGER limit; larger values would fail with error 22003
export const MAX_INT = 2147483647;

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_INT),
});
