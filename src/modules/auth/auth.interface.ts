export type UserRole = "attendee" | "organizer";

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface JwtPayload {
  id: number;
  role: UserRole;
}
