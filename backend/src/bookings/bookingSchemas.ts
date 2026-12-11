import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number('must be a number')
    .int('must be a whole number')
    .min(1, 'must be at least 1')
    .max(1000, 'must not exceed 1000'),
});

export type BookTicketsInput = z.input<typeof bookTicketsSchema>;
