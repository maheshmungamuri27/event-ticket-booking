export type BookingStatus = 'confirmed' | 'cancelled';

/** A booking as stored. Money is in integer cents, times are UTC ISO-8601 strings. */
export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPriceCents: number;
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

/** The booking as exposed through the API. */
export interface BookingView {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  /** Ticket price at the time of booking. */
  unitPrice: number;
  /** `unitPrice` multiplied by `tickets`. */
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

/** A booking with the event it belongs to, for the "My Bookings" list. */
export interface BookingWithEvent extends BookingView {
  event: {
    id: string;
    code: string;
    name: string;
    venue: string;
    category: string;
    startsAt: string;
  };
  /** True while the booking is confirmed and the event has not started. */
  canCancel: boolean;
}
