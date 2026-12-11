import type { Clock } from '../../src/clock.js';

/** A controllable clock so time-dependent rules (past events, cancellation) are deterministic. */
export class FakeClock implements Clock {
  constructor(private current: Date) {}

  now(): Date {
    return new Date(this.current);
  }

  set(date: Date | string): void {
    this.current = new Date(date);
  }
}
