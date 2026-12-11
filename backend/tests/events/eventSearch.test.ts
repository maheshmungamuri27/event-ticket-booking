import { beforeEach, describe, expect, it } from 'vitest';
import { ValidationError } from '../../src/errors.js';
import { createTestContext, type TestContext } from '../helpers/context.js';
import { daysFromNow, eventInput } from '../helpers/fixtures.js';

describe('EventService.search', () => {
  let ctx: TestContext;
  const codes = (query: Record<string, string>) => ctx.eventService.search(query).map((e) => e.code);

  beforeEach(() => {
    ctx = createTestContext();
    ctx.eventService.create(
      eventInput({ code: 'JAZZ', name: 'Jazz Night', venue: 'Blue Note Hall', category: 'concert', price: 20, startsAt: daysFromNow(2) }),
    );
    ctx.eventService.create(
      eventInput({ code: 'REACT', name: 'React Summit', venue: 'Tech Park', category: 'conference', price: 150, startsAt: daysFromNow(10) }),
    );
    ctx.eventService.create(
      eventInput({ code: 'CUP', name: 'City Cup Final', venue: 'Blue Stadium', category: 'sports', price: 60, startsAt: daysFromNow(20) }),
    );
    ctx.eventService.create(
      eventInput({ code: 'OLD', name: 'Old Jazz Revival', venue: 'Blue Note Hall', category: 'concert', price: 15, startsAt: daysFromNow(-3) }),
    );
  });

  it('returns all upcoming events, soonest first, when no filter is given', () => {
    expect(codes({})).toEqual(['JAZZ', 'REACT', 'CUP']);
  });

  it('treats blank filters as absent', () => {
    expect(codes({ name: '', venue: ' ', category: '', minPrice: '' })).toEqual(['JAZZ', 'REACT', 'CUP']);
  });

  it('filters by name, case-insensitively and by substring', () => {
    expect(codes({ name: 'jazz' })).toEqual(['JAZZ']);
    expect(codes({ name: 'SUMM' })).toEqual(['REACT']);
  });

  it('filters by venue substring', () => {
    expect(codes({ venue: 'blue' })).toEqual(['JAZZ', 'CUP']);
  });

  it('filters by category, case-insensitively', () => {
    expect(codes({ category: 'Sports' })).toEqual(['CUP']);
  });

  it('q matches the name, venue or code', () => {
    expect(codes({ q: 'tech' })).toEqual(['REACT']);
    expect(codes({ q: 'cup' })).toEqual(['CUP']);
    expect(codes({ q: 'blue' })).toEqual(['JAZZ', 'CUP']);
  });

  it('filters by an inclusive price range', () => {
    expect(codes({ minPrice: '20', maxPrice: '60' })).toEqual(['JAZZ', 'CUP']);
    expect(codes({ minPrice: '100' })).toEqual(['REACT']);
    expect(codes({ maxPrice: '19.99' })).toEqual([]);
  });

  it('filters by a date range, treating a date-only "to" as the end of that day', () => {
    const day = (days: number) => daysFromNow(days).slice(0, 10);
    expect(codes({ from: day(5), to: day(10) })).toEqual(['REACT']);
    expect(codes({ from: day(2), to: day(2) })).toEqual(['JAZZ']);
    expect(codes({ from: daysFromNow(11) })).toEqual(['CUP']);
  });

  it('hides events that already started unless includePast is set', () => {
    expect(codes({ name: 'jazz' })).toEqual(['JAZZ']);
    expect(codes({ name: 'jazz', includePast: 'true' })).toEqual(['OLD', 'JAZZ']);
  });

  it('combines filters with AND', () => {
    expect(codes({ venue: 'blue', category: 'sports' })).toEqual(['CUP']);
    expect(codes({ venue: 'blue', category: 'conference' })).toEqual([]);
  });

  it('does not treat % or _ in the search text as wildcards', () => {
    expect(codes({ name: '%' })).toEqual([]);
    expect(codes({ name: 'J_zz' })).toEqual([]);
  });

  it.each([
    ['non-numeric price', { minPrice: 'cheap' }],
    ['negative price', { maxPrice: '-1' }],
    ['min above max', { minPrice: '50', maxPrice: '10' }],
    ['invalid date', { from: 'tomorrow' }],
    ['from after to', { from: '2031-01-02', to: '2031-01-01' }],
    ['bad includePast', { includePast: 'maybe' }],
  ])('rejects %s', (_label, query) => {
    expect(() => ctx.eventService.search(query)).toThrow(ValidationError);
  });
});
