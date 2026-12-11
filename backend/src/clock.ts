/** Abstraction over "now" so time-based business rules can be tested deterministically. */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};
