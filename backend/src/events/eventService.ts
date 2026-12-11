import { randomUUID } from 'node:crypto';
import type { Clock } from '../clock.js';
import { ConflictError, NotFoundError } from '../errors.js';
import { parseOrThrow } from '../validation.js';
import type { EventRepository } from './eventRepository.js';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
  type AddSeatsInput,
  type CreateEventInput,
  type SearchEventsInput,
  type UpdateEventInput,
} from './eventSchemas.js';
import { fromCents } from './money.js';
import type { EventRecord, EventView } from './types.js';

/** What the event catalogue needs to know about bookings (implemented by the booking module). */
export interface BookingActivity {
  hasConfirmedBookings(eventId: string): boolean;
}

/** The later of two ISO timestamps, ignoring `undefined`. */
const maxDefined = (a: string | undefined, b: string): string => (a !== undefined && a > b ? a : b);

/** Event catalogue management: creation, lookup, update, deletion and seat top-ups. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
    private readonly bookingActivity: BookingActivity,
  ) {}

  create(input: CreateEventInput): EventView {
    const data = parseOrThrow(createEventSchema, input);
    this.assertCodeAvailable(data.code);

    const record: EventRecord = {
      id: randomUUID(),
      code: data.code,
      name: data.name,
      venue: data.venue,
      category: data.category,
      startsAt: data.startsAt,
      priceCents: data.price,
      seatsAvailable: data.seatsAvailable,
      createdAt: this.clock.now().toISOString(),
    };
    this.events.insert(record);
    return this.toView(record);
  }

  getById(id: string): EventView {
    return this.toView(this.requireRecord(id));
  }

  /** All events that have not started yet, soonest first. */
  listUpcoming(): EventView[] {
    return this.search({});
  }

  /**
   * Filters events by name, venue, category, date range and price range.
   * Events that already started are excluded unless `includePast=true`.
   */
  search(query: SearchEventsInput): EventView[] {
    const filters = parseOrThrow(searchEventsSchema, query);
    const now = this.clock.now().toISOString();

    const earliest = filters.includePast ? filters.from : maxDefined(filters.from, now);
    const records = this.events.search({
      text: filters.q,
      name: filters.name,
      venue: filters.venue,
      category: filters.category,
      startsFrom: earliest,
      startsTo: filters.to,
      minPriceCents: filters.minPrice,
      maxPriceCents: filters.maxPrice,
    });
    return records.map((record) => this.toView(record));
  }

  update(id: string, input: UpdateEventInput): EventView {
    const existing = this.requireRecord(id);
    const { price, ...rest } = parseOrThrow(updateEventSchema, input);

    if (rest.code !== undefined && rest.code !== existing.code) {
      this.assertCodeAvailable(rest.code);
    }

    this.events.update(id, { ...rest, ...(price !== undefined && { priceCents: price }) });
    return this.getById(id);
  }

  delete(id: string): void {
    this.requireRecord(id);
    if (this.bookingActivity.hasConfirmedBookings(id)) {
      throw new ConflictError(
        'This event has confirmed bookings. Cancel them before deleting the event',
        'EVENT_HAS_BOOKINGS',
      );
    }
    this.events.delete(id);
  }

  addSeats(id: string, input: AddSeatsInput): EventView {
    this.requireRecord(id);
    const { seats } = parseOrThrow(addSeatsSchema, input);
    this.events.adjustSeats(id, seats);
    return this.getById(id);
  }

  private requireRecord(id: string): EventRecord {
    const record = this.events.findById(id);
    if (!record) throw new NotFoundError(`Event ${id} was not found`);
    return record;
  }

  private assertCodeAvailable(code: string): void {
    if (this.events.findByCode(code)) {
      throw new ConflictError(`An event with code ${code} already exists`, 'EVENT_CODE_TAKEN');
    }
  }

  toView(record: EventRecord): EventView {
    return {
      id: record.id,
      code: record.code,
      name: record.name,
      venue: record.venue,
      category: record.category,
      startsAt: record.startsAt,
      price: fromCents(record.priceCents),
      seatsAvailable: record.seatsAvailable,
      hasStarted: record.startsAt <= this.clock.now().toISOString(),
    };
  }
}
