import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import type { EventItem } from '../api/types';
import { CATEGORIES } from '../lib/category';
import { fromDateTimeLocal, toDateTimeLocal } from '../lib/format';
import { Modal } from './Modal';
import { Button, ErrorNotice, Field } from './ui';

interface EventFormDialogProps {
  /** Present when editing; absent when creating. */
  event?: EventItem;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

/** Create or edit an event (admin). Seats are set on creation and changed afterwards with "Add seats". */
export function EventFormDialog({ event, onClose, onSaved }: EventFormDialogProps) {
  const editing = event !== undefined;
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? 'concert',
    startsAt: event ? toDateTimeLocal(event.startsAt) : '',
    price: event ? String(event.price) : '',
    seats: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | string | null>(null);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });
  const fieldError = (name: string) => (error instanceof ApiError ? error.details?.find((d) => d.field === name)?.message : undefined);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const details = {
        code: form.code,
        name: form.name,
        venue: form.venue,
        category: form.category,
        startsAt: form.startsAt ? fromDateTimeLocal(form.startsAt) : '',
        price: Number(form.price),
      };
      const saved = editing
        ? await eventsApi.update(event.id, details)
        : await eventsApi.create({ ...details, seatsAvailable: Number(form.seats) });
      onSaved(saved);
    } catch (err) {
      setError(err instanceof ApiError ? err : 'Could not save the event. Please try again.');
      setBusy(false);
    }
  };

  const message = typeof error === 'string' ? error : error?.message;

  return (
    <Modal title={editing ? 'Edit event' : 'New event'} onClose={onClose} wide>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Event code" value={form.code} onChange={set('code')} required placeholder="JAZZ-2030" hint="Must be unique." error={fieldError('code')} />
        <div>
          <label htmlFor="event-category" className="mb-1.5 block text-sm font-semibold">
            Category
          </label>
          <input
            id="event-category"
            list="category-options"
            value={form.category}
            onChange={set('category')}
            required
            className="w-full rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-line focus:ring-2 focus:ring-ultra focus:outline-none"
          />
          <datalist id="category-options">
            {CATEGORIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <Field className="sm:col-span-2" label="Name" value={form.name} onChange={set('name')} required error={fieldError('name')} />
        <Field className="sm:col-span-2" label="Venue" value={form.venue} onChange={set('venue')} required error={fieldError('venue')} />
        <Field label="Date and time" type="datetime-local" value={form.startsAt} onChange={set('startsAt')} required error={fieldError('startsAt')} />
        <Field label="Ticket price (₹)" type="number" min={0} step="0.01" value={form.price} onChange={set('price')} required error={fieldError('price')} />
        {!editing && (
          <Field label="Seats available" type="number" min={0} step={1} value={form.seats} onChange={set('seats')} required error={fieldError('seatsAvailable')} />
        )}
        {message && (
          <div className="sm:col-span-2">
            <ErrorNotice>{message}</ErrorNotice>
          </div>
        )}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
