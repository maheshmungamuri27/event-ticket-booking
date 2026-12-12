import { randomUUID } from 'node:crypto';
import type { Clock } from '../clock.js';
import type { UnitOfWork } from '../db/unitOfWork.js';
import { ConflictError, ForbiddenError, InsufficientSeatsError, NotFoundError } from '../errors.js';
import type { EventRepository } from '../events/eventRepository.js';
import { fromCents } from '../events/money.js';
import { parseOrThrow } from '../validation.js';
import { bookTicketsSchema, type BookTicketsInput } from './bookingSchemas.js';
import type { BookingRepository } from './bookingRepository.js';
import type { BookingRecord, BookingView, BookingWithEvent } from './types.js';

const toView = (booking: BookingRecord): BookingView => ({
  id: booking.id,
  userId: booking.userId,
  eventId: booking.eventId,
  tickets: booking.tickets,
  unitPrice: fromCents(booking.unitPriceCents),
  totalPrice: fromCents(booking.totalPriceCents),
  status: booking.status,
  bookedAt: booking.bookedAt,
  cancelledAt: booking.cancelledAt,
});

/** Booking and cancellation rules. Every state change runs inside one atomic unit of work. */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  book(userId: string, eventId: string, input: BookTicketsInput): BookingView {
    const { tickets } = parseOrThrow(bookTicketsSchema, input);

    return this.unitOfWork.run(() => {
      const event = this.events.findById(eventId);
      if (!event) throw new NotFoundError(`Event ${eventId} was not found`);

      const now = this.clock.now().toISOString();
      if (event.startsAt <= now) {
        throw new ConflictError('This event has already started and can no longer be booked', 'EVENT_STARTED');
      }
      if (!this.events.reserveSeats(eventId, tickets)) {
        throw new InsufficientSeatsError(event.seatsAvailable);
      }

      const booking: BookingRecord = {
        id: randomUUID(),
        userId,
        eventId,
        tickets,
        unitPriceCents: event.priceCents,
        totalPriceCents: event.priceCents * tickets,
        status: 'confirmed',
        bookedAt: now,
        cancelledAt: null,
      };
      this.bookings.insert(booking);
      return toView(booking);
    });
  }

  listForUser(userId: string): BookingWithEvent[] {
    const now = this.clock.now().toISOString();
    return this.bookings.findByUserWithEvent(userId).map((record) => ({
      ...toView(record),
      event: record.event,
      canCancel: record.status === 'confirmed' && record.event.startsAt > now,
    }));
  }

  cancel(userId: string, bookingId: string): BookingView {
    return this.unitOfWork.run(() => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw new NotFoundError(`Booking ${bookingId} was not found`);
      if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
      if (booking.status === 'cancelled') {
        throw new ConflictError('This booking has already been cancelled', 'ALREADY_CANCELLED');
      }

      const event = this.events.findById(booking.eventId);
      const now = this.clock.now().toISOString();
      if (!event || event.startsAt <= now) {
        throw new ConflictError('Bookings cannot be cancelled once the event has started', 'EVENT_STARTED');
      }

      this.bookings.markCancelled(booking.id, now);
      this.events.adjustSeats(booking.eventId, booking.tickets);
      return toView({ ...booking, status: 'cancelled', cancelledAt: now });
    });
  }

  /** Lets the event catalogue ask whether an event can safely be deleted. */
  hasConfirmedBookings(eventId: string): boolean {
    return this.bookings.hasConfirmedBookings(eventId);
  }

  analytics() {
    return this.bookings.analytics(this.clock.now().toISOString());
  }
}
