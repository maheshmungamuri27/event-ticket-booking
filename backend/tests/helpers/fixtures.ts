import { NOW } from './context.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** ISO timestamp `days` away from the fixed test "now" (negative for the past). */
export const daysFromNow = (days: number): string =>
  new Date(new Date(NOW).getTime() + days * DAY_MS).toISOString();

/** A valid event payload that starts a week after the fixed test "now". */
export function eventInput(overrides: Record<string, unknown> = {}) {
  return {
    code: 'EVT-001',
    name: 'Jazz Night',
    venue: 'Blue Note Hall',
    category: 'concert',
    startsAt: daysFromNow(7),
    price: 25.5,
    seatsAvailable: 100,
    ...overrides,
  };
}
