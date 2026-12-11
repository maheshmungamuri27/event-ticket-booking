import { useState } from 'react';
import type { SearchFilters as Filters } from '../api/types';
import { CATEGORIES, titleCase } from '../lib/category';

interface SearchFiltersProps {
  filters: Filters;
  onChange: (filters: Filters) => void;
}

const input = 'w-full rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-line placeholder:text-ink/35 focus:ring-2 focus:ring-ultra focus:outline-none';

export function SearchFilters({ filters, onChange }: SearchFiltersProps) {
  const [open, setOpen] = useState(false);
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  const activeCount = Object.values(filters).filter((v) => v && v.trim() !== '').length;

  const chip = (value: string, label: string) => {
    const selected = (filters.category ?? '') === value;
    return (
      <button
        key={value}
        onClick={() => set({ category: value })}
        aria-pressed={selected}
        className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${selected ? 'bg-ink text-white' : 'bg-white text-ink-soft ring-1 ring-line hover:text-ink'}`}
      >
        {label}
      </button>
    );
  };

  return (
    <section aria-label="Search and filter events" className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <svg className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink/40" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="search"
            aria-label="Search events"
            placeholder="Search by name, venue or event code"
            value={filters.q ?? ''}
            onChange={(e) => set({ q: e.target.value })}
            className={`${input} pl-10`}
          />
        </div>
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="more-filters"
          className="rounded-xl bg-white px-4 text-sm font-semibold ring-1 ring-line hover:bg-paper"
        >
          Date and price
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {chip('', 'All')}
        {CATEGORIES.map((c) => chip(c, titleCase(c)))}
        {activeCount > 0 && (
          <button onClick={() => onChange({})} className="ml-1 text-sm font-semibold text-ultra underline-offset-2 hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {open && (
        <div id="more-filters" className="grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-line sm:grid-cols-4">
          <label className="text-sm font-semibold">
            From date
            <input type="date" className={`${input} mt-1.5 font-normal`} value={filters.from ?? ''} onChange={(e) => set({ from: e.target.value })} />
          </label>
          <label className="text-sm font-semibold">
            To date
            <input type="date" className={`${input} mt-1.5 font-normal`} value={filters.to ?? ''} onChange={(e) => set({ to: e.target.value })} />
          </label>
          <label className="text-sm font-semibold">
            Min price (₹)
            <input type="number" min={0} className={`${input} mt-1.5 font-normal`} value={filters.minPrice ?? ''} onChange={(e) => set({ minPrice: e.target.value })} />
          </label>
          <label className="text-sm font-semibold">
            Max price (₹)
            <input type="number" min={0} className={`${input} mt-1.5 font-normal`} value={filters.maxPrice ?? ''} onChange={(e) => set({ maxPrice: e.target.value })} />
          </label>
        </div>
      )}
    </section>
  );
}
