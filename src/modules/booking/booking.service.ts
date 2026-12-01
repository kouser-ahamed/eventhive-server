import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { withTransaction } from "../../utils/withTransaction";
import type { EventRow } from "../event/event.interface";
import type { BookingRow, UserBooking } from "./booking.interface";
import type { CreateBookingInput } from "./booking.validation";

const createBooking = async ({ event_id, tickets_booked }: CreateBookingInput, userId: number) =>
  withTransaction(async (client) => {
    // The row lock stops two people from buying the last seats at the same time
    const eventResult = await client.query<EventRow>(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [event_id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id === userId) {
      throw new AppError(403, "Organizers cannot book their own events");
    }
    if (event.date <= new Date()) {
      throw new AppError(400, "Cannot book an event that has already passed");
    }
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    await client.query(
      "UPDATE events SET available_seats = available_seats - $1, updated_at = NOW() WHERE id = $2",
      [tickets_booked, event_id],
    );

    // total_price is multiplied in SQL (NUMERIC) to avoid JavaScript floating-point errors
    const bookingResult = await client.query<BookingRow>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3, $3::int * $4::numeric)
       RETURNING *`,
      [event_id, userId, tickets_booked, event.price],
    );

    return bookingResult.rows[0];
  });

const getUserBookings = async (userId: number): Promise<UserBooking[]> => {
  const result = await pool.query<{
    id: number;
    tickets_booked: number;
    total_price: string;
    status: UserBooking["status"];
    created_at: Date;
    event_id: number;
    event_title: string;
    event_date: Date;
    event_location: string;
  }>(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title, e.date AS event_date,
            e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  // Key order follows the specification
  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBooking = async (id: number, userId: number) =>
  withTransaction(async (client) => {
    // Checks run in the order the specification gives: 404, 403, 409, 400
    const bookingResult = await client.query<BookingRow>(
      "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
      [id],
    );
    const booking = bookingResult.rows[0];

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You can only cancel your own bookings");
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    const eventResult = await client.query<Pick<EventRow, "date">>(
      "SELECT date FROM events WHERE id = $1 FOR UPDATE",
      [booking.event_id],
    );
    if (eventResult.rows[0].date <= new Date()) {
      throw new AppError(400, "Cannot cancel a booking after the event has started");
    }

    const updated = await client.query<BookingRow>(
      `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id],
    );

    // Give the seats back to the event
    await client.query(
      "UPDATE events SET available_seats = available_seats + $1, updated_at = NOW() WHERE id = $2",
      [booking.tickets_booked, booking.event_id],
    );

    return updated.rows[0];
  });

export const bookingService = { createBooking, getUserBookings, cancelBooking };
