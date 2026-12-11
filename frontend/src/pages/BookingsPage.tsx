import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import type { BookingWithEvent } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/Toasts';
import { ErrorNotice, Spinner } from '../components/ui';
import { categoryColor, titleCase } from '../lib/category';
import { formatDateTime, formatMoney } from '../lib/format';

function StatusBadge({ booking }: { booking: BookingWithEvent }) {
  const style =
    booking.status === 'cancelled' ? 'bg-ink/10 text-ink-soft' : 'bg-mint/15 text-teal-800';
  return <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${style}`}>{booking.status === 'cancelled' ? 'Cancelled' : 'Confirmed'}</span>;
}

export function BookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState<BookingWithEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<BookingWithEvent | null>(null);

  const load = useCallback(() => {
    bookingsApi
      .mine()
      .then(setBookings)
      .catch((e: unknown) => {
        setBookings([]);
        setError(e instanceof ApiError ? e.message : 'Could not load your bookings.');
      });
  }, []);

  useEffect(load, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-extrabold sm:text-5xl">My bookings</h1>
        <p className="mt-2 text-ink-soft">You can cancel a booking any time before the event starts.</p>
      </div>

      {error && <ErrorNotice>{error}</ErrorNotice>}

      {bookings === null ? (
        <div className="py-16 text-center">
          <Spinner label="Loading bookings" />
        </div>
      ) : bookings.length === 0 && !error ? (
        <div className="rounded-3xl border-2 border-dashed border-line py-16 text-center">
          <p className="font-display text-2xl font-bold">No bookings yet</p>
          <p className="mt-1 text-ink-soft">
            Find something to go to on the{' '}
            <Link to="/" className="font-semibold text-ultra underline">
              events page
            </Link>
            .
          </p>
        </div>
      ) : (
        <ul className="space-y-4" aria-label="Bookings">
          {bookings.map((b) => (
            <li key={b.id} className={`flex flex-col gap-4 rounded-2xl bg-white p-5 ring-1 ring-line sm:flex-row sm:items-center sm:justify-between ${b.status === 'cancelled' ? 'opacity-70' : ''}`}>
              <div className="min-w-0">
                <div className="mb-1 flex flex-wrap items-center gap-3">
                  <StatusBadge booking={b} />
                  <span className="text-sm font-semibold" style={{ color: categoryColor(b.event.category) }}>
                    {titleCase(b.event.category)}
                  </span>
                </div>
                <h2 className="text-xl font-bold break-words">{b.event.name}</h2>
                <p className="text-ink-soft">
                  {b.event.venue} · {formatDateTime(b.event.startsAt)}
                </p>
                <p className="mt-1 text-sm text-ink-soft">
                  Booked {formatDateTime(b.bookedAt)} · {b.tickets} ticket{b.tickets === 1 ? '' : 's'} at {formatMoney(b.unitPrice)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end sm:justify-center">
                <p className="font-display text-2xl font-extrabold">{formatMoney(b.totalPrice)}</p>
                {b.canCancel ? (
                  <button onClick={() => setCancelling(b)} className="rounded-xl px-4 py-2 text-sm font-semibold text-signal ring-1 ring-signal/40 hover:bg-signal/10">
                    Cancel booking
                  </button>
                ) : b.status === 'confirmed' ? (
                  <span className="text-sm text-ink-soft">Event started</span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {cancelling && (
        <ConfirmDialog
          title="Cancel booking"
          confirmLabel="Cancel booking"
          keepLabel="Keep booking"
          onClose={() => setCancelling(null)}
          onConfirm={async () => {
            await bookingsApi.cancel(cancelling.id);
            toast('Booking cancelled');
            setCancelling(null);
            load();
          }}
        >
          <p>
            Cancel your {cancelling.tickets} ticket{cancelling.tickets === 1 ? '' : 's'} for <strong className="text-ink">{cancelling.event.name}</strong>? The seats go back on sale.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
