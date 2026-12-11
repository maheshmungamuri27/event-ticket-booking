import type { Db } from '../db/database.js';
import type { EventRecord } from './types.js';

/** Filters understood by {@link EventRepository.search}. All are optional and combined with AND. */
export interface EventCriteria {
  /** Matches the name, venue or code. */
  text?: string;
  name?: string;
  venue?: string;
  category?: string;
  startsFrom?: string;
  startsTo?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
}

/** Escapes LIKE wildcards so user text is matched literally. */
const contains = (text: string): string => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

interface EventRow {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  starts_at: string;
  price_cents: number;
  seats_available: number;
  created_at: string;
}

const toRecord = (row: EventRow): EventRecord => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  startsAt: row.starts_at,
  priceCents: row.price_cents,
  seatsAvailable: row.seats_available,
  createdAt: row.created_at,
});

/** Columns an update may touch, mapped to their SQL names. */
const UPDATABLE: Record<string, string> = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  startsAt: 'starts_at',
  priceCents: 'price_cents',
};

/** Persistence for events. Knows SQL; knows nothing about HTTP or validation rules. */
export class EventRepository {
  constructor(private readonly db: Db) {}

  insert(event: EventRecord): void {
    this.db
      .prepare(
        `INSERT INTO events (id, code, name, venue, category, starts_at, price_cents, seats_available, created_at)
         VALUES (@id, @code, @name, @venue, @category, @startsAt, @priceCents, @seatsAvailable, @createdAt)`,
      )
      .run(event);
  }

  findById(id: string): EventRecord | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row && toRecord(row);
  }

  findByCode(code: string): EventRecord | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as EventRow | undefined;
    return row && toRecord(row);
  }

  /** Events matching every supplied criterion, soonest first. */
  search(criteria: EventCriteria): EventRecord[] {
    const where: string[] = [];
    const params: Record<string, string | number> = {};

    if (criteria.text !== undefined) {
      where.push(`(name LIKE @text ESCAPE '\\' OR venue LIKE @text ESCAPE '\\' OR code LIKE @text ESCAPE '\\')`);
      params.text = contains(criteria.text);
    }
    if (criteria.name !== undefined) {
      where.push(`name LIKE @name ESCAPE '\\'`);
      params.name = contains(criteria.name);
    }
    if (criteria.venue !== undefined) {
      where.push(`venue LIKE @venue ESCAPE '\\'`);
      params.venue = contains(criteria.venue);
    }
    if (criteria.category !== undefined) {
      where.push('category = @category');
      params.category = criteria.category;
    }
    if (criteria.startsFrom !== undefined) {
      where.push('starts_at >= @startsFrom');
      params.startsFrom = criteria.startsFrom;
    }
    if (criteria.startsTo !== undefined) {
      where.push('starts_at <= @startsTo');
      params.startsTo = criteria.startsTo;
    }
    if (criteria.minPriceCents !== undefined) {
      where.push('price_cents >= @minPriceCents');
      params.minPriceCents = criteria.minPriceCents;
    }
    if (criteria.maxPriceCents !== undefined) {
      where.push('price_cents <= @maxPriceCents');
      params.maxPriceCents = criteria.maxPriceCents;
    }

    const clause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${clause} ORDER BY starts_at ASC, code ASC`)
      .all(params) as EventRow[];
    return rows.map(toRecord);
  }

  update(id: string, changes: Partial<Omit<EventRecord, 'id' | 'createdAt' | 'seatsAvailable'>>): void {
    const entries = Object.entries(changes).filter(([key, value]) => key in UPDATABLE && value !== undefined);
    if (entries.length === 0) return;

    const assignments = entries.map(([key]) => `${UPDATABLE[key]} = @${key}`).join(', ');
    this.db.prepare(`UPDATE events SET ${assignments} WHERE id = @id`).run({
      id,
      ...Object.fromEntries(entries),
    });
  }

  /** Atomically adjusts seats by `delta` (positive or negative) in a single statement. */
  adjustSeats(id: string, delta: number): void {
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(delta, id);
  }

  /**
   * Takes `count` seats if, and only if, that many remain. The guard lives in the statement itself,
   * so seats can never go negative even if two requests race. Returns whether the seats were taken.
   */
  reserveSeats(id: string, count: number): boolean {
    const result = this.db
      .prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?')
      .run(count, id, count);
    return result.changes === 1;
  }

  delete(id: string): void {
    this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
  }
}
