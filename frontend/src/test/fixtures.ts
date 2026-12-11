import type { EventItem } from '../api/types';

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'e1',
  code: 'EVT-001',
  name: 'Jazz Night',
  venue: 'Blue Note Lounge',
  category: 'concert',
  startsAt: '2030-03-04T13:30:00.000Z',
  price: 1500,
  seatsAvailable: 20,
  hasStarted: false,
  ...overrides,
});
