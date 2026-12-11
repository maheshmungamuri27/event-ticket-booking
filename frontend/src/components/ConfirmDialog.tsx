import { useState, type ReactNode } from 'react';
import { ApiError } from '../api/client';
import { Modal } from './Modal';
import { Button, ErrorNotice } from './ui';

interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  keepLabel?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** A destructive-action confirmation that shows the server's reason if the action is refused. */
export function ConfirmDialog({ title, children, confirmLabel, keepLabel = 'Keep it', onConfirm, onClose }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-4">
        <div className="text-ink-soft">{children}</div>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            {keepLabel}
          </Button>
          <Button variant="danger" onClick={run} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
