import type { Db } from '../db/database.js';
import type { EventRecord } from './types.js';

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

  /** Events starting at or after `nowIso`, soonest first. */
  findUpcoming(nowIso: string): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE starts_at >= ? ORDER BY starts_at ASC, code ASC')
      .all(nowIso) as EventRow[];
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

  delete(id: string): void {
    this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
  }
}
