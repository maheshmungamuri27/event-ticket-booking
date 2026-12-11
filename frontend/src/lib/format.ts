const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Formats an amount in rupees; zero reads as "Free". */
export const formatMoney = (amount: number): string => (amount === 0 ? 'Free' : money.format(amount));

/** e.g. "Mon, 4 Mar, 7:00 pm" (the year is added only when it is not the current one). */
export function formatEventDate(iso: string): string {
  const date = new Date(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/** e.g. "4 Mar 2030, 7:00 pm", for places where the year always matters (bookings). */
export const formatDateTime = (iso: string): string =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(
    new Date(iso),
  );

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO instant -> value for `<input type="datetime-local">` (local wall-clock time). */
export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** `<input type="datetime-local">` value -> ISO instant (interpreting it in the browser's timezone). */
export const fromDateTimeLocal = (value: string): string => new Date(value).toISOString();

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

/** Short, human relative time until an event: "In 5 hours", "Tomorrow", "In 10 days", "Started". */
export function countdownLabel(startsAt: string, now: Date = new Date()): string {
  const ms = new Date(startsAt).getTime() - now.getTime();
  if (ms <= 0) return 'Started';

  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) return `In ${plural(Math.max(minutes, 1), 'minute')}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `In ${plural(hours, 'hour')}`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'Tomorrow' : `In ${plural(days, 'day')}`;
}
