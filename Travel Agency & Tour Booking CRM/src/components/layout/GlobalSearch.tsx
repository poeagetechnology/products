import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, X, ArrowRight } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  path: string;
}

export const GlobalSearch: React.FC = () => {
  const open = useAppStore((s) => s.searchOpen);
  const setOpen = useAppStore((s) => s.setSearchOpen);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const data = useLiveQuery(async () => {
    if (!open) return null;
    const [customers, leads, enquiries, destinations, packages, quotations, bookings, travelers, invoices, suppliers, departures] =
      await Promise.all([
        db.customers.toArray(),
        db.leads.toArray(),
        db.enquiries.toArray(),
        db.destinations.toArray(),
        db.packages.toArray(),
        db.quotations.toArray(),
        db.bookings.toArray(),
        db.travelers.toArray(),
        db.invoices.toArray(),
        db.suppliers.toArray(),
        db.departures.toArray(),
      ]);
    return { customers, leads, enquiries, destinations, packages, quotations, bookings, travelers, invoices, suppliers, departures };
  }, [open]);

  const groupedResults = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const results: SearchResult[] = [];
    const match = (...fields: (string | undefined)[]) =>
      !q || fields.some((f) => (f || '').toLowerCase().includes(q));

    data.leads
      .filter((r) => match(r.referenceNumber, r.customerName, r.destinationInterest))
      .slice(0, 4)
      .forEach((r) =>
        results.push({
          id: r.id,
          group: 'Leads',
          title: `${r.referenceNumber} — ${r.customerName}`,
          subtitle: `${r.destinationInterest} · ${r.stage}`,
          path: `/leads?search=${encodeURIComponent(r.referenceNumber)}`,
        }),
      );

    data.bookings
      .filter((r) => match(r.referenceNumber, r.customerName, r.destinationName, r.packageName))
      .slice(0, 5)
      .forEach((r) =>
        results.push({
          id: r.id,
          group: 'Bookings',
          title: `${r.referenceNumber} — ${r.customerName}`,
          subtitle: `${r.packageName} · ${r.status}`,
          path: `/bookings?detail=${encodeURIComponent(r.id)}`,
        }),
      );

    data.customers
      .filter((r) => match(r.referenceNumber, r.name, r.city))
      .slice(0, 4)
      .forEach((r) =>
        results.push({
          id: r.id,
          group: 'Customers',
          title: `${r.referenceNumber} — ${r.name}`,
          subtitle: `${r.city} · ${r.category}`,
          path: `/customers?search=${encodeURIComponent(r.referenceNumber)}`,
        }),
      );

    data.enquiries
      .filter((r) => match(r.referenceNumber, r.customerName, r.destination))
      .slice(0, 3)
      .forEach((r) =>
        results.push({
          id: r.id,
          group: 'Enquiries',
          title: `${r.referenceNumber} — ${r.customerName}`,
          subtitle: `${r.destination} · ${r.status}`,
          path: `/enquiries?search=${encodeURIComponent(r.referenceNumber)}`,
        }),
      );

    data.quotations
      .filter((r) => match(r.referenceNumber, r.customerName, r.destinationName, r.title))
      .slice(0, 3)
      .forEach((r) =>
        results.push({
          id: r.id,
          group: 'Quotations',
          title: `${r.referenceNumber} — ${r.customerName}`,
          subtitle: `${r.title} · ${r.status}`,
          path: `/quotations?search=${encodeURIComponent(r.referenceNumber)}`,
        }),
      );

    data.packages
      .filter((r) => match(r.referenceNumber, r.name, r.destinationName))
      .slice(0, 3)
      .forEach((r) =>
        results.push({
          id: r.id,
          group: 'Tour Packages',
          title: `${r.referenceNumber} — ${r.name}`,
          subtitle: `${r.days}D/${r.nights}N · ${r.destinationName}`,
          path: `/packages?search=${encodeURIComponent(r.referenceNumber)}`,
        }),
      );

    data.destinations
      .filter((r) => match(r.name, r.region, r.country))
      .slice(0, 3)
      .forEach((r) =>
        results.push({
          id: r.id,
          group: 'Destinations',
          title: r.name,
          subtitle: `${r.region}, ${r.country} · ${r.scope}`,
          path: `/destinations?search=${encodeURIComponent(r.name)}`,
        }),
      );

    data.travelers
      .filter((r) => match(r.referenceNumber, r.name, r.bookingRef))
      .slice(0, 3)
      .forEach((r) =>
        results.push({
          id: r.id,
          group: 'Travelers',
          title: `${r.referenceNumber} — ${r.name}`,
          subtitle: `${r.bookingRef} · ${r.destinationName}`,
          path: `/travelers?search=${encodeURIComponent(r.referenceNumber)}`,
        }),
      );

    data.invoices
      .filter((r) => match(r.referenceNumber, r.customerName, r.bookingRef))
      .slice(0, 3)
      .forEach((r) =>
        results.push({
          id: r.id,
          group: 'Invoices',
          title: `${r.referenceNumber} — ${r.customerName}`,
          subtitle: `${r.bookingRef} · ${r.status}`,
          path: `/billing?search=${encodeURIComponent(r.referenceNumber)}`,
        }),
      );

    data.suppliers
      .filter((r) => match(r.referenceNumber, r.name, r.category))
      .slice(0, 3)
      .forEach((r) =>
        results.push({
          id: r.id,
          group: 'Suppliers',
          title: `${r.referenceNumber} — ${r.name}`,
          subtitle: r.category,
          path: `/suppliers?search=${encodeURIComponent(r.referenceNumber)}`,
        }),
      );

    data.departures
      .filter((r) => match(r.referenceNumber, r.destinationName, r.packageName))
      .slice(0, 3)
      .forEach((r) =>
        results.push({
          id: r.id,
          group: 'Departures',
          title: `${r.referenceNumber} — ${r.packageName}`,
          subtitle: `${r.departureDate} · ${r.availableCapacity} seats open`,
          path: `/departures?search=${encodeURIComponent(r.referenceNumber)}`,
        }),
      );

    const map = new Map<string, SearchResult[]>();
    for (const r of results) {
      const list = map.get(r.group) || [];
      list.push(r);
      map.set(r.group, list);
    }
    return Array.from(map.entries());
  }, [data, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-16 sm:pt-24 backdrop-blur-[1px]"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-dialog border border-border bg-surface shadow-elevated"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Global search"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-primary shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search leads, customers, bookings, destinations, invoices, suppliers..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-subtle-foreground focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded p-1 text-muted-foreground hover:bg-surface-secondary"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {groupedResults.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No matching records found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            groupedResults.map(([group, items]) => (
              <div key={group} className="mb-3">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-subtle-foreground">
                  {group}
                </div>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.path);
                      setOpen(false);
                      setQuery('');
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-surface-secondary"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {item.subtitle}
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-subtle-foreground" />
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border bg-surface-secondary/40 px-4 py-2 text-[11px] text-muted-foreground">
          <span>Navigate records across all departments</span>
          <span>Press Esc to close · Ctrl+K to toggle</span>
        </div>
      </div>
    </div>
  );
};
