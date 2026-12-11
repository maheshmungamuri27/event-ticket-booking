import { beforeEach, describe, expect, it } from 'vitest';
import { AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../src/errors.js';
import { createTestContext, type TestContext } from '../helpers/context.js';
import { daysFromNow, eventInput } from '../helpers/fixtures.js';

/** Runs `fn` and returns the AppError it throws, failing the test if it does not throw. */
function thrownBy(fn: () => unknown): AppError {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    return error as AppError;
  }
  throw new Error('Expected the call to throw');
}

describe('BookingService', () => {
  let ctx: TestContext;
  let alice: string;
  let bob: string;
  let eventId: string;

  const seats = () => ctx.eventService.getById(eventId).seatsAvailable;

  beforeEach(async () => {
    ctx = createTestContext();
    alice = (await ctx.authService.register({ name: 'Alice', email: 'alice@example.com', password: 'password-1' })).id;
    bob = (await ctx.authService.register({ name: 'Bob', email: 'bob@example.com', password: 'password-2' })).id;
    eventId = ctx.eventService.create(eventInput({ seatsAvailable: 10, price: 25.5 })).id;
  });

  describe('book', () => {
    it('creates a confirmed booking with the total price and booking time', () => {
      const booking = ctx.bookingService.book(alice, eventId, { tickets: 2 });

      expect(booking).toMatchObject({
        userId: alice,
        eventId,
        tickets: 2,
        unitPrice: 25.5,
        totalPrice: 51,
        status: 'confirmed',
        bookedAt: '2030-01-01T10:00:00.000Z',
      });
      expect(booking.id).toEqual(expect.any(String));
    });

    it('decreases the seats available by the number of tickets', () => {
      ctx.bookingService.book(alice, eventId, { tickets: 3 });
      expect(seats()).toBe(7);
    });

    it('computes totals exactly in cents', () => {
      const cheap = ctx.eventService.create(eventInput({ code: 'CHEAP', price: 19.99 }));
      expect(ctx.bookingService.book(alice, cheap.id, { tickets: 3 }).totalPrice).toBe(59.97);
    });

    it('keeps the price at the time of booking when the event price changes later', () => {
      const booking = ctx.bookingService.book(alice, eventId, { tickets: 2 });
      ctx.eventService.update(eventId, { price: 99 });

      const [stored] = ctx.bookingService.listForUser(alice);
      expect(stored).toMatchObject({ id: booking.id, unitPrice: 25.5, totalPrice: 51 });
    });

    it('lets the same user book an event more than once', () => {
      ctx.bookingService.book(alice, eventId, { tickets: 1 });
      ctx.bookingService.book(alice, eventId, { tickets: 1 });
      expect(ctx.bookingService.listForUser(alice)).toHaveLength(2);
      expect(seats()).toBe(8);
    });

    it('allows booking every remaining seat, then rejects further bookings', () => {
      ctx.bookingService.book(alice, eventId, { tickets: 10 });
      expect(seats()).toBe(0);

      const error = thrownBy(() => ctx.bookingService.book(bob, eventId, { tickets: 1 }));
      expect(error.code).toBe('INSUFFICIENT_SEATS');
      expect(seats()).toBe(0);
    });

    it.each([0, -1, 1.5, '2', null, undefined, Number.NaN, Number.POSITIVE_INFINITY])(
      'rejects %s tickets and leaves seats untouched',
      (tickets) => {
        expect(() => ctx.bookingService.book(alice, eventId, { tickets } as never)).toThrow(ValidationError);
        expect(seats()).toBe(10);
        expect(ctx.bookingService.listForUser(alice)).toEqual([]);
      },
    );

    it('rejects a request without a body', () => {
      expect(() => ctx.bookingService.book(alice, eventId, undefined as never)).toThrow(ValidationError);
    });

    it('rejects more tickets than seats available with a clear error, changing nothing', () => {
      const error = thrownBy(() => ctx.bookingService.book(alice, eventId, { tickets: 11 }));

      expect(error).toMatchObject({ status: 400, code: 'INSUFFICIENT_SEATS' });
      expect(error.message).toContain('10');
      expect(seats()).toBe(10);
      expect(ctx.bookingService.listForUser(alice)).toEqual([]);
    });

    it('rejects booking an event that has already started', () => {
      ctx.clock.set(daysFromNow(8));

      const error = thrownBy(() => ctx.bookingService.book(alice, eventId, { tickets: 1 }));
      expect(error).toBeInstanceOf(ConflictError);
      expect(error.code).toBe('EVENT_STARTED');
      expect(seats()).toBe(10);
    });

    it('treats the exact start time as started', () => {
      ctx.clock.set(daysFromNow(7));
      expect(thrownBy(() => ctx.bookingService.book(alice, eventId, { tickets: 1 })).code).toBe('EVENT_STARTED');
    });

    it('rejects an unknown event', () => {
      expect(() => ctx.bookingService.book(alice, 'missing', { tickets: 1 })).toThrow(NotFoundError);
    });

    it('can book again after an admin adds seats to a sold-out event', () => {
      ctx.bookingService.book(alice, eventId, { tickets: 10 });
      ctx.eventService.addSeats(eventId, { seats: 5 });

      expect(ctx.bookingService.book(bob, eventId, { tickets: 5 }).status).toBe('confirmed');
      expect(seats()).toBe(0);
    });
  });

  describe('listForUser', () => {
    it("returns only the user's own bookings, newest first, with event details", () => {
      const first = ctx.bookingService.book(alice, eventId, { tickets: 1 });
      ctx.clock.set('2030-01-01T11:00:00.000Z');
      const second = ctx.bookingService.book(alice, eventId, { tickets: 2 });
      ctx.bookingService.book(bob, eventId, { tickets: 1 });

      const bookings = ctx.bookingService.listForUser(alice);

      expect(bookings.map((b) => b.id)).toEqual([second.id, first.id]);
      expect(bookings[0]?.event).toMatchObject({ id: eventId, code: 'EVT-001', name: 'Jazz Night', venue: 'Blue Note Hall' });
    });

    it('flags only confirmed bookings for future events as cancellable', () => {
      const keep = ctx.bookingService.book(alice, eventId, { tickets: 1 });
      const cancelled = ctx.bookingService.book(alice, eventId, { tickets: 1 });
      ctx.bookingService.cancel(alice, cancelled.id);

      const byId = (id: string) => ctx.bookingService.listForUser(alice).find((b) => b.id === id);
      expect(byId(keep.id)?.canCancel).toBe(true);
      expect(byId(cancelled.id)?.canCancel).toBe(false);

      ctx.clock.set(daysFromNow(8));
      expect(byId(keep.id)?.canCancel).toBe(false);
    });

    it('returns an empty list for a user with no bookings', () => {
      expect(ctx.bookingService.listForUser(bob)).toEqual([]);
    });
  });

  describe('cancel', () => {
    it('marks the booking cancelled and returns its tickets to the event', () => {
      const booking = ctx.bookingService.book(alice, eventId, { tickets: 4 });
      ctx.clock.set('2030-01-02T09:00:00.000Z');

      const cancelled = ctx.bookingService.cancel(alice, booking.id);

      expect(cancelled).toMatchObject({ id: booking.id, status: 'cancelled', cancelledAt: '2030-01-02T09:00:00.000Z' });
      expect(seats()).toBe(10);
    });

    it('keeps the cancelled booking in history', () => {
      const booking = ctx.bookingService.book(alice, eventId, { tickets: 1 });
      ctx.bookingService.cancel(alice, booking.id);
      expect(ctx.bookingService.listForUser(alice)[0]).toMatchObject({ id: booking.id, status: 'cancelled' });
    });

    it('only lets the user who made the booking cancel it', () => {
      const booking = ctx.bookingService.book(alice, eventId, { tickets: 2 });

      expect(() => ctx.bookingService.cancel(bob, booking.id)).toThrow(ForbiddenError);
      expect(seats()).toBe(8);
      expect(ctx.bookingService.listForUser(alice)[0]?.status).toBe('confirmed');
    });

    it('does not allow a booking to be cancelled twice, and does not return seats twice', () => {
      const booking = ctx.bookingService.book(alice, eventId, { tickets: 2 });
      ctx.bookingService.cancel(alice, booking.id);

      const error = thrownBy(() => ctx.bookingService.cancel(alice, booking.id));
      expect(error).toBeInstanceOf(ConflictError);
      expect(error.code).toBe('ALREADY_CANCELLED');
      expect(seats()).toBe(10);
    });

    it('rejects cancellation once the event has started', () => {
      const booking = ctx.bookingService.book(alice, eventId, { tickets: 2 });
      ctx.clock.set(daysFromNow(7));

      const error = thrownBy(() => ctx.bookingService.cancel(alice, booking.id));
      expect(error.code).toBe('EVENT_STARTED');
      expect(seats()).toBe(8);
    });

    it('rejects an unknown booking', () => {
      expect(() => ctx.bookingService.cancel(alice, 'missing')).toThrow(NotFoundError);
    });

    it('makes the released seats bookable again', () => {
      const booking = ctx.bookingService.book(alice, eventId, { tickets: 10 });
      ctx.bookingService.cancel(alice, booking.id);
      expect(ctx.bookingService.book(bob, eventId, { tickets: 10 }).status).toBe('confirmed');
    });
  });

  describe('deleting an event that has bookings', () => {
    it('is refused while confirmed bookings exist', () => {
      ctx.bookingService.book(alice, eventId, { tickets: 1 });

      const error = thrownBy(() => ctx.eventService.delete(eventId));
      expect(error).toMatchObject({ status: 409, code: 'EVENT_HAS_BOOKINGS' });
      expect(ctx.eventService.getById(eventId)).toBeDefined();
    });

    it('is allowed once every booking has been cancelled', () => {
      const booking = ctx.bookingService.book(alice, eventId, { tickets: 1 });
      ctx.bookingService.cancel(alice, booking.id);

      ctx.eventService.delete(eventId);

      expect(() => ctx.eventService.getById(eventId)).toThrow(NotFoundError);
      expect(ctx.bookingService.listForUser(alice)).toEqual([]);
    });
  });
});
