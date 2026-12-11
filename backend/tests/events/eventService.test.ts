import { beforeEach, describe, expect, it } from 'vitest';
import { ConflictError, NotFoundError, ValidationError } from '../../src/errors.js';
import { createTestContext, type TestContext } from '../helpers/context.js';
import { daysFromNow, eventInput } from '../helpers/fixtures.js';

describe('EventService', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  describe('create', () => {
    it('stores an event and returns it with a generated id', () => {
      const event = ctx.eventService.create(eventInput());

      expect(event).toMatchObject({
        code: 'EVT-001',
        name: 'Jazz Night',
        venue: 'Blue Note Hall',
        category: 'concert',
        price: 25.5,
        seatsAvailable: 100,
        hasStarted: false,
      });
      expect(event.id).toEqual(expect.any(String));
      expect(ctx.eventService.getById(event.id)).toEqual(event);
    });

    it('normalises the code to upper case and the category to lower case', () => {
      const event = ctx.eventService.create(eventInput({ code: ' evt-9 ', category: ' Concert ' }));
      expect(event.code).toBe('EVT-9');
      expect(event.category).toBe('concert');
    });

    it('stores the start time as a UTC ISO timestamp', () => {
      const event = ctx.eventService.create(eventInput({ startsAt: '2030-02-01T18:30:00+05:30' }));
      expect(event.startsAt).toBe('2030-02-01T13:00:00.000Z');
    });

    it('rejects a duplicate event code, ignoring case', () => {
      ctx.eventService.create(eventInput());
      expect(() => ctx.eventService.create(eventInput({ code: 'evt-001', name: 'Other' }))).toThrow(
        ConflictError,
      );
    });

    it('gives the duplicate-code error a clear message and code', () => {
      ctx.eventService.create(eventInput());
      try {
        ctx.eventService.create(eventInput());
        expect.unreachable();
      } catch (error) {
        expect(error).toMatchObject({ status: 409, code: 'EVENT_CODE_TAKEN' });
        expect((error as Error).message).toContain('EVT-001');
      }
    });

    it.each([
      ['missing name', { name: '' }],
      ['missing venue', { venue: '  ' }],
      ['missing code', { code: '' }],
      ['code with spaces', { code: 'BAD CODE' }],
      ['unparseable date', { startsAt: 'next friday' }],
      ['date without timezone', { startsAt: '2030-02-01T18:30:00' }],
      ['negative price', { price: -1 }],
      ['price with fractions of a cent', { price: 10.999 }],
      ['non-numeric price', { price: 'free' }],
      ['negative seats', { seatsAvailable: -5 }],
      ['fractional seats', { seatsAvailable: 10.5 }],
    ])('rejects %s', (_label, override) => {
      expect(() => ctx.eventService.create(eventInput(override))).toThrow(ValidationError);
    });

    it('allows a free event with zero seats left', () => {
      const event = ctx.eventService.create(eventInput({ price: 0, seatsAvailable: 0 }));
      expect(event).toMatchObject({ price: 0, seatsAvailable: 0 });
    });
  });

  describe('getById', () => {
    it('throws NotFoundError for an unknown id', () => {
      expect(() => ctx.eventService.getById('missing')).toThrow(NotFoundError);
    });

    it('reports hasStarted once the clock passes the start time', () => {
      const event = ctx.eventService.create(eventInput());
      ctx.clock.set(daysFromNow(8));
      expect(ctx.eventService.getById(event.id).hasStarted).toBe(true);
    });
  });

  describe('listUpcoming', () => {
    it('returns only events that have not started, soonest first', () => {
      ctx.eventService.create(eventInput({ code: 'LATE', startsAt: daysFromNow(30) }));
      ctx.eventService.create(eventInput({ code: 'PAST', startsAt: daysFromNow(-1) }));
      ctx.eventService.create(eventInput({ code: 'SOON', startsAt: daysFromNow(2) }));

      expect(ctx.eventService.listUpcoming().map((e) => e.code)).toEqual(['SOON', 'LATE']);
    });

    it('returns an empty list when there are no events', () => {
      expect(ctx.eventService.listUpcoming()).toEqual([]);
    });
  });

  describe('update', () => {
    it('changes only the supplied fields', () => {
      const event = ctx.eventService.create(eventInput());
      const updated = ctx.eventService.update(event.id, { name: 'Jazz Night II', price: 30 });

      expect(updated).toMatchObject({ name: 'Jazz Night II', price: 30, venue: 'Blue Note Hall' });
      expect(ctx.eventService.getById(event.id)).toEqual(updated);
    });

    it('allows an event to keep its own code', () => {
      const event = ctx.eventService.create(eventInput());
      expect(() => ctx.eventService.update(event.id, { code: 'evt-001', name: 'Renamed' })).not.toThrow();
    });

    it('rejects a code that belongs to another event', () => {
      ctx.eventService.create(eventInput({ code: 'EVT-A' }));
      const second = ctx.eventService.create(eventInput({ code: 'EVT-B' }));
      expect(() => ctx.eventService.update(second.id, { code: 'evt-a' })).toThrow(ConflictError);
    });

    it('does not let seats be changed through a details update', () => {
      const event = ctx.eventService.create(eventInput());
      const updated = ctx.eventService.update(event.id, { name: 'X', seatsAvailable: 5000 } as never);
      expect(updated.seatsAvailable).toBe(100);
    });

    it('rejects invalid values and an empty update', () => {
      const event = ctx.eventService.create(eventInput());
      expect(() => ctx.eventService.update(event.id, { price: -3 })).toThrow(ValidationError);
      expect(() => ctx.eventService.update(event.id, {})).toThrow(ValidationError);
    });

    it('throws NotFoundError for an unknown id', () => {
      expect(() => ctx.eventService.update('missing', { name: 'X' })).toThrow(NotFoundError);
    });
  });

  describe('delete', () => {
    it('removes the event', () => {
      const event = ctx.eventService.create(eventInput());
      ctx.eventService.delete(event.id);
      expect(() => ctx.eventService.getById(event.id)).toThrow(NotFoundError);
    });

    it('throws NotFoundError for an unknown id', () => {
      expect(() => ctx.eventService.delete('missing')).toThrow(NotFoundError);
    });
  });

  describe('addSeats', () => {
    it('increases the seats available by the given amount', () => {
      const event = ctx.eventService.create(eventInput({ seatsAvailable: 10 }));
      const updated = ctx.eventService.addSeats(event.id, { seats: 50 });
      expect(updated.seatsAvailable).toBe(60);
    });

    it.each([0, -5, 2.5, '10', null])('rejects %s seats', (seats) => {
      const event = ctx.eventService.create(eventInput());
      expect(() => ctx.eventService.addSeats(event.id, { seats } as never)).toThrow(ValidationError);
      expect(ctx.eventService.getById(event.id).seatsAvailable).toBe(100);
    });

    it('throws NotFoundError for an unknown id', () => {
      expect(() => ctx.eventService.addSeats('missing', { seats: 5 })).toThrow(NotFoundError);
    });
  });
});
