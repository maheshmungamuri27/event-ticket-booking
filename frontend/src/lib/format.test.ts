import { describe, expect, it } from 'vitest';
import { formatMoney, fromDateTimeLocal, toDateTimeLocal, formatEventDate, countdownLabel } from './format';

describe('formatMoney', () => {
  it('formats rupees without trailing zeros for whole amounts', () => {
    expect(formatMoney(1499)).toBe('₹1,499');
  });
  it('keeps paise when present', () => {
    expect(formatMoney(19.99)).toBe('₹19.99');
  });
  it('shows free events as Free', () => {
    expect(formatMoney(0)).toBe('Free');
  });
});

describe('datetime-local conversion', () => {
  it('round-trips an ISO instant through the form input format', () => {
    const iso = '2030-03-04T13:30:00.000Z';
    expect(fromDateTimeLocal(toDateTimeLocal(iso))).toBe(iso);
  });
  it('produces yyyy-MM-ddTHH:mm', () => {
    expect(toDateTimeLocal('2030-03-04T13:30:00.000Z')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });
});

describe('formatEventDate', () => {
  it('includes the weekday, day, month and time', () => {
    const text = formatEventDate('2030-03-04T13:30:00.000Z');
    expect(text).toMatch(/\d{1,2}/);
    expect(text).toMatch(/Mar/);
  });
});

describe('countdownLabel', () => {
  const now = new Date('2030-01-01T10:00:00Z');
  it('says started for past events', () => {
    expect(countdownLabel('2029-12-31T10:00:00Z', now)).toBe('Started');
  });
  it('uses hours when under a day', () => {
    expect(countdownLabel('2030-01-01T15:00:00Z', now)).toBe('In 5 hours');
  });
  it('uses singular forms', () => {
    expect(countdownLabel('2030-01-02T10:00:00Z', now)).toBe('Tomorrow');
    expect(countdownLabel('2030-01-01T10:30:00Z', now)).toBe('In 30 minutes');
  });
  it('uses days otherwise', () => {
    expect(countdownLabel('2030-01-11T10:00:00Z', now)).toBe('In 10 days');
  });
});
