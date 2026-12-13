import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { bookingsApi, eventsApi } from '../api/endpoints';
import type { EventItem, SearchFilters as Filters } from '../api/types';
import { AddSeatsDialog } from '../components/AddSeatsDialog';
import { BookDialog } from '../components/BookDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventFormDialog } from '../components/EventFormDialog';
import { SearchFilters } from '../components/SearchFilters';
import { TicketCard } from '../components/TicketCard';
import { useToast } from '../components/Toasts';
import { Button, ErrorNotice, Spinner } from '../components/ui';
import { useAuth } from '../auth/AuthContext';

type Dialog =
  | { kind: 'book'; event: EventItem }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'create' }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null;

/** Lets the filters settle for a moment before querying, so typing does not fire a request per key. */
function useDebounced<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export function EventsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const toast = useToast();

  const [filters, setFilters] = useState<Filters>({});
  const query = useDebounced(filters, 300);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const closeDialog = useCallback(() => setDialog(null), []);

  useEffect(() => {
    let stale = false;
    setError(null);
    eventsApi
      .search(query)
      .then((result) => !stale && setEvents(result))
      .catch((e: unknown) => {
        if (stale) return;
        setEvents([]);
        setError(e instanceof ApiError ? e.message : 'Could not load events.');
      });
    return () => {
      stale = true;
    };
  }, [query, reloadKey]);

  const book = async (event: EventItem, tickets: number) => {
    await bookingsApi.book(event.id, tickets);
    toast(`Booked ${tickets} ticket${tickets === 1 ? '' : 's'} for ${event.name}`);
    setDialog(null);
    reload();
  };

  const saved = (message: string) => () => {
    toast(message);
    setDialog(null);
    reload();
  };

  const filtering = Object.values(query).some((v) => v && v.trim() !== '');

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-lg bg-ink px-5 py-6 text-white sm:px-7 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-stub">What’s happening</p>
            <h1 className="text-4xl font-extrabold sm:text-5xl">Find your next night out</h1>
            <p className="mt-2 max-w-prose text-white/70">Music, festivals, conferences, sports, comedy, workshops and community plans. Pick your scene.</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-3xl font-extrabold text-stub">{events?.length ?? '—'}</p>
            <p className="text-sm text-white/60">upcoming events</p>
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        {isAdmin && <Button onClick={() => setDialog({ kind: 'create' })}>New event</Button>}
      </div>

      <SearchFilters filters={filters} onChange={setFilters} />

      {error && <ErrorNotice>{error}</ErrorNotice>}

      {events === null ? (
        <div className="py-16 text-center">
          <Spinner label="Loading events" />
        </div>
      ) : events.length === 0 && !error ? (
        <div className="rounded-3xl border-2 border-dashed border-line py-16 text-center">
          <p className="font-display text-2xl font-bold">
            {filtering ? 'That scene is quiet for now' : 'No upcoming events at the moment'}
          </p>
          <p className="mt-1 text-ink-soft">
            {filtering ? 'Try another search or clear the filters.' : isAdmin ? 'Create the first event to get started.' : 'Please check back soon.'}
          </p>
          {filtering && (
            <Button variant="secondary" className="mt-5" onClick={() => setFilters({})}>
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2" aria-label="Events">
          {events.map((event) => (
            <li key={event.id}>
              <TicketCard
                event={event}
                isAdmin={isAdmin}
                onBook={(e) => setDialog({ kind: 'book', event: e })}
                onEdit={(e) => setDialog({ kind: 'edit', event: e })}
                onAddSeats={(e) => setDialog({ kind: 'seats', event: e })}
                onDelete={(e) => setDialog({ kind: 'delete', event: e })}
              />
            </li>
          ))}
        </ul>
      )}

      {dialog?.kind === 'book' && <BookDialog event={dialog.event} onClose={closeDialog} onConfirm={(n) => book(dialog.event, n)} />}
      {dialog?.kind === 'create' && <EventFormDialog onClose={closeDialog} onSaved={saved('Event created')} />}
      {dialog?.kind === 'edit' && <EventFormDialog event={dialog.event} onClose={closeDialog} onSaved={saved('Event updated')} />}
      {dialog?.kind === 'seats' && <AddSeatsDialog event={dialog.event} onClose={closeDialog} onSaved={saved('Seats added')} />}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete event"
          confirmLabel="Delete event"
          onClose={closeDialog}
          onConfirm={async () => {
            await eventsApi.remove(dialog.event.id);
            saved('Event deleted')();
          }}
        >
          <p>
            Delete <strong className="text-ink">{dialog.event.name}</strong>? This cannot be undone. Events with confirmed bookings cannot be deleted.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
