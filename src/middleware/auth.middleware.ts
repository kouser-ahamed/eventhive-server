import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { JwtPayload, UserRole } from "../modules/auth/auth.interface";
import { AppError } from "../utils/AppError";

// Accepts "Authorization: Bearer <token>" and "Authorization: <token>".
// With no roles given, any logged-in user passes.
export const auth = (...roles: UserRole[]): RequestHandler => {
  return (req, _res, next) => {
    const header = req.headers.authorization?.trim();
    // "Bearer" is matched case-insensitively ("bearer <token>" also works)
    const token = header?.replace(/^Bearer\s+/i, "").trim();

    if (!token) {
      throw new AppError(401, "Unauthorized: token missing");
    }

    let decoded: string | jwt.JwtPayload;
    try {
      // Pin the algorithm so a token signed another way is rejected
      decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    } catch {
      throw new AppError(401, "Unauthorized: invalid or expired token");
    }

    if (
      typeof decoded !== "object" ||
      !Number.isInteger(decoded.id) ||
      (decoded.role !== "attendee" && decoded.role !== "organizer")
    ) {
      throw new AppError(401, "Unauthorized: invalid token payload");
    }

    req.user = { id: decoded.id, role: decoded.role } satisfies JwtPayload;

    if (roles.length && !roles.includes(req.user.role)) {
      throw new AppError(403, "Forbidden: you do not have permission");
    }

    next();
  };
};
