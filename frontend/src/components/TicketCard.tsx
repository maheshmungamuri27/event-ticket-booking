import type { EventItem } from '../api/types';
import { categoryColor, categoryImage, titleCase } from '../lib/category';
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
    <article className="overflow-hidden rounded-lg border border-line bg-white">
      <div className="relative h-44 overflow-hidden sm:h-48">
        <img className="h-full w-full object-cover" src={categoryImage(event.category)} alt="" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold capitalize text-ink backdrop-blur">
          {titleCase(event.category)}
        </span>
        {lowStock && (
          <span className="absolute right-4 top-4 rounded-full bg-stub px-3 py-1 text-xs font-bold text-ink">
            Almost gone
          </span>
        )}
      </div>

      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1">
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

          {isAdmin && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button className={adminButton} onClick={() => onEdit(event)} aria-label={`Edit ${event.name}`}>Edit</button>
              <button className={adminButton} onClick={() => onAddSeats(event)} aria-label={`Add seats to ${event.name}`}>Add seats</button>
              <button className={`${adminButton} text-signal`} onClick={() => onDelete(event)} aria-label={`Delete ${event.name}`}>Delete</button>
            </div>
          )}
        </div>

        <div className="flex min-w-[8rem] shrink-0 flex-col items-end gap-2 text-right">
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
            className="w-full rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-ultra disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/50"
          >
            {label}
          </button>
        </div>
      </div>
    </article>
  );
}
