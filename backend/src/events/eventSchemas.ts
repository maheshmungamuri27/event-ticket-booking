import { z } from 'zod';
import { hasAtMostTwoDecimals, toCents } from './money.js';

const MAX_PRICE = 1_000_000;

const code = z
  .string()
  .trim()
  .toUpperCase()
  .pipe(z.string().regex(/^[A-Z0-9_-]{2,30}$/, 'must be 2-30 letters, digits, hyphens or underscores'));

const requiredText = (max: number) => z.string().trim().min(1, 'is required').max(max);

const startsAt = z.iso
  .datetime({ offset: true, message: 'must be an ISO-8601 date-time with a timezone' })
  .transform((value) => new Date(value).toISOString());

const price = z
  .number('must be a number')
  .min(0, 'must not be negative')
  .max(MAX_PRICE, `must not exceed ${MAX_PRICE}`)
  .refine(hasAtMostTwoDecimals, 'must have at most two decimal places')
  .transform(toCents);

export const createEventSchema = z.object({
  code,
  name: requiredText(150),
  venue: requiredText(150),
  category: z.string().trim().toLowerCase().min(1, 'is required').max(30),
  startsAt,
  price,
  seatsAvailable: z.number('must be a number').int('must be a whole number').min(0, 'must not be negative'),
});

/** Seats are deliberately excluded: they change only via bookings, cancellations and add-seats. */
export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'at least one field to update is required');

export const addSeatsSchema = z.object({
  seats: z
    .number('must be a number')
    .int('must be a whole number')
    .min(1, 'must be at least 1')
    .max(1_000_000),
});

export type CreateEventInput = z.input<typeof createEventSchema>;
export type UpdateEventInput = z.input<typeof updateEventSchema>;
export type AddSeatsInput = z.input<typeof addSeatsSchema>;
