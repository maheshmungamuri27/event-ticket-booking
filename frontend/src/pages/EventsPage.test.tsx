import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingsApi, eventsApi } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import { ToastProvider } from '../components/Toasts';
import { makeEvent } from '../test/fixtures';
import { EventsPage } from './EventsPage';

vi.mock('../api/endpoints', () => ({
  bookingsApi: { book: vi.fn() },
  eventsApi: { search: vi.fn() },
}));

vi.mock('../auth/AuthContext', () => ({
  useAuth: vi.fn(),
}));

function renderPage() {
  return render(
    <ToastProvider>
      <EventsPage />
    </ToastProvider>,
  );
}

describe('EventsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      loading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });
    vi.mocked(eventsApi.search).mockResolvedValue([makeEvent()]);
    vi.mocked(bookingsApi.book).mockResolvedValue({
      id: 'b1',
      userId: 'u1',
      eventId: 'e1',
      tickets: 1,
      unitPrice: 1500,
      totalPrice: 1500,
      status: 'confirmed',
      bookedAt: '2026-12-13T14:00:00.000Z',
      cancelledAt: null,
    });
  });

  it('loads events and completes a booking', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Book' }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => expect(bookingsApi.book).toHaveBeenCalledWith('e1', 1));
    expect(await screen.findByText('Booked 1 ticket for Jazz Night')).toBeInTheDocument();
  });

  it('shows a clear message when no events are available', async () => {
    vi.mocked(eventsApi.search).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('No upcoming events at the moment')).toBeInTheDocument();
    expect(screen.getByText('Please check back soon.')).toBeInTheDocument();
  });

  it('shows a useful error when event loading fails', async () => {
    vi.mocked(eventsApi.search).mockRejectedValue(new Error('Network unavailable'));

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load events.');
    expect(screen.queryByText('No upcoming events at the moment')).not.toBeInTheDocument();
  });
});
