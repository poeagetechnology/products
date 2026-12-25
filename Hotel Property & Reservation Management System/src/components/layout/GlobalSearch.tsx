import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, Users, CalendarDays, BedDouble, FileSpreadsheet, Receipt, Briefcase, UsersRound, Wrench, Package } from 'lucide-react';
import { db } from '@/database/db';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/primitives';
import { useAppStore } from '@/stores/appStore';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  path: string;
  icon: typeof Users;
}

export function GlobalSearchDialog() {
  const open = useAppStore((s) => s.globalSearchOpen);
  const setOpen = useAppStore((s) => s.setGlobalSearchOpen);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  const data = useLiveQuery(async () => {
    if (!open) return null;
    const [guests, reservations, rooms, folios, invoices, corporates, groups, maintenance, inventory] =
      await Promise.all([
        db.guests.toArray(),
        db.reservations.toArray(),
        db.rooms.toArray(),
        db.folios.toArray(),
        db.invoices.toArray(),
        db.corporateAccounts.toArray(),
        db.groupBookings.toArray(),
        db.maintenanceTickets.toArray(),
        db.inventoryItems.toArray(),
      ]);
    return { guests, reservations, rooms, folios, invoices, corporates, groups, maintenance, inventory };
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];
    const match = (s: string | undefined) => !q || (s ?? '').toLowerCase().includes(q);

    data.guests
      .filter((g) => match(g.fullName) || match(g.referenceNumber) || match(g.city))
      .slice(0, 5)
      .forEach((g) =>
        out.push({ id: g.id, group: 'Guests', title: g.fullName, subtitle: `${g.referenceNumber} • ${g.city}`, path: `/guests`, icon: Users })
      );

    data.reservations
      .filter((r) => match(r.referenceNumber) || match(r.guestName) || match(r.status))
      .slice(0, 5)
      .forEach((r) =>
        out.push({ id: r.id, group: 'Reservations', title: r.referenceNumber, subtitle: `${r.guestName} • ${r.checkInDate} → ${r.checkOutDate}`, path: `/reservations`, icon: CalendarDays })
      );

    data.rooms
      .filter((r) => match(r.roomNumber))
      .slice(0, 4)
      .forEach((r) =>
        out.push({ id: r.id, group: 'Rooms', title: `Room ${r.roomNumber}`, subtitle: `Floor ${r.floorNumber} • ${r.housekeepingStatus}`, path: `/room-status`, icon: BedDouble })
      );

    data.folios
      .filter((f) => match(f.referenceNumber) || match(f.guestName) || match(f.roomNumber))
      .slice(0, 4)
      .forEach((f) =>
        out.push({ id: f.id, group: 'Folios', title: f.referenceNumber, subtitle: `${f.guestName} • Room ${f.roomNumber ?? '—'}`, path: `/folios`, icon: FileSpreadsheet })
      );

    data.invoices
      .filter((i) => match(i.referenceNumber) || match(i.billedToName))
      .slice(0, 4)
      .forEach((i) =>
        out.push({ id: i.id, group: 'Invoices', title: i.referenceNumber, subtitle: `${i.billedToName} • ${i.status}`, path: `/invoices`, icon: Receipt })
      );

    data.corporates
      .filter((c) => match(c.companyName) || match(c.code))
      .slice(0, 3)
      .forEach((c) =>
        out.push({ id: c.id, group: 'Corporate Accounts', title: c.companyName, subtitle: c.code, path: `/corporate`, icon: Briefcase })
      );

    data.groups
      .filter((g) => match(g.groupName) || match(g.referenceNumber))
      .slice(0, 3)
      .forEach((g) =>
        out.push({ id: g.id, group: 'Group Bookings', title: g.groupName, subtitle: g.referenceNumber, path: `/groups`, icon: UsersRound })
      );

    data.maintenance
      .filter((m) => match(m.referenceNumber) || match(m.title) || match(m.roomNumber))
      .slice(0, 3)
      .forEach((m) =>
        out.push({ id: m.id, group: 'Maintenance', title: m.referenceNumber, subtitle: m.title, path: `/maintenance`, icon: Wrench })
      );

    data.inventory
      .filter((it) => match(it.name) || match(it.code))
      .slice(0, 3)
      .forEach((it) =>
        out.push({ id: it.id, group: 'Inventory', title: it.name, subtitle: `${it.code} • Qty ${it.quantity} ${it.unit}`, path: `/inventory`, icon: Package })
      );

    return out;
  }, [data, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, SearchResult[]>();
    for (const r of results) {
      const list = map.get(r.group) ?? [];
      list.push(r);
      map.set(r.group, list);
    }
    return Array.from(map.entries());
  }, [results]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent size="md" className="p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-4 pb-3 border-b border-border">
          <DialogTitle className="text-[15px] flex items-center gap-2">
            <Search className="h-4 w-4 text-primary" />
            Global Search
          </DialogTitle>
        </DialogHeader>
        <div className="p-3 border-b border-border bg-surface-secondary/40">
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guests, reservations, rooms, folios, invoices, inventory…"
          />
        </div>
        <div className="max-h-[420px] overflow-y-auto p-2">
          {grouped.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-muted-foreground">
              No matching records found for “{query}”.
            </div>
          ) : (
            grouped.map(([group, items]) => (
              <div key={group} className="mb-3 last:mb-0">
                <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={`${group}-${item.id}`}
                        type="button"
                        onClick={() => {
                          navigate(item.path);
                          setOpen(false);
                          setQuery('');
                        }}
                        className="w-full flex items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-surface-secondary transition-colors"
                      >
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-medium text-foreground truncate">{item.title}</div>
                          <div className="text-[11.5px] text-muted-foreground truncate">{item.subtitle}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground flex items-center justify-between bg-surface-secondary/30">
          <span>Press Esc to close</span>
          <span className="font-mono">Ctrl+K / Cmd+K</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
