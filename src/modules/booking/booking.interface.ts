export type BookingStatus = "confirmed" | "cancelled";

// pg returns NUMERIC as a string ("3000.00") and TIMESTAMPTZ as a Date
export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

// One item of GET /api/v1/bookings
export interface UserBooking {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
}
