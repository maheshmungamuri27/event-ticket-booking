import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeEvent } from '../test/fixtures';
import { TicketCard } from './TicketCard';

const handlers = () => ({ onBook: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn(), onAddSeats: vi.fn() });

describe('TicketCard', () => {
  it('shows the event name, venue, price and seats left', () => {
    render(<TicketCard event={makeEvent()} isAdmin={false} {...handlers()} />);

    expect(screen.getByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.getByText('Blue Note Lounge')).toBeInTheDocument();
    expect(screen.getByText('₹1,500')).toBeInTheDocument();
    expect(screen.getByText(/20 seats left/i)).toBeInTheDocument();
  });

  it('lets the user book an available event', async () => {
    const h = handlers();
    const event = makeEvent();
    render(<TicketCard event={event} isAdmin={false} {...h} />);

    await userEvent.click(screen.getByRole('button', { name: 'Book' }));
    expect(h.onBook).toHaveBeenCalledWith(event);
  });

  it('disables booking for a sold-out event', () => {
    render(<TicketCard event={makeEvent({ seatsAvailable: 0 })} isAdmin={false} {...handlers()} />);
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('disables booking for an event that has started', () => {
    render(<TicketCard event={makeEvent({ hasStarted: true })} isAdmin={false} {...handlers()} />);
    expect(screen.getByRole('button', { name: 'Started' })).toBeDisabled();
  });

  it('warns when only a few seats remain', () => {
    render(<TicketCard event={makeEvent({ seatsAvailable: 3 })} isAdmin={false} {...handlers()} />);
    expect(screen.getByText(/only 3 left/i)).toBeInTheDocument();
  });

  it('hides admin controls from regular users', () => {
    render(<TicketCard event={makeEvent()} isAdmin={false} {...handlers()} />);
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
  });

  it('shows edit, add seats and delete to admins and wires them up', async () => {
    const h = handlers();
    const event = makeEvent();
    render(<TicketCard event={event} isAdmin {...h} />);

    await userEvent.click(screen.getByRole('button', { name: /edit jazz night/i }));
    await userEvent.click(screen.getByRole('button', { name: /add seats to jazz night/i }));
    await userEvent.click(screen.getByRole('button', { name: /delete jazz night/i }));

    expect(h.onEdit).toHaveBeenCalledWith(event);
    expect(h.onAddSeats).toHaveBeenCalledWith(event);
    expect(h.onDelete).toHaveBeenCalledWith(event);
  });
});
