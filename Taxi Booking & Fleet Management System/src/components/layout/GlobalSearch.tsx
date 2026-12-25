import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, BookOpen, Users, UserCheck, Car, FileCheck2, Handshake, ArrowRight } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  to: string;
  icon: typeof BookOpen;
}

export function GlobalSearch() {
  const open = useAppStore((s) => s.globalSearchOpen);
  const setOpen = useAppStore((s) => s.setGlobalSearchOpen);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const data = useLiveQuery(async () => {
    if (!open) return null;
    const [bookings, customers, drivers, vehicles, invoices, vendors] = await Promise.all([
      db.bookings.limit(100).toArray(),
      db.customers.limit(100).toArray(),
      db.drivers.toArray(),
      db.vehicles.toArray(),
      db.invoices.limit(100).toArray(),
      db.vendors.toArray(),
    ]);
    return { bookings, customers, drivers, vehicles, invoices, vendors };
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];
    const match = (...fields: (string | undefined)[]) =>
      !q || fields.some((f) => f && f.toLowerCase().includes(q));

    data.bookings
      .filter((b) => match(b.referenceNumber, b.customerName, b.pickupCity, b.dropCity, b.assignedDriverName))
      .slice(0, 5)
      .forEach((b) =>
        list.push({
          id: `b-${b.id}`,
          group: 'Bookings',
          title: `${b.referenceNumber} — ${b.customerName}`,
          subtitle: `${b.pickupCity} → ${b.dropCity} · ${b.status}`,
          to: `/bookings/${b.id}`,
          icon: BookOpen,
        })
      );

    data.customers
      .filter((c) => match(c.referenceNumber, c.name, c.city, c.category))
      .slice(0, 4)
      .forEach((c) =>
        list.push({
          id: `c-${c.id}`,
          group: 'Customers',
          title: `${c.name} (${c.referenceNumber})`,
          subtitle: `${c.city} · ${c.category}`,
          to: '/customers',
          icon: Users,
        })
      );

    data.drivers
      .filter((d) => match(d.referenceNumber, d.name, d.city, d.status))
      .slice(0, 4)
      .forEach((d) =>
        list.push({
          id: `d-${d.id}`,
          group: 'Drivers',
          title: `${d.name} (${d.referenceNumber})`,
          subtitle: `${d.city} · ${d.status}`,
          to: '/drivers',
          icon: UserCheck,
        })
      );

    data.vehicles
      .filter((v) => match(v.vehicleIdentifier, v.fleetId, v.make, v.model, v.status))
      .slice(0, 4)
      .forEach((v) =>
        list.push({
          id: `v-${v.id}`,
          group: 'Vehicles',
          title: `${v.vehicleIdentifier} — ${v.make} ${v.model}`,
          subtitle: `${v.fleetId} · ${v.status}`,
          to: '/vehicles',
          icon: Car,
        })
      );

    data.invoices
      .filter((inv) => match(inv.referenceNumber, inv.customerName, inv.bookingRef))
      .slice(0, 4)
      .forEach((inv) =>
        list.push({
          id: `i-${inv.id}`,
          group: 'Invoices',
          title: `${inv.referenceNumber} — ${inv.customerName}`,
          subtitle: `Ref ${inv.bookingRef ?? '—'} · ${inv.status}`,
          to: '/invoices',
          icon: FileCheck2,
        })
      );

    data.vendors
      .filter((vnd) => match(vnd.referenceNumber, vnd.companyName, vnd.city))
      .slice(0, 3)
      .forEach((vnd) =>
        list.push({
          id: `vn-${vnd.id}`,
          group: 'Vendors',
          title: vnd.companyName,
          subtitle: `${vnd.referenceNumber} · ${vnd.city}`,
          to: '/vendors',
          icon: Handshake,
        })
      );

    return list;
  }, [data, query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px]" onClick={() => setOpen(false)} />
      <div className="relative z-10 w-full max-w-xl rounded-xl border border-border bg-card shadow-elevated overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bookings, customers, drivers, vehicles, invoices, vendors..."
            className="flex-1 bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-muted-foreground">
              No matching records found for “{query}”.
            </p>
          ) : (
            results.map((r) => {
              const Icon = r.icon;
              return (
                <button
                  key={r.id}
                  onClick={() => {
                    navigate(r.to);
                    setOpen(false);
                    setQuery('');
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-muted transition-colors"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-foreground truncate">{r.title}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {r.group} · {r.subtitle}
                    </p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
