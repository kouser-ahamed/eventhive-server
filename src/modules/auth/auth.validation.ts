import { z } from "zod";

// Max lengths match the VARCHAR(255) columns in schema.sql
export const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  email: z.email().max(255),
  password: z.string().min(1, "Password is required"),
  role: z.enum(["attendee", "organizer"]).default("attendee"),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1, "Password is required"),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
