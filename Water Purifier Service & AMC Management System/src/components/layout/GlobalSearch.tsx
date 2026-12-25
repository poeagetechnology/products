import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { db } from '@/database/db';
import { canAccessModule } from '@/config/roles';

interface SearchResult {
  type: string;
  moduleId: string;
  title: string;
  subtitle: string;
  path: string;
  status?: string;
}

export function GlobalSearch() {
  const { globalSearchOpen, setGlobalSearchOpen, activeRole } = useUIStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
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

  useEffect(() => {
    if (!globalSearchOpen) {
      setQuery('');
      setResults([]);
      return;
    }
    const q = query.trim().toLowerCase();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [customers, leads, purifiers, requests, workOrders, amcs, invoices, products, serials, tech] =
          await Promise.all([
            db.customers.toArray(),
            db.leads.toArray(),
            db.installedPurifiers.toArray(),
            db.serviceRequests.toArray(),
            db.workOrders.toArray(),
            db.amcContracts.toArray(),
            db.invoices.toArray(),
            db.products.toArray(),
            db.serialRegistry.toArray(),
            db.staff.toArray(),
          ]);

        const out: SearchResult[] = [];
        for (const c of customers) {
          if (`${c.customerCode} ${c.name} ${c.city} ${c.phone}`.toLowerCase().includes(q)) {
            out.push({ type: 'Customer', moduleId: 'customers', title: `${c.customerCode} — ${c.name}`, subtitle: `${c.city} • ${c.category}`, path: `/customers/${c.id}`, status: c.active ? 'Active' : 'Inactive' });
          }
        }
        for (const l of leads) {
          if (`${l.leadCode} ${l.customerName} ${l.city}`.toLowerCase().includes(q)) {
            out.push({ type: 'Lead', moduleId: 'leads', title: `${l.leadCode} — ${l.customerName}`, subtitle: l.requirementCategory, path: '/leads', status: l.status });
          }
        }
        for (const p of purifiers) {
          if (`${p.assetCode} ${p.serialNumber} ${p.brand} ${p.model}`.toLowerCase().includes(q)) {
            out.push({ type: 'Purifier', moduleId: 'installed-purifiers', title: `${p.assetCode} — ${p.brand} ${p.model}`, subtitle: `SN: ${p.serialNumber}`, path: `/installed-purifiers/${p.id}`, status: p.status });
          }
        }
        for (const s of serials) {
          if (`${s.serialNumber} ${s.brand} ${s.model}`.toLowerCase().includes(q)) {
            out.push({ type: 'Serial', moduleId: 'serial-registry', title: `SN: ${s.serialNumber}`, subtitle: `${s.brand} ${s.model}`, path: '/serial-registry', status: s.status });
          }
        }
        for (const r of requests) {
          if (`${r.ticketNumber} ${r.category} ${r.reportedComplaint}`.toLowerCase().includes(q)) {
            out.push({ type: 'Service Ticket', moduleId: 'service-requests', title: `${r.ticketNumber} — ${r.category}`, subtitle: r.reportedComplaint, path: '/service-requests', status: r.status });
          }
        }
        for (const w of workOrders) {
          if (`${w.workOrderNumber} ${w.type} ${w.workScope}`.toLowerCase().includes(q)) {
            out.push({ type: 'Work Order', moduleId: 'work-orders', title: `${w.workOrderNumber} — ${w.type}`, subtitle: w.workScope, path: '/work-orders', status: w.status });
          }
        }
        for (const a of amcs) {
          if (`${a.contractNumber} ${a.planName}`.toLowerCase().includes(q)) {
            out.push({ type: 'AMC Contract', moduleId: 'amc-contracts', title: `${a.contractNumber} — ${a.planName}`, subtitle: `Expires ${a.expiryDate}`, path: `/amc-contracts/${a.id}`, status: a.status });
          }
        }
        for (const inv of invoices) {
          if (`${inv.invoiceNumber} ${inv.sourceCategory}`.toLowerCase().includes(q)) {
            out.push({ type: 'Invoice', moduleId: 'invoices', title: `${inv.invoiceNumber} — ${inv.sourceCategory}`, subtitle: `Date: ${inv.invoiceDate}`, path: '/invoices', status: inv.status });
          }
        }
        for (const pr of products) {
          if (`${pr.sku} ${pr.name} ${pr.brand} ${pr.category}`.toLowerCase().includes(q)) {
            out.push({ type: 'Product', moduleId: 'products', title: `${pr.sku} — ${pr.name}`, subtitle: pr.category, path: '/products', status: pr.status });
          }
        }
        for (const t of tech) {
          if (`${t.employeeId} ${t.name} ${t.designation}`.toLowerCase().includes(q)) {
            out.push({ type: 'Staff', moduleId: t.isTechnician ? 'technicians' : 'staff', title: `${t.employeeId} — ${t.name}`, subtitle: t.designation, path: t.isTechnician ? '/technicians' : '/staff', status: t.status });
          }
        }
        setResults(out.filter((r) => canAccessModule(activeRole, r.moduleId)).slice(0, 25));
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, globalSearchOpen, activeRole]);

  if (!globalSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-3 bg-black/50 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) setGlobalSearchOpen(false);
      }}
    >
      <div className="w-full max-w-2xl rounded-[12px] border border-border bg-card shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers, purifiers, serial numbers, tickets, AMC, invoices..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setGlobalSearchOpen(false)}
            className="h-7 w-7 rounded flex items-center justify-center text-muted-foreground hover:bg-secondary"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-border">
          {query.trim().length < 2 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Type at least 2 characters to search across all Poeage AquaCare records.
            </div>
          ) : loading ? (
            <div className="p-6 text-center text-xs text-muted-foreground">Searching IndexedDB...</div>
          ) : results.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">No matching records found for “{query}”.</div>
          ) : (
            results.map((r, idx) => (
              <button
                key={`${r.type}-${r.title}-${idx}`}
                type="button"
                onClick={() => {
                  setGlobalSearchOpen(false);
                  navigate(r.path);
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-secondary/60 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-secondary text-primary">
                      {r.type}
                    </span>
                    <span className="text-sm font-medium text-foreground truncate">{r.title}</span>
                  </div>
                  <div className="text-xs text-muted-foreground truncate mt-0.5">{r.subtitle}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
