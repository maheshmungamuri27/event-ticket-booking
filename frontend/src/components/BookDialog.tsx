import { useState } from 'react';
import { ApiError } from '../api/client';
import type { EventItem } from '../api/types';
import { formatEventDate, formatMoney } from '../lib/format';
import { Modal } from './Modal';
import { Button, ErrorNotice } from './ui';

interface BookDialogProps {
  event: EventItem;
  onClose: () => void;
  /** Performs the booking; reject (ideally with ApiError) to keep the dialog open with a message. */
  onConfirm: (tickets: number) => Promise<void>;
}

const stepperButton =
  'grid size-11 place-items-center rounded-xl bg-paper text-xl font-bold ring-1 ring-line hover:bg-line/60 disabled:cursor-not-allowed disabled:text-ink/25';

export function BookDialog({ event, onClose, onConfirm }: BookDialogProps) {
  const [raw, setRaw] = useState('1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tickets = Number(raw);
  const whole = raw.trim() !== '' && Number.isInteger(tickets);
  const tooMany = whole && tickets > event.seatsAvailable;
  const valid = whole && tickets >= 1 && !tooMany;

  const step = (delta: number) => setRaw(String(Math.min(Math.max((whole ? tickets : 1) + delta, 1), event.seatsAvailable)));

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirm(tickets);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Booking failed. Please try again.');
      setBusy(false);
    }
  };

  const hint = tooMany
    ? `Only ${event.seatsAvailable} seat${event.seatsAvailable === 1 ? '' : 's'} available.`
    : !valid
      ? 'Enter a whole number of tickets, at least 1.'
      : null;

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <div className="space-y-5">
        <div>
          <p className="text-lg font-semibold">{event.name}</p>
          <p className="text-ink-soft">
            {event.venue} · {formatEventDate(event.startsAt)}
          </p>
        </div>

        <div>
          <label htmlFor="ticket-count" className="mb-2 block text-sm font-semibold">
            Number of tickets
          </label>
          <div className="flex items-center gap-3">
            <button className={stepperButton} aria-label="Remove a ticket" onClick={() => step(-1)} disabled={!whole || tickets <= 1}>
              −
            </button>
            <input
              id="ticket-count"
              aria-label="Number of tickets"
              type="number"
              inputMode="numeric"
              min={1}
              max={event.seatsAvailable}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              className="h-11 w-20 rounded-xl bg-white text-center text-lg font-bold ring-1 ring-line focus:ring-2 focus:ring-ultra focus:outline-none"
            />
            <button className={stepperButton} aria-label="Add a ticket" onClick={() => step(1)} disabled={whole && tickets >= event.seatsAvailable}>
              +
            </button>
          </div>
          {hint && <p className="mt-2 text-sm text-signal">{hint}</p>}
        </div>

        <div className="flex items-end justify-between rounded-2xl bg-stub/25 px-4 py-3">
          <span className="text-sm text-ink-soft">{formatMoney(event.price)} per ticket</span>
          <span className="text-right">
            <span className="block text-xs font-semibold text-ink-soft">Total</span>
            <span className="font-display text-3xl font-extrabold">{valid ? formatMoney(event.price * tickets) : '—'}</span>
          </span>
        </div>

        {error && <ErrorNotice>{error}</ErrorNotice>}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!valid || busy}>
            {busy ? 'Booking…' : 'Confirm booking'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
