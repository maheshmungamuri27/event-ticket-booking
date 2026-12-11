import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { makeEvent } from '../test/fixtures';
import { BookDialog } from './BookDialog';

const setup = (event = makeEvent({ seatsAvailable: 3, price: 500 }), onConfirm = vi.fn().mockResolvedValue(undefined)) => {
  const onClose = vi.fn();
  render(<BookDialog event={event} onClose={onClose} onConfirm={onConfirm} />);
  return { onClose, onConfirm };
};

describe('BookDialog', () => {
  it('starts with one ticket and shows the total', () => {
    setup();
    expect(screen.getByLabelText('Number of tickets')).toHaveValue(1);
    expect(screen.getByText('₹500')).toBeInTheDocument();
  });

  it('updates the total as tickets are added', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    expect(screen.getByLabelText('Number of tickets')).toHaveValue(2);
    expect(screen.getByText('₹1,000')).toBeInTheDocument();
  });

  it('cannot go below one ticket', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Remove a ticket' })).toBeDisabled();
  });

  it('cannot go above the seats available', async () => {
    setup();
    const add = screen.getByRole('button', { name: 'Add a ticket' });
    await userEvent.click(add);
    await userEvent.click(add);
    expect(screen.getByLabelText('Number of tickets')).toHaveValue(3);
    expect(add).toBeDisabled();
  });

  it('blocks confirmation when the typed count is invalid', async () => {
    setup();
    const input = screen.getByLabelText('Number of tickets');
    await userEvent.clear(input);
    await userEvent.type(input, '9');
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
    expect(screen.getByText(/only 3 seats/i)).toBeInTheDocument();
  });

  it('confirms with the chosen number of tickets', async () => {
    const { onConfirm } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows the server error and stays open when booking fails', async () => {
    const failing = vi.fn().mockRejectedValue(new ApiError(400, 'INSUFFICIENT_SEATS', 'Only 1 seat available'));
    const { onClose } = setup(undefined, failing);
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat available');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes on cancel', async () => {
    const { onClose } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});
