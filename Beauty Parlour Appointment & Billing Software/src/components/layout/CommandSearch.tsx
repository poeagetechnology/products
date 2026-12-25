import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { NAV_GROUPS } from '@/config/navigation';

export const CommandSearch: React.FC = () => {
  const { commandSearchOpen, setCommandSearchOpen } = useAppStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const customers = useLiveQuery(() => (commandSearchOpen ? db.customers.limit(80).toArray() : []), [commandSearchOpen]) ?? [];
  const appointments = useLiveQuery(() => (commandSearchOpen ? db.appointments.limit(60).toArray() : []), [commandSearchOpen]) ?? [];
  const services = useLiveQuery(() => (commandSearchOpen ? db.services.limit(60).toArray() : []), [commandSearchOpen]) ?? [];
  const products = useLiveQuery(() => (commandSearchOpen ? db.products.limit(60).toArray() : []), [commandSearchOpen]) ?? [];
  const invoices = useLiveQuery(() => (commandSearchOpen ? db.invoices.limit(60).toArray() : []), [commandSearchOpen]) ?? [];
  const bridal = useLiveQuery(() => (commandSearchOpen ? db.bridalBookings.limit(30).toArray() : []), [commandSearchOpen]) ?? [];

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groups: { title: string; items: { id: string; label: string; sub: string; path: string }[] }[] = [];

    const pages = NAV_GROUPS.flatMap((g) => g.items).filter((i) => !q || i.label.toLowerCase().includes(q));
    if (pages.length) {
      groups.push({ title: 'Pages', items: pages.slice(0, 6).map((p) => ({ id: p.path, label: p.label, sub: p.path, path: p.path })) });
    }
    if (q) {
      const cMatches = customers.filter((c) => c.name.toLowerCase().includes(q) || c.ref.toLowerCase().includes(q));
      if (cMatches.length) groups.push({ title: 'Customers', items: cMatches.slice(0, 5).map((c) => ({ id: c.id, label: c.name, sub: `${c.ref} • ${c.city}`, path: `/customers/${c.id}` })) });

      const aMatches = appointments.filter((a) => a.ref.toLowerCase().includes(q) || a.status.toLowerCase().includes(q));
      if (aMatches.length) groups.push({ title: 'Appointments', items: aMatches.slice(0, 5).map((a) => ({ id: a.id, label: a.ref, sub: `${a.date} ${a.startTime} • ${a.status}`, path: `/appointments/${a.id}` })) });

      const bMatches = bridal.filter((b) => b.brideDisplayName.toLowerCase().includes(q) || b.ref.toLowerCase().includes(q));
      if (bMatches.length) groups.push({ title: 'Bridal Bookings', items: bMatches.slice(0, 4).map((b) => ({ id: b.id, label: b.brideDisplayName, sub: `${b.ref} • ${b.status}`, path: '/bridal-bookings' })) });

      const sMatches = services.filter((s) => s.name.toLowerCase().includes(q) || s.ref.toLowerCase().includes(q));
      if (sMatches.length) groups.push({ title: 'Services', items: sMatches.slice(0, 5).map((s) => ({ id: s.id, label: s.name, sub: `${s.ref} • ${s.durationMin} min`, path: '/services' })) });

      const pMatches = products.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
      if (pMatches.length) groups.push({ title: 'Products', items: pMatches.slice(0, 5).map((p) => ({ id: p.id, label: p.name, sub: `${p.sku} • Stock: ${p.currentStock} ${p.baseUnit}`, path: '/inventory' })) });

      const iMatches = invoices.filter((i) => i.ref.toLowerCase().includes(q));
      if (iMatches.length) groups.push({ title: 'Invoices', items: iMatches.slice(0, 5).map((i) => ({ id: i.id, label: i.ref, sub: `${i.invoiceDate} • ${i.status}`, path: '/billing/invoices' })) });
    }
    return groups;
  }, [query, customers, appointments, bridal, services, products, invoices]);

  if (!commandSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px]" onClick={() => setCommandSearchOpen(false)} />
      <div className="relative z-10 w-full max-w-xl rounded-xl border border-border bg-card shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-text-muted shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers, appointments, services, products, invoices, pages..."
            className="flex-1 bg-transparent text-sm text-text placeholder:text-text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandSearchOpen(false)}
            className="rounded border border-border px-1.5 py-0.5 text-[10px] text-text-muted cursor-pointer"
          >
            ESC
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {results.length === 0 ? (
            <p className="py-8 text-center text-sm text-text-muted">No matching results found.</p>
          ) : (
            results.map((g) => (
              <div key={g.title}>
                <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">{g.title}</p>
                <div className="space-y-0.5">
                  {g.items.map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => {
                        setCommandSearchOpen(false);
                        setQuery('');
                        navigate(it.path);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-soft-accent hover:text-primary cursor-pointer"
                    >
                      <span className="font-medium truncate">{it.label}</span>
                      <span className="text-xs text-text-muted truncate ml-3">{it.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
