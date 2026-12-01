import type { RequestHandler } from "express";
import { sendResponse } from "../../utils/sendResponse";
import { bookingService } from "./booking.service";

const createBooking: RequestHandler = async (req, res) => {
  // attendee_id always comes from the token, never from the body
  const booking = await bookingService.createBooking(req.body, req.user!.id);
  sendResponse(res, 201, "Tickets booked successfully", booking);
};

const getUserBookings: RequestHandler = async (req, res) => {
  const bookings = await bookingService.getUserBookings(req.user!.id);
  sendResponse(res, 200, "Bookings retrieved successfully", bookings);
};

const cancelBooking: RequestHandler = async (req, res) => {
  const { id } = res.locals.params as { id: number };
  const booking = await bookingService.cancelBooking(id, req.user!.id);
  sendResponse(res, 200, "Booking cancelled successfully", booking);
};

export const bookingController = { createBooking, getUserBookings, cancelBooking };
