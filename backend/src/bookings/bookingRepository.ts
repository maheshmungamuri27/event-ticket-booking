import type { Db } from '../db/database.js';
import type { BookingRecord, BookingStatus } from './types.js';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  unit_price_cents: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
}

/** A booking row joined with the columns of its event that the "My Bookings" list shows. */
interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_starts_at: string;
}

export interface BookingWithEventRecord extends BookingRecord {
  event: { id: string; code: string; name: string; venue: string; category: string; startsAt: string };
}

export interface AdminAnalytics {
  confirmedBookings: number;
  cancelledBookings: number;
  ticketsSold: number;
  grossRevenueCents: number;
  activeEvents: number;
  categoryDemand: Array<{ category: string; tickets: number }>;
}

const toRecord = (row: BookingRow): BookingRecord => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  unitPriceCents: row.unit_price_cents,
  totalPriceCents: row.total_price_cents,
  status: row.status,
  bookedAt: row.booked_at,
  cancelledAt: row.cancelled_at,
});

/** Persistence for bookings. Knows SQL; knows nothing about the booking rules. */
export class BookingRepository {
  constructor(private readonly db: Db) {}

  insert(booking: BookingRecord): void {
    this.db
      .prepare(
        `INSERT INTO bookings (id, user_id, event_id, tickets, unit_price_cents, total_price_cents, status, booked_at, cancelled_at)
         VALUES (@id, @userId, @eventId, @tickets, @unitPriceCents, @totalPriceCents, @status, @bookedAt, @cancelledAt)`,
      )
      .run(booking);
  }

  findById(id: string): BookingRecord | undefined {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingRow | undefined;
    return row && toRecord(row);
  }

  /** The user's bookings, most recent first, each with its event. */
  findByUserWithEvent(userId: string): BookingWithEventRecord[] {
    const rows = this.db
      .prepare(
        `SELECT b.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue,
                e.category AS event_category, e.starts_at AS event_starts_at
           FROM bookings b
           JOIN events e ON e.id = b.event_id
          WHERE b.user_id = ?
          ORDER BY b.booked_at DESC, b.rowid DESC`,
      )
      .all(userId) as BookingWithEventRow[];

    return rows.map((row) => ({
      ...toRecord(row),
      event: {
        id: row.event_id,
        code: row.event_code,
        name: row.event_name,
        venue: row.event_venue,
        category: row.event_category,
        startsAt: row.event_starts_at,
      },
    }));
  }

  markCancelled(id: string, cancelledAt: string): void {
    this.db
      .prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?")
      .run(cancelledAt, id);
  }

  hasConfirmedBookings(eventId: string): boolean {
    const row = this.db
      .prepare("SELECT 1 FROM bookings WHERE event_id = ? AND status = 'confirmed' LIMIT 1")
      .get(eventId);
    return row !== undefined;
  }

  analytics(now: string): AdminAnalytics {
    const totals = this.db.prepare(`
      SELECT
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmedBookings,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelledBookings,
        SUM(CASE WHEN status = 'confirmed' THEN tickets ELSE 0 END) AS ticketsSold,
        SUM(CASE WHEN status = 'confirmed' THEN total_price_cents ELSE 0 END) AS grossRevenueCents
      FROM bookings
    `).get() as { confirmedBookings: number | null; cancelledBookings: number | null; ticketsSold: number | null; grossRevenueCents: number | null };

    const active = this.db.prepare("SELECT COUNT(*) AS count FROM events WHERE starts_at > ?").get(now) as { count: number };
    const categoryDemand = this.db.prepare(`
      SELECT e.category, SUM(b.tickets) AS tickets
      FROM bookings b
      JOIN events e ON e.id = b.event_id
      WHERE b.status = 'confirmed'
      GROUP BY e.category
      ORDER BY tickets DESC, e.category ASC
      LIMIT 6
    `).all() as Array<{ category: string; tickets: number }>;

    return {
      confirmedBookings: totals.confirmedBookings ?? 0,
      cancelledBookings: totals.cancelledBookings ?? 0,
      ticketsSold: totals.ticketsSold ?? 0,
      grossRevenueCents: totals.grossRevenueCents ?? 0,
      activeEvents: active.count,
      categoryDemand,
    };
  }
}
