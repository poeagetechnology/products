import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Sparkles, Building2, UserPlus, FileSpreadsheet, Package, Store, IdCard, Receipt, MapPin } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { canAccessModule } from '@/config/roles';
import { formatDate } from '@/utils/format';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  ref: string;
  context: string;
  status: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function GlobalSearchModal() {
  const { searchOpen, setSearchOpen, activeRoleId } = useAppStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      }
      if (e.key === 'Escape' && searchOpen) setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    if (!searchOpen) {
      setQuery('');
      setResults([]);
      return;
    }
    const q = query.trim().toLowerCase();
    let cancelled = false;

    const run = async () => {
      const items: SearchResult[] = [];
      if (canAccessModule(activeRoleId, 'events')) {
        const evts = await db.events.toArray();
        evts
          .filter((e) => !q || e.name.toLowerCase().includes(q) || e.refNumber.toLowerCase().includes(q) || e.city.toLowerCase().includes(q))
          .slice(0, q ? 8 : 4)
          .forEach((e) =>
            items.push({ id: e.id, group: 'Events', title: e.name, ref: e.refNumber, context: `${e.city} · ${formatDate(e.startDate)}`, status: e.status, path: `/events/${e.id}`, icon: Sparkles }),
          );
      }
      if (q && canAccessModule(activeRoleId, 'clients')) {
        const clis = await db.clients.toArray();
        clis
          .filter((c) => c.name.toLowerCase().includes(q) || c.refNumber.toLowerCase().includes(q) || c.city.toLowerCase().includes(q))
          .slice(0, 5)
          .forEach((c) =>
            items.push({ id: c.id, group: 'Clients', title: c.name, ref: c.refNumber, context: c.city, status: c.status, path: `/clients`, icon: Building2 }),
          );
      }
      if (q && canAccessModule(activeRoleId, 'leads')) {
        const lds = await db.leads.toArray();
        lds
          .filter((l) => l.eventTitle.toLowerCase().includes(q) || l.organization.toLowerCase().includes(q) || l.refNumber.toLowerCase().includes(q))
          .slice(0, 5)
          .forEach((l) =>
            items.push({ id: l.id, group: 'Enquiries', title: l.eventTitle, ref: l.refNumber, context: l.organization, status: l.status, path: `/leads`, icon: UserPlus }),
          );
      }
      if (q && canAccessModule(activeRoleId, 'quotations')) {
        const qts = await db.quotations.toArray();
        qts
          .filter((x) => x.refNumber.toLowerCase().includes(q) || x.eventTitle.toLowerCase().includes(q))
          .slice(0, 4)
          .forEach((x) =>
            items.push({ id: x.id, group: 'Quotations', title: x.eventTitle, ref: x.refNumber, context: x.eventType, status: x.status, path: `/quotations`, icon: FileSpreadsheet }),
          );
      }
      if (q && canAccessModule(activeRoleId, 'inventory')) {
        const eqs = await db.equipment.toArray();
        eqs
          .filter((x) => x.name.toLowerCase().includes(q) || x.refNumber.toLowerCase().includes(q) || x.category.toLowerCase().includes(q))
          .slice(0, 5)
          .forEach((x) =>
            items.push({ id: x.id, group: 'Equipment', title: x.name, ref: x.refNumber, context: x.category, status: x.status, path: `/inventory`, icon: Package }),
          );
      }
      if (q && canAccessModule(activeRoleId, 'vendors')) {
        const vds = await db.vendors.toArray();
        vds
          .filter((x) => x.name.toLowerCase().includes(q) || x.refNumber.toLowerCase().includes(q))
          .slice(0, 4)
          .forEach((x) =>
            items.push({ id: x.id, group: 'Vendors', title: x.name, ref: x.refNumber, context: x.city, status: x.status, path: `/vendors`, icon: Store }),
          );
      }
      if (q && canAccessModule(activeRoleId, 'venues')) {
        const vns = await db.venues.toArray();
        vns
          .filter((x) => x.name.toLowerCase().includes(q) || x.city.toLowerCase().includes(q))
          .slice(0, 4)
          .forEach((x) =>
            items.push({ id: x.id, group: 'Venues', title: x.name, ref: x.refNumber, context: x.city, status: x.status, path: `/venues`, icon: MapPin }),
          );
      }
      if (q && canAccessModule(activeRoleId, 'employees')) {
        const emps = await db.employees.toArray();
        emps
          .filter((x) => x.name.toLowerCase().includes(q) || x.designation.toLowerCase().includes(q))
          .slice(0, 4)
          .forEach((x) =>
            items.push({ id: x.id, group: 'Employees', title: x.name, ref: x.refNumber, context: x.designation, status: x.status, path: `/employees`, icon: IdCard }),
          );
      }
      if (q && canAccessModule(activeRoleId, 'invoices')) {
        const invs = await db.invoices.toArray();
        invs
          .filter((x) => x.refNumber.toLowerCase().includes(q))
          .slice(0, 4)
          .forEach((x) =>
            items.push({ id: x.id, group: 'Invoices', title: x.refNumber, ref: x.invoiceType, context: formatDate(x.dueDate), status: x.status, path: `/finance/invoices`, icon: Receipt }),
          );
      }
      if (!cancelled) setResults(items);
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [query, searchOpen, activeRoleId]);

  const grouped = useMemo(() => {
    const map: Record<string, SearchResult[]> = {};
    for (const r of results) {
      map[r.group] = map[r.group] || [];
      map[r.group].push(r);
    }
    return map;
  }, [results]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[12vh] backdrop-blur-[1px]" onClick={() => setSearchOpen(false)}>
      <div className="w-full max-w-2xl overflow-hidden rounded-card border border-border bg-card shadow-elevated" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events, clients, enquiries, equipment, vendors, invoices…"
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <kbd className="hidden rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground sm:inline">ESC</kbd>
          <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search" className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">
              {query ? `No matching records for "${query}".` : 'Start typing to search across all ERP modules.'}
            </p>
          ) : (
            Object.entries(grouped).map(([group, list]) => (
              <div key={group} className="mb-2">
                <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {group}
                </div>
                {list.map((r) => {
                  const Icon = r.icon;
                  return (
                    <button
                      key={`${group}-${r.id}`}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(r.path);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-secondary"
                    >
                      <Icon className="h-4 w-4 text-primary shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-foreground">{r.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          <span className="font-mono">{r.ref}</span> · {r.context}
                        </p>
                      </div>
                      <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{r.status}</span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
