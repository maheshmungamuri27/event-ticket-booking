import Database from 'better-sqlite3';

export type Db = Database.Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('user', 'admin')),
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id              TEXT PRIMARY KEY,
  code            TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL,
  venue           TEXT NOT NULL,
  category        TEXT NOT NULL,
  starts_at       TEXT NOT NULL,
  price_cents     INTEGER NOT NULL CHECK (price_cents >= 0),
  seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
  created_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events (starts_at);

CREATE TABLE IF NOT EXISTS bookings (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL REFERENCES users (id),
  event_id          TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  tickets           INTEGER NOT NULL CHECK (tickets >= 1),
  unit_price_cents  INTEGER NOT NULL,
  total_price_cents INTEGER NOT NULL,
  status            TEXT NOT NULL CHECK (status IN ('confirmed', 'cancelled')),
  booked_at         TEXT NOT NULL,
  cancelled_at      TEXT
);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings (event_id);
`;

/**
 * Opens (creating if necessary) the SQLite database at `path` and applies the schema.
 * Pass ':memory:' only for tests; the application always uses a file.
 */
export function openDatabase(path: string): Db {
  const db = new Database(path);
  db.pragma('foreign_keys = ON');
  if (path !== ':memory:') db.pragma('journal_mode = WAL');
  db.exec(SCHEMA);
  return db;
}
