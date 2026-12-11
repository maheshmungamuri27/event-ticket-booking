/** An event as stored. Money is in integer cents, times are UTC ISO-8601 strings. */
export interface EventRecord {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
  createdAt: string;
}

/** The event as exposed through the API. */
export interface EventView {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  /** True once the event's start time has passed according to the server clock. */
  hasStarted: boolean;
}
