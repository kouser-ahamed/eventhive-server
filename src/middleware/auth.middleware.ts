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
    const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : header;

    if (!token) {
      throw new AppError(401, "Unauthorized: token missing");
    }

    let decoded: string | jwt.JwtPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch {
      throw new AppError(401, "Unauthorized: invalid or expired token");
    }

    if (
      typeof decoded !== "object" ||
      typeof decoded.id !== "number" ||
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
