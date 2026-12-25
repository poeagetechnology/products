import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, FileText, Search, Target, Users, X, ArrowRight, CalendarCheck } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { ALL_NAV_ITEMS } from '@/config/navigation';
import { useAppStore } from '@/stores/appStore';

export function GlobalSearch() {
  const open = useAppStore((s) => s.commandOpen);
  const setOpen = useAppStore((s) => s.setCommandOpen);
  const addRecentSearch = useAppStore((s) => s.addRecentSearch);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  const customers = useLiveQuery(() => (open ? db.customers.limit(200).toArray() : []), [open]) ?? [];
  const leads = useLiveQuery(() => (open ? db.leads.limit(200).toArray() : []), [open]) ?? [];
  const stock = useLiveQuery(() => (open ? db.vehicleStock.limit(200).toArray() : []), [open]) ?? [];
  const bookings = useLiveQuery(() => (open ? db.bookings.limit(150).toArray() : []), [open]) ?? [];
  const models = useLiveQuery(() => (open ? db.models.toArray() : []), [open]) ?? [];

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    const pages = ALL_NAV_ITEMS.filter(
      (p) => !q || p.label.toLowerCase().includes(q) || p.section.toLowerCase().includes(q)
    ).slice(0, 6);

    if (!q) {
      return { pages, customers: [], leads: [], stock: [], bookings: [], models: [] };
    }

    return {
      pages,
      customers: customers.filter((c) => c.name.toLowerCase().includes(q) || c.customerCode.toLowerCase().includes(q)).slice(0, 5),
      leads: leads.filter((l) => l.leadRef.toLowerCase().includes(q) || l.customerName.toLowerCase().includes(q)).slice(0, 5),
      stock: stock.filter((s) => s.demoVin.toLowerCase().includes(q) || s.stockNumber.toLowerCase().includes(q)).slice(0, 5),
      bookings: bookings.filter((b) => b.bookingNumber.toLowerCase().includes(q) || b.customerName.toLowerCase().includes(q)).slice(0, 5),
      models: models.filter((m) => m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q)).slice(0, 5),
    };
  }, [q, customers, leads, stock, bookings, models]);

  if (!open) return null;

  const go = (path: string) => {
    if (query.trim()) addRecentSearch(query.trim());
    setOpen(false);
    setQuery('');
    navigate(path);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-[1px] pt-16 px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div className="w-full max-w-2xl bg-card text-card-foreground rounded-xl border border-border shadow-elevated overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-border">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, customers, leads, VINs, bookings, models…"
            className="flex-1 bg-transparent text-[13.5px] focus:outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-surface text-muted-foreground"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-2 space-y-3">
          {results.pages.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Pages
              </div>
              {results.pages.map((p) => (
                <button
                  key={p.to}
                  type="button"
                  onClick={() => go(p.to)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-[13px] hover:bg-surface transition-colors text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <p.icon className="h-4 w-4 text-primary" />
                    <span className="font-medium">{p.label}</span>
                    <span className="text-[11px] text-muted-foreground">{p.section}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              ))}
            </div>
          )}

          {results.customers.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Customers
              </div>
              {results.customers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => go('/customers')}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] hover:bg-surface text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{c.name}</span>
                  </span>
                  <span className="font-code text-[11px] text-muted-foreground">{c.customerCode}</span>
                </button>
              ))}
            </div>
          )}

          {results.leads.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Sales Leads
              </div>
              {results.leads.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => go('/leads')}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] hover:bg-surface text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <Target className="h-4 w-4 text-muted-foreground" />
                    <span>{l.customerName}</span>
                    <span className="text-[11px] text-muted-foreground">{l.stage}</span>
                  </span>
                  <span className="font-code text-[11px] text-muted-foreground">{l.leadRef}</span>
                </button>
              ))}
            </div>
          )}

          {results.stock.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                VIN / Stock Registry
              </div>
              {results.stock.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => go('/vin-registry')}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] hover:bg-surface text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <Car className="h-4 w-4 text-muted-foreground" />
                    <span className="font-code text-[12px]">{s.demoVin}</span>
                    <span className="text-[11px] text-muted-foreground">{s.colour}</span>
                  </span>
                  <span className="font-code text-[11px] text-muted-foreground">{s.stockNumber}</span>
                </button>
              ))}
            </div>
          )}

          {results.bookings.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Bookings
              </div>
              {results.bookings.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => go('/bookings')}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] hover:bg-surface text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <CalendarCheck className="h-4 w-4 text-muted-foreground" />
                    <span>{b.customerName}</span>
                  </span>
                  <span className="font-code text-[11px] text-muted-foreground">{b.bookingNumber}</span>
                </button>
              ))}
            </div>
          )}

          {results.models.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Vehicle Models
              </div>
              {results.models.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => go('/catalogue')}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] hover:bg-surface text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span>{m.name}</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground">{m.category}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
