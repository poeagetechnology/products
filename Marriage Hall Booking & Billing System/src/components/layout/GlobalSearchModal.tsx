import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, X } from 'lucide-react';
import { db } from '@/database/db';
import { StatusBadge } from '@/components/ui/primitives';
import { useAppStore } from '@/stores/appStore';

interface SearchResult {
  group: string;
  refNo: string;
  title: string;
  subtitle: string;
  status: string;
  path: string;
}

export const GlobalSearchModal: React.FC = () => {
  const { globalSearchOpen, setGlobalSearchOpen } = useAppStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen(!globalSearchOpen);
      } else if (e.key === 'Escape' && globalSearchOpen) {
        setGlobalSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [globalSearchOpen, setGlobalSearchOpen]);

  const results = useLiveQuery(async () => {
    if (!globalSearchOpen) return [] as SearchResult[];
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];
    const [bookings, customers, enquiries, halls, invoices, vendors, employees] = await Promise.all([
      db.bookings.toArray(),
      db.customers.toArray(),
      db.enquiries.toArray(),
      db.halls.toArray(),
      db.invoices.toArray(),
      db.vendors.toArray(),
      db.employees.toArray(),
    ]);

    const match = (s: string | undefined) => !q || (s ?? '').toLowerCase().includes(q);

    bookings
      .filter((b) => match(b.refNo) || match(b.functionName) || match(b.customerName))
      .slice(0, 6)
      .forEach((b) =>
        out.push({
          group: 'Bookings',
          refNo: b.refNo,
          title: b.functionName,
          subtitle: `${b.customerName} • ${b.functionDate}`,
          status: b.status,
          path: `/bookings/${b.id}`,
        })
      );

    customers
      .filter((c) => match(c.refNo) || match(c.name) || match(c.city))
      .slice(0, 5)
      .forEach((c) =>
        out.push({
          group: 'Customers',
          refNo: c.refNo,
          title: c.name,
          subtitle: `${c.type} • ${c.city}`,
          status: c.status,
          path: `/customers?q=${encodeURIComponent(c.refNo)}`,
        })
      );

    enquiries
      .filter((e) => match(e.refNo) || match(e.customerName) || match(e.functionType))
      .slice(0, 4)
      .forEach((e) =>
        out.push({
          group: 'Enquiries',
          refNo: e.refNo,
          title: e.customerName,
          subtitle: `${e.functionType} • ${e.proposedDate}`,
          status: e.status,
          path: `/enquiries`,
        })
      );

    halls
      .filter((h) => match(h.refNo) || match(h.name) || match(h.location))
      .slice(0, 4)
      .forEach((h) =>
        out.push({
          group: 'Marriage Halls',
          refNo: h.refNo,
          title: h.name,
          subtitle: `${h.location} • ${h.seatingCapacity} seats`,
          status: h.status,
          path: `/halls`,
        })
      );

    invoices
      .filter((i) => match(i.refNo) || match(i.customerName))
      .slice(0, 4)
      .forEach((i) =>
        out.push({
          group: 'Invoices',
          refNo: i.refNo,
          title: i.customerName,
          subtitle: `${i.invoiceType} • ${i.issueDate}`,
          status: i.status,
          path: `/finance/invoices`,
        })
      );

    vendors
      .filter((v) => match(v.refNo) || match(v.name) || match(v.category))
      .slice(0, 3)
      .forEach((v) =>
        out.push({
          group: 'Vendors',
          refNo: v.refNo,
          title: v.name,
          subtitle: `${v.category} • ${v.city}`,
          status: v.status,
          path: `/vendors`,
        })
      );

    employees
      .filter((e) => match(e.refNo) || match(e.name) || match(e.designation))
      .slice(0, 3)
      .forEach((e) =>
        out.push({
          group: 'Employees',
          refNo: e.refNo,
          title: e.name,
          subtitle: `${e.designation} • ${e.department}`,
          status: e.status,
          path: `/employees`,
        })
      );

    return out;
  }, [globalSearchOpen, query]);

  if (!globalSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] bg-black/50 backdrop-blur-[1px] px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setGlobalSearchOpen(false);
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Global Search"
    >
      <div className="w-full max-w-2xl bg-surface border border-border rounded-[12px] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
          <Search className="w-4 h-4 text-muted shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bookings, customers, enquiries, halls, invoices, vendors, staff..."
            className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted"
          />
          <button
            type="button"
            onClick={() => setGlobalSearchOpen(false)}
            className="text-muted hover:text-foreground p-1 rounded"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-border">
          {!results || results.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted">No matching records found.</div>
          ) : (
            results.map((r, i) => (
              <button
                key={`${r.refNo}-${i}`}
                type="button"
                onClick={() => {
                  setGlobalSearchOpen(false);
                  setQuery('');
                  navigate(r.path);
                }}
                className="w-full px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-surface-secondary text-left transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-semibold tracking-wider text-gold bg-gold-bg px-1.5 py-0.5 rounded">
                      {r.group}
                    </span>
                    <span className="font-mono text-xs text-muted">{r.refNo}</span>
                  </div>
                  <div className="text-sm font-medium text-foreground truncate mt-0.5">{r.title}</div>
                  <div className="text-xs text-muted truncate">{r.subtitle}</div>
                </div>
                <StatusBadge status={r.status} />
              </button>
            ))
          )}
        </div>
        <div className="px-4 py-2 bg-surface-secondary/50 border-t border-border text-[11px] text-muted flex justify-between">
          <span>Tip: Press Ctrl+K / Cmd+K anytime to search</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
};
