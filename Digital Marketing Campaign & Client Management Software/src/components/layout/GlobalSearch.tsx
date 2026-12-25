import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { Search, ArrowRight } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { db } from '@/database/db';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  path: string;
}

export function GlobalSearch() {
  const open = useAppStore((s) => s.searchOpen);
  const setOpen = useAppStore((s) => s.setSearchOpen);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);

  // Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim().toLowerCase();
    const timer = setTimeout(async () => {
      if (!trimmed) {
        setResults([
          { id: 'q1', group: 'Quick Jump', title: 'Agency Growth Overview', subtitle: '/dashboard', path: '/dashboard' },
          { id: 'q2', group: 'Quick Jump', title: 'Client Portfolio', subtitle: '/clients', path: '/clients' },
          { id: 'q3', group: 'Quick Jump', title: 'Campaigns', subtitle: '/campaigns', path: '/campaigns' },
          { id: 'q4', group: 'Quick Jump', title: 'Content Calendar', subtitle: '/content-calendar', path: '/content-calendar' },
          { id: 'q5', group: 'Quick Jump', title: 'Monthly Deliverables', subtitle: '/monthly-deliverables', path: '/monthly-deliverables' },
          { id: 'q6', group: 'Quick Jump', title: 'Client Profitability', subtitle: '/profitability', path: '/profitability' },
        ]);
        return;
      }

      const [clients, leads, campaigns, deliverables, invoices, employees] = await Promise.all([
        db.clients.toArray(),
        db.leads.toArray(),
        db.campaigns.toArray(),
        db.creativeDeliverables.toArray(),
        db.invoices.toArray(),
        db.employees.toArray(),
      ]);

      const out: SearchResult[] = [];
      for (const c of clients) {
        if (c.businessName.toLowerCase().includes(trimmed) || c.ref.toLowerCase().includes(trimmed) || c.city.toLowerCase().includes(trimmed)) {
          out.push({ id: c.id, group: 'Clients', title: c.businessName, subtitle: `${c.ref} • ${c.city}`, path: `/clients/${c.id}` });
        }
      }
      for (const l of leads) {
        if (l.businessName.toLowerCase().includes(trimmed) || l.ref.toLowerCase().includes(trimmed)) {
          out.push({ id: l.id, group: 'Leads', title: l.businessName, subtitle: `${l.ref} • ${l.status}`, path: '/leads' });
        }
      }
      for (const cam of campaigns) {
        if (cam.name.toLowerCase().includes(trimmed) || cam.ref.toLowerCase().includes(trimmed)) {
          out.push({ id: cam.id, group: 'Campaigns', title: cam.name, subtitle: `${cam.ref} • ${cam.channel}`, path: `/campaigns/${cam.id}` });
        }
      }
      for (const d of deliverables) {
        if (d.title.toLowerCase().includes(trimmed) || d.ref.toLowerCase().includes(trimmed)) {
          out.push({ id: d.id, group: 'Creatives', title: d.title, subtitle: `${d.ref} • ${d.kind} (${d.status})`, path: '/design-production' });
        }
      }
      for (const inv of invoices) {
        if (inv.ref.toLowerCase().includes(trimmed)) {
          out.push({ id: inv.id, group: 'Invoices', title: inv.ref, subtitle: `${inv.billingPeriod} • ${inv.status}`, path: '/invoices' });
        }
      }
      for (const emp of employees) {
        if (emp.name.toLowerCase().includes(trimmed) || emp.designation.toLowerCase().includes(trimmed)) {
          out.push({ id: emp.id, group: 'Team', title: emp.name, subtitle: emp.designation, path: '/team' });
        }
      }
      setResults(out.slice(0, 20));
    }, 120);

    return () => clearTimeout(timer);
  }, [query, open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed left-1/2 top-[15%] z-50 w-[92vw] max-w-xl -translate-x-1/2 rounded-xl border border-border bg-card shadow-2xl overflow-hidden focus:outline-none">
          <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clients, leads, campaigns, creatives, invoices..."
              className="flex-1 bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <Dialog.Close className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
              ESC
            </Dialog.Close>
          </div>
          <div className="max-h-[380px] overflow-y-auto p-2">
            {results.length === 0 ? (
              <div className="py-10 text-center text-[13px] text-muted-foreground">
                No matching records for "{query}".
              </div>
            ) : (
              results.map((r) => (
                <button
                  key={`${r.group}-${r.id}`}
                  type="button"
                  onClick={() => {
                    navigate(r.path);
                    setOpen(false);
                    setQuery('');
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-secondary transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-foreground truncate">{r.title}</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {r.group} • {r.subtitle}
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                </button>
              ))
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
