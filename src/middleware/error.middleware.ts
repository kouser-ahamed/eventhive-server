import type { ErrorRequestHandler } from "express";
import { AppError, type ErrorDetail } from "../utils/AppError";

// PostgreSQL error codes mapped to safe client responses
const pgErrors: Record<string, { statusCode: number; message: string }> = {
  "23505": { statusCode: 409, message: "Resource already exists" },
  "22P02": { statusCode: 400, message: "Invalid input" },
  "23514": { statusCode: 400, message: "Value violates a database rule" },
  "22003": { statusCode: 400, message: "Numeric value out of range" },
  "23503": { statusCode: 404, message: "Related resource not found" },
  "22001": { statusCode: 400, message: "Value too long" },
  "22007": { statusCode: 400, message: "Invalid date" },
  "22008": { statusCode: 400, message: "Date out of range" },
};

// express.json() errors (invalid JSON, body too large, ...) carry a 4xx status
const isBodyParserError = (err: unknown): err is { type: string; status: number } =>
  typeof err === "object" &&
  err !== null &&
  "type" in err &&
  "status" in err &&
  typeof err.status === "number" &&
  err.status >= 400 &&
  err.status < 500;

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors: ErrorDetail[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (isBodyParserError(err)) {
    statusCode = err.status;
    message =
      err.type === "entity.parse.failed"
        ? "Invalid JSON body"
        : err.type === "entity.too.large"
          ? "Request body too large"
          : "Invalid request body";
  } else if (typeof err?.code === "string" && pgErrors[err.code]) {
    ({ statusCode, message } = pgErrors[err.code]);
  }

  // Log on the server only; never send stack traces or raw SQL errors.
  // Unexpected errors get the full error, expected ones a single line.
  if (statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  } else {
    console.error(`[${req.method} ${req.originalUrl}] ${statusCode} ${message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
};
