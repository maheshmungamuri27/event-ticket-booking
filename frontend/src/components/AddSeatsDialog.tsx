import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import type { EventItem } from '../api/types';
import { Modal } from './Modal';
import { Button, ErrorNotice, Field } from './ui';

interface AddSeatsDialogProps {
  event: EventItem;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

export function AddSeatsDialog({ event, onClose, onSaved }: AddSeatsDialogProps) {
  const [seats, setSeats] = useState('10');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onSaved(await eventsApi.addSeats(event.id, Number(seats)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add seats. Please try again.');
      setBusy(false);
    }
  };

  return (
    <Modal title="Add seats" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-ink-soft">
          {event.name} has <strong className="text-ink">{event.seatsAvailable}</strong> seats available.
        </p>
        <Field label="Seats to add" type="number" min={1} step={1} value={seats} onChange={(e) => setSeats(e.target.value)} required />
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Adding…' : 'Add seats'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
