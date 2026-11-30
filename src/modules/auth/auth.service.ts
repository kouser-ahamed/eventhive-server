import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import type { JwtPayload, UserRow } from "./auth.interface";
import type { LoginInput, SignupInput } from "./auth.validation";

const SALT_ROUNDS = 10;

// Compared against when the email is unknown, so a missing user takes
// as long as a wrong password and response time does not reveal which emails exist
const DUMMY_HASH = bcrypt.hashSync("dummy-password", SALT_ROUNDS);

const signup = async ({ name, email, password, role }: SignupInput) => {
  // Emails are unique without regard to case (see users_email_lower_idx)
  const existing = await pool.query("SELECT id FROM users WHERE LOWER(email) = LOWER($1)", [
    email,
  ]);
  if (existing.rowCount) {
    throw new AppError(409, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await pool.query<Omit<UserRow, "password">>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role],
  );

  return result.rows[0];
};

const login = async ({ email, password }: LoginInput) => {
  const result = await pool.query<UserRow>(
    "SELECT id, name, email, password, role FROM users WHERE LOWER(email) = LOWER($1)",
    [email],
  );
  const user = result.rows[0];

  // Same message for unknown email and wrong password
  const passwordMatches = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
  if (!user || !passwordMatches) {
    throw new AppError(401, "Invalid email or password");
  }

  const payload: JwtPayload = { id: user.id, role: user.role };
  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

export const authService = { signup, login };
