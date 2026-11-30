import type { PoolClient } from "pg";
import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { withTransaction } from "../../utils/withTransaction";
import type { EventOrganizer, EventRow } from "./event.interface";
import type { CreateEventInput, UpdateEventInput } from "./event.validation";

// Columns an organizer may change. The SET clause is built only from this list.
const UPDATABLE_COLUMNS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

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

// Locks the event row for this transaction, then checks existence (404)
// before ownership (403), as the specification requires
const lockOwnedEvent = async (client: PoolClient, id: number, userId: number) => {
  const result = await client.query<EventRow>("SELECT * FROM events WHERE id = $1 FOR UPDATE", [
    id,
  ]);
  const event = result.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found");
  }
  if (event.organizer_id !== userId) {
    throw new AppError(403, "You can only modify your own events");
  }

  return event;
};

const updateEvent = async (id: number, input: UpdateEventInput, userId: number) =>
  withTransaction(async (client) => {
    await lockOwnedEvent(client, id, userId);

    const setClauses: string[] = [];
    const values: unknown[] = [];
    const addSet = (column: string, value: unknown) => {
      values.push(value);
      setClauses.push(`${column} = $${values.length}`);
    };

    for (const column of UPDATABLE_COLUMNS) {
      if (input[column] !== undefined) {
        addSet(column, input[column]);
      }
    }

    // available_seats = new total - confirmed tickets already sold.
    // Without total_seats in the body, available_seats stays unchanged.
    if (input.total_seats !== undefined) {
      const soldResult = await client.query<{ sold: string }>(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [id],
      );
      const sold = Number(soldResult.rows[0].sold);
      const availableSeats = input.total_seats - sold;

      if (availableSeats < 0) {
        throw new AppError(400, "Total seats cannot be lower than tickets already sold");
      }
      addSet("available_seats", availableSeats);
    }

    values.push(id);
    const result = await client.query<EventRow>(
      `UPDATE events
       SET ${setClauses.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING *`,
      values,
    );

    return result.rows[0];
  });

const deleteEvent = async (id: number, userId: number) =>
  withTransaction(async (client) => {
    await lockOwnedEvent(client, id, userId);

    // The row lock stops new bookings between this check and the delete
    const confirmed = await client.query(
      "SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1",
      [id],
    );
    if (confirmed.rowCount) {
      throw new AppError(400, "Cannot delete event with confirmed bookings");
    }

    // Cancelled bookings are removed with the event (ON DELETE CASCADE)
    await client.query("DELETE FROM events WHERE id = $1", [id]);
  });

export const eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
