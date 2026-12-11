import type { EventItem } from '../api/types';
import { categoryColor, titleCase } from '../lib/category';
import { countdownLabel, formatEventDate, formatMoney } from '../lib/format';

interface TicketCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBook: (event: EventItem) => void;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
}

const adminButton = 'rounded-lg px-2.5 py-1 text-sm font-semibold text-ink-soft ring-1 ring-line hover:bg-paper';

/** An event rendered as a ticket: details on the left, price and the Book action on the perforated stub. */
export function TicketCard({ event, isAdmin, onBook, onEdit, onDelete, onAddSeats }: TicketCardProps) {
  const soldOut = event.seatsAvailable === 0;
  const bookable = !soldOut && !event.hasStarted;
  const label = event.hasStarted ? 'Started' : soldOut ? 'Sold out' : 'Book';
  const lowStock = event.seatsAvailable > 0 && event.seatsAvailable <= 10;

  return (
    <article className="ticket flex min-h-[10.5rem]">
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-5">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="flex items-center gap-1.5 font-semibold" style={{ color: categoryColor(event.category) }}>
              <span className="size-2 rounded-full" style={{ background: categoryColor(event.category) }} aria-hidden />
              {titleCase(event.category)}
            </span>
            <span className="text-ink-soft">{countdownLabel(event.startsAt)}</span>
          </div>
          <h3 className="text-xl leading-tight font-bold break-words sm:text-2xl">{event.name}</h3>
          <p className="mt-1 text-ink-soft">{event.venue}</p>
          <p className="text-sm font-medium">{formatEventDate(event.startsAt)}</p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button className={adminButton} onClick={() => onEdit(event)} aria-label={`Edit ${event.name}`}>
              Edit
            </button>
            <button className={adminButton} onClick={() => onAddSeats(event)} aria-label={`Add seats to ${event.name}`}>
              Add seats
            </button>
            <button className={`${adminButton} text-signal`} onClick={() => onDelete(event)} aria-label={`Delete ${event.name}`}>
              Delete
            </button>
          </div>
        )}
      </div>

      <div className="ticket-perforation my-3 shrink-0" aria-hidden />

      <div className="flex w-[var(--stub-width)] shrink-0 flex-col items-center justify-between gap-2 bg-stub/20 p-3 text-center">
        <div>
          <p className="font-display text-xl leading-none font-extrabold sm:text-2xl">{formatMoney(event.price)}</p>
          <p className="mt-1 text-xs text-ink-soft">per ticket</p>
        </div>
        <p className={`text-xs font-semibold ${lowStock ? 'text-signal' : 'text-ink-soft'}`}>
          {soldOut ? 'No seats left' : lowStock ? `Only ${event.seatsAvailable} left` : `${event.seatsAvailable} seats left`}
        </p>
        <button
          onClick={() => onBook(event)}
          disabled={!bookable}
          className="w-full rounded-xl bg-ink px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-ultra disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/50"
        >
          {label}
        </button>
      </div>
    </article>
  );
}
