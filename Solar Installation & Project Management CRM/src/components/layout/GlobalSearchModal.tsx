import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { StatusBadge } from '@/components/common/StatusBadge';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  status?: string;
  path: string;
}

export function GlobalSearchModal() {
  const { globalSearchOpen, setGlobalSearchOpen } = useAppStore();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const customers = useLiveQuery(() => (globalSearchOpen ? db.customers.toArray() : []), [globalSearchOpen]) ?? [];
  const leads = useLiveQuery(() => (globalSearchOpen ? db.leads.toArray() : []), [globalSearchOpen]) ?? [];
  const projects = useLiveQuery(() => (globalSearchOpen ? db.installationProjects.toArray() : []), [globalSearchOpen]) ?? [];
  const products = useLiveQuery(() => (globalSearchOpen ? db.products.toArray() : []), [globalSearchOpen]) ?? [];
  const serials = useLiveQuery(() => (globalSearchOpen ? db.serializedEquipment.toArray() : []), [globalSearchOpen]) ?? [];
  const invoices = useLiveQuery(() => (globalSearchOpen ? db.invoices.toArray() : []), [globalSearchOpen]) ?? [];

  useEffect(() => {
    if (!globalSearchOpen) {
      setQuery('');
      return;
    }
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGlobalSearchOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [globalSearchOpen, setGlobalSearchOpen]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];
    const match = (s?: string) => !q || (s || '').toLowerCase().includes(q);

    projects.forEach((p) => {
      if (match(p.name) || match(p.refNumber)) {
        out.push({ id: p.id, group: 'Projects', title: p.name, subtitle: `${p.refNumber} • ${p.plannedDcKwp} kWp`, status: p.status, path: `/projects/${p.id}` });
      }
    });
    customers.forEach((c) => {
      if (match(c.name) || match(c.refNumber) || match(c.city)) {
        out.push({ id: c.id, group: 'Customers', title: c.name, subtitle: `${c.refNumber} • ${c.city}`, status: c.status, path: `/customers/${c.id}` });
      }
    });
    leads.forEach((l) => {
      if (match(l.customerName) || match(l.refNumber)) {
        out.push({ id: l.id, group: 'Leads', title: l.customerName, subtitle: `${l.refNumber} • ${l.city}`, status: l.status, path: '/leads' });
      }
    });
    products.forEach((pr) => {
      if (match(pr.name) || match(pr.sku)) {
        out.push({ id: pr.id, group: 'Products', title: pr.name, subtitle: `${pr.sku} • ${pr.category}`, status: pr.status, path: '/products' });
      }
    });
    serials.slice(0, 80).forEach((s) => {
      if (match(s.serialNumber) || match(s.model)) {
        out.push({ id: s.id, group: 'Serials', title: s.serialNumber, subtitle: `Model: ${s.model}`, status: s.status, path: '/serial-numbers' });
      }
    });
    invoices.forEach((inv) => {
      if (match(inv.refNumber)) {
        out.push({ id: inv.id, group: 'Invoices', title: inv.refNumber, subtitle: `Due: ${inv.dueDate}`, status: inv.status, path: '/invoices' });
      }
    });
    return out.slice(0, 24);
  }, [query, customers, leads, projects, products, serials, invoices]);

  if (!globalSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/50 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) setGlobalSearchOpen(false);
      }}
    >
      <div className="w-full max-w-xl bg-card border rounded-lg shadow-elevated overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers, projects, leads, SKUs, serial numbers, invoices..."
            className="w-full bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground"
          />
          <kbd className="text-[10px] font-mono-tech px-1.5 py-0.5 border rounded text-muted-foreground">ESC</kbd>
        </div>
        <div className="max-h-[55vh] overflow-y-auto divide-y">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No matching records found.</div>
          ) : (
            results.map((r) => (
              <button
                key={`${r.group}-${r.id}`}
                onClick={() => {
                  navigate(r.path);
                  setGlobalSearchOpen(false);
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-secondary/60 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                      {r.group}
                    </span>
                    <span className="text-sm font-medium text-foreground truncate">{r.title}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 truncate">{r.subtitle}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {r.status && <StatusBadge status={r.status} />}
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
