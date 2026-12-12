import { apiRequest } from './client';
import type { AdminAnalytics, Booking, BookingWithEvent, EventInput, EventItem, SearchFilters, User } from './types';

export const authApi = {
  register: (input: { name: string; email: string; password: string }) =>
    apiRequest<{ user: User }>('/api/auth/register', { method: 'POST', body: input }),
  login: (input: { email: string; password: string }) =>
    apiRequest<{ token: string; user: User }>('/api/auth/login', { method: 'POST', body: input }),
  me: () => apiRequest<{ user: User }>('/api/auth/me'),
};

export const eventsApi = {
  search: (filters: SearchFilters) =>
    apiRequest<EventItem[]>('/api/events/search', { query: { ...filters } }),
  create: (input: EventInput) => apiRequest<EventItem>('/api/events', { method: 'POST', body: input }),
  update: (id: string, input: Partial<Omit<EventInput, 'seatsAvailable'>>) =>
    apiRequest<EventItem>(`/api/events/${id}`, { method: 'PUT', body: input }),
  remove: (id: string) => apiRequest<void>(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) =>
    apiRequest<EventItem>(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
};

export const adminApi = {
  analytics: () => apiRequest<AdminAnalytics>('/api/admin/analytics'),
};

export const bookingsApi = {
  book: (eventId: string, tickets: number) =>
    apiRequest<Booking>(`/api/events/${eventId}/book`, { method: 'POST', body: { tickets } }),
  mine: () => apiRequest<BookingWithEvent[]>('/api/bookings/me'),
  cancel: (bookingId: string) => apiRequest<Booking>(`/api/bookings/${bookingId}/cancel`, { method: 'POST' }),
};
