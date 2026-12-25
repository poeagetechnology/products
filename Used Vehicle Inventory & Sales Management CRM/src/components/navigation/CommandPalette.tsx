import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CarFront, Compass, FileText, Search, Users, X } from 'lucide-react';
import { db } from '@/database/db';
import { ALL_NAV_ITEMS } from '@/config/navigation';
import { useAppStore } from '@/stores/useAppStore';

export function CommandPalette() {
  const open = useAppStore((s) => s.searchOpen);
  const setOpen = useAppStore((s) => s.setSearchOpen);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) || [];
  const sellers = useLiveQuery(() => db.sellers.toArray(), []) || [];
  const buyers = useLiveQuery(() => db.buyers.toArray(), []) || [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];

  const q = query.trim().toLowerCase();

  const matchedPages = useMemo(
    () =>
      ALL_NAV_ITEMS.filter((i) => !q || i.title.toLowerCase().includes(q)).slice(0, 6),
    [q]
  );

  const matchedVehicles = useMemo(
    () =>
      !q
        ? vehicles.slice(0, 4)
        : vehicles
            .filter(
              (v) =>
                v.stockRef.toLowerCase().includes(q) ||
                v.brand.toLowerCase().includes(q) ||
                v.model.toLowerCase().includes(q) ||
                v.demoRegRef.toLowerCase().includes(q) ||
                v.demoVinRef.toLowerCase().includes(q)
            )
            .slice(0, 6),
    [q, vehicles]
  );

  const matchedSellers = useMemo(
    () =>
      !q
        ? []
        : sellers
            .filter(
              (s) =>
                s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
            )
            .slice(0, 4),
    [q, sellers]
  );

  const matchedBuyers = useMemo(
    () =>
      !q
        ? []
        : buyers
            .filter(
              (b) =>
                b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)
            )
            .slice(0, 4),
    [q, buyers]
  );

  const matchedInvoices = useMemo(
    () =>
      !q
        ? []
        : invoices
            .filter(
              (i) =>
                i.invoiceNumber.toLowerCase().includes(q) ||
                i.buyerName.toLowerCase().includes(q) ||
                i.stockRef.toLowerCase().includes(q)
            )
            .slice(0, 4),
    [q, invoices]
  );

  if (!open) return null;

  const go = (path: string) => {
    navigate(path);
    setOpen(false);
    setQuery('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/50 backdrop-blur-[1px]"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Global Search"
    >
      <div
        className="w-full max-w-xl rounded-xl border border-border bg-card shadow-elevated overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stock ID, brand, VIN, seller, buyer, invoice, or page…"
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-surface-secondary text-muted-foreground"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {matchedVehicles.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Vehicles
              </div>
              {matchedVehicles.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => go(`/inventory/${v.id}`)}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left hover:bg-surface-secondary transition-colors"
                >
                  <CarFront className="h-4 w-4 text-primary shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-foreground truncate">
                      {v.brand} {v.model} {v.variant} ({v.manufacturingYear})
                    </div>
                    <div className="text-[11px] font-mono-id text-muted-foreground">
                      {v.stockRef} • {v.demoRegRef} • {v.status}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {matchedPages.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Navigation Pages
              </div>
              {matchedPages.map((p) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.path}
                    type="button"
                    onClick={() => go(p.path)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-left hover:bg-surface-secondary transition-colors"
                  >
                    <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-xs text-foreground">{p.title}</span>
                  </button>
                );
              })}
            </div>
          )}

          {matchedSellers.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Sellers
              </div>
              {matchedSellers.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => go('/sellers')}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-left hover:bg-surface-secondary transition-colors"
                >
                  <Users className="h-3.5 w-3.5 text-accent shrink-0" />
                  <span className="text-xs text-foreground">
                    {s.name} <span className="font-mono-id text-muted-foreground">({s.code})</span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchedBuyers.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Buyers
              </div>
              {matchedBuyers.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => go('/buyers')}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-left hover:bg-surface-secondary transition-colors"
                >
                  <Compass className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="text-xs text-foreground">
                    {b.name} <span className="font-mono-id text-muted-foreground">({b.code})</span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchedInvoices.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Sales Invoices
              </div>
              {matchedInvoices.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => go('/invoices')}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-left hover:bg-surface-secondary transition-colors"
                >
                  <FileText className="h-3.5 w-3.5 text-[#287C50] shrink-0" />
                  <span className="text-xs text-foreground">
                    <span className="font-mono-id">{inv.invoiceNumber}</span> — {inv.buyerName} ({inv.stockRef})
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-border bg-surface-secondary/40 text-[11px] text-muted-foreground flex items-center justify-between">
          <span>Click any result to jump directly</span>
          <span className="font-mono-id">ESC to close • Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
