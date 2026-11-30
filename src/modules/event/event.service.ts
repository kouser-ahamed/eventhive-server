import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { EventOrganizer, EventRow } from "./event.interface";
import type { CreateEventInput } from "./event.validation";

// Escape LIKE wildcards so "%" and "_" in a search match literally
const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

const createEvent = async (input: CreateEventInput, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } = input;

  // available_seats starts equal to total_seats
  const result = await pool.query<EventRow>(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [title, description, category, date, location, total_seats, price, organizerId],
  );

  return result.rows[0];
};

const getAllEvents = async (search?: string) => {
  if (!search) {
    const result = await pool.query<EventRow>("SELECT * FROM events ORDER BY created_at DESC");
    return result.rows;
  }

  const result = await pool.query<EventRow>(
    `SELECT * FROM events
     WHERE title ILIKE $1 OR description ILIKE $1
     ORDER BY created_at DESC`,
    [`%${escapeLike(search)}%`],
  );
  return result.rows;
};

const getEventById = async (id: number) => {
  const result = await pool.query<
    EventRow & { organizer_name: string; organizer_email: string }
  >(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }

  const organizer: EventOrganizer = {
    id: row.organizer_id,
    name: row.organizer_name,
    email: row.organizer_email,
  };

  // Key order follows the specification: organizer comes right after organizer_id
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

export const eventService = { createEvent, getAllEvents, getEventById };
