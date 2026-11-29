import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError, type ErrorDetail } from "../utils/AppError";

interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

// Validates body, params and query. Parsed body replaces req.body.
// Express 5 makes req.query a getter, so parsed params and query go to res.locals.
export const validate = (schemas: ValidationSchemas): RequestHandler => {
  return (req, res, next) => {
    const errors: ErrorDetail[] = [];

    for (const part of ["params", "query", "body"] as const) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            field: issue.path.length ? issue.path.join(".") : part,
            message: issue.message,
          });
        }
        continue;
      }

      if (part === "body") {
        req.body = result.data;
      } else {
        res.locals[part] = result.data;
      }
    }

    if (errors.length) {
      throw new AppError(400, "Validation Error", errors);
    }

    next();
  };
};
