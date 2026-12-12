import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { adminApi } from '../api/endpoints';
import type { AdminAnalytics } from '../api/types';
import { formatMoney } from '../lib/format';
import { ErrorNotice, Spinner } from '../components/ui';

export function AnalyticsPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    adminApi
      .analytics()
      .then(setAnalytics)
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Could not load analytics.'));
  }, [user?.role]);

  if (user?.role !== 'admin') {
    return <ErrorNotice>Admin access is required to view analytics.</ErrorNotice>;
  }

  if (error) return <ErrorNotice>{error}</ErrorNotice>;
  if (!analytics) return <div className="py-16 text-center"><Spinner label="Loading analytics" /></div>;

  const metrics = [
    ['Active events', analytics.activeEvents.toString()],
    ['Confirmed bookings', analytics.confirmedBookings.toString()],
    ['Cancelled bookings', analytics.cancelledBookings.toString()],
    ['Tickets sold', analytics.ticketsSold.toString()],
    ['Gross revenue', formatMoney(analytics.grossRevenueCents / 100)],
  ];
  const maxTickets = Math.max(1, ...analytics.categoryDemand.map((item) => item.tickets));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-extrabold sm:text-5xl">Demand analytics</h1>
        <p className="mt-2 text-ink-soft">Live operational signals from confirmed bookings and upcoming events.</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" aria-label="Analytics summary">
        {metrics.map(([label, value]) => (
          <article key={label} className="rounded-lg border border-line bg-white p-4">
            <p className="text-sm font-semibold text-ink-soft">{label}</p>
            <p className="mt-2 font-display text-3xl font-extrabold text-ink">{value}</p>
          </article>
        ))}
      </section>

      <section className="rounded-lg border border-line bg-white p-5" aria-labelledby="category-heading">
        <h2 id="category-heading" className="font-display text-xl font-bold">Ticket demand by category</h2>
        {analytics.categoryDemand.length === 0 ? (
          <p className="mt-4 text-ink-soft">No confirmed bookings yet.</p>
        ) : (
          <div className="mt-5 space-y-4">
            {analytics.categoryDemand.map((item) => (
              <div key={item.category}>
                <div className="mb-1 flex justify-between text-sm font-semibold">
                  <span className="capitalize">{item.category}</span>
                  <span>{item.tickets} tickets</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-line/50">
                  <div className="h-full rounded-full bg-stub" style={{ width: `${(item.tickets / maxTickets) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
