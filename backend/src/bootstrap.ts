import type { Container } from './container.js';
import { ConflictError } from './errors.js';

/** Creates the administrator account if it does not exist yet. Safe to call on every start. */
export async function ensureAdmin(
  { authService }: Pick<Container, 'authService'>,
  credentials: { name?: string; email: string; password: string },
): Promise<void> {
  try {
    await authService.createUser({ name: credentials.name ?? 'Administrator', ...credentials }, 'admin');
  } catch (error) {
    if (!(error instanceof ConflictError)) throw error;
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;

interface DemoEvent {
  code: string;
  name: string;
  venue: string;
  category: string;
  inDays: number;
  hour: number;
  price: number;
  seats: number;
}

const DEMO_EVENTS: DemoEvent[] = [
  { code: 'DEMO-JAZZ', name: 'Midnight Jazz Sessions', venue: 'Blue Note Lounge, Mumbai', category: 'concert', inDays: 6, hour: 19, price: 1499, seats: 120 },
  { code: 'DEMO-INDIE', name: 'Indie Sunrise Festival', venue: 'Riverfront Arena, Ahmedabad', category: 'concert', inDays: 21, hour: 16, price: 2499, seats: 400 },
  { code: 'DEMO-REACT', name: 'React India Summit', venue: 'HITEX Convention Centre, Hyderabad', category: 'conference', inDays: 14, hour: 9, price: 3999, seats: 250 },
  { code: 'DEMO-AI', name: 'Applied AI Engineering Day', venue: 'Tech Park Auditorium, Bengaluru', category: 'conference', inDays: 35, hour: 10, price: 2999, seats: 180 },
  { code: 'DEMO-CRICKET', name: 'City Premier Cricket Final', venue: 'Narendra Modi Stadium, Ahmedabad', category: 'sports', inDays: 10, hour: 18, price: 999, seats: 800 },
  { code: 'DEMO-MARATHON', name: 'Sunrise 10K Run', venue: 'Marine Drive, Mumbai', category: 'sports', inDays: 28, hour: 6, price: 499, seats: 600 },
  { code: 'DEMO-PLAY', name: 'The Last Ticket - A Stage Play', venue: 'Prithvi Theatre, Mumbai', category: 'theatre', inDays: 8, hour: 20, price: 799, seats: 90 },
  { code: 'DEMO-IMPROV', name: 'Improv Comedy Night', venue: 'Rangashankara, Bengaluru', category: 'comedy', inDays: 3, hour: 19, price: 599, seats: 6 },
  { code: 'DEMO-FEST', name: 'Pulse Street Arts Festival', venue: 'Phoenix MarketCity, Bengaluru', category: 'festival', inDays: 18, hour: 15, price: 1299, seats: 500 },
  { code: 'DEMO-WORKSHOP', name: 'Build Your First 3D Web Experience', venue: 'Kerala Startup Mission, Kochi', category: 'workshop', inDays: 12, hour: 11, price: 899, seats: 80 },
  { code: 'DEMO-COMMUNITY', name: 'Creators & Coffee Meetup', venue: 'The Hive, Pune', category: 'community', inDays: 5, hour: 17, price: 299, seats: 150 },
  { code: 'DEMO-DESIGN', name: 'Gen Z Product Design Sprint', venue: 'CULT House, Mumbai', category: 'workshop', inDays: 24, hour: 10, price: 1799, seats: 60 },
];

/** Adds a handful of upcoming events (relative to the clock) so a fresh install has something to show. */
export function seedDemoEvents({ eventService, clock, db }: Pick<Container, 'eventService' | 'clock' | 'db'>): void {
  const now = clock.now();

  for (const demo of DEMO_EVENTS) {
    const start = new Date(now.getTime() + demo.inDays * DAY_MS);
    start.setUTCHours(demo.hour, 0, 0, 0);
    try {
      eventService.create({
        code: demo.code,
        name: demo.name,
        venue: demo.venue,
        category: demo.category,
        startsAt: start.toISOString(),
        price: demo.price,
        seatsAvailable: demo.seats,
      });
    } catch (error) {
      if (!(error instanceof ConflictError)) throw error;

      const existing = db.prepare('SELECT id FROM events WHERE code = ?').get(demo.code) as { id: string } | undefined;
      if (existing) {
        eventService.update(existing.id, {
          name: demo.name,
          venue: demo.venue,
          category: demo.category,
          startsAt: start.toISOString(),
          price: demo.price,
        });
      }
    }
  }
}

/** Seeds demo events on startup only when the catalogue is empty. */
export function seedDemoEventsIfEmpty(context: Pick<Container, 'eventService' | 'clock' | 'db'>): boolean {
  if (context.db.prepare('SELECT 1 FROM events LIMIT 1').get()) return false;

  seedDemoEvents(context);
  return true;
}
