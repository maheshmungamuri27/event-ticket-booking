export type Role = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  hasStarted: boolean;
}

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable?: number;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  cancelledAt: string | null;
}

export interface BookingWithEvent extends Booking {
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
  canCancel: boolean;
}

export interface AdminAnalytics {
  confirmedBookings: number;
  cancelledBookings: number;
  ticketsSold: number;
  grossRevenueCents: number;
  activeEvents: number;
  categoryDemand: Array<{ category: string; tickets: number }>;
}

export interface SearchFilters {
  q?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}
