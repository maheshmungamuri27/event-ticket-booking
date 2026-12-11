import { z } from 'zod';
import { ValidationError } from './errors.js';

/** Parses `input` with `schema`, converting zod failures into a ValidationError. */
export function parseOrThrow<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const details = result.error.issues.map((issue) => ({
    field: issue.path.join('.') || undefined,
    message: issue.message,
  }));
  const summary = details
    .map((d) => (d.field ? `${d.field}: ${d.message}` : d.message))
    .join('; ');
  throw new ValidationError(summary, details);
}
