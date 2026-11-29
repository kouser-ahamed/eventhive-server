import type { ErrorRequestHandler } from "express";
import { AppError, type ErrorDetail } from "../utils/AppError";

// PostgreSQL error codes mapped to safe client responses
const pgErrors: Record<string, { statusCode: number; message: string }> = {
  "23505": { statusCode: 409, message: "Resource already exists" },
  "22P02": { statusCode: 400, message: "Invalid input" },
  "23514": { statusCode: 400, message: "Value violates a database rule" },
  "22003": { statusCode: 400, message: "Numeric value out of range" },
  "23503": { statusCode: 404, message: "Related resource not found" },
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors: ErrorDetail[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err?.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON body";
  } else if (typeof err?.code === "string" && pgErrors[err.code]) {
    ({ statusCode, message } = pgErrors[err.code]);
  }

  // Log on the server only; never send stack traces or raw SQL errors
  if (statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
};
