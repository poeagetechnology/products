import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { StatusBadge } from '@/components/common/StatusBadge';

interface SearchResult {
  group: string;
  id: string;
  title: string;
  subtitle: string;
  status?: string;
  path: string;
}

export function GlobalSearch() {
  const open = useAppStore((s) => s.searchOpen);
  const setOpen = useAppStore((s) => s.setSearchOpen);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim().toLowerCase();
    if (!q) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      const found: SearchResult[] = [];
      const [customers, products, materials, sos, pos, jcs, machines, batches, ncrs, pOs, suppliers, invoices, emps] =
        await Promise.all([
          db.customers.toArray(),
          db.products.toArray(),
          db.materials.toArray(),
          db.salesOrders.toArray(),
          db.productionOrders.toArray(),
          db.jobCards.toArray(),
          db.machines.toArray(),
          db.batches.toArray(),
          db.ncrs.toArray(),
          db.purchaseOrders.toArray(),
          db.suppliers.toArray(),
          db.invoices.toArray(),
          db.employees.toArray(),
        ]);

      for (const c of customers) {
        if (c.companyName.toLowerCase().includes(q) || c.customerCode.toLowerCase().includes(q)) {
          found.push({ group: 'Customers', id: c.id, title: c.companyName, subtitle: c.customerCode, status: c.status, path: `/customers/${c.id}` });
        }
      }
      for (const p of products) {
        if (p.name.toLowerCase().includes(q) || p.productCode.toLowerCase().includes(q)) {
          found.push({ group: 'Products', id: p.id, title: p.name, subtitle: p.productCode, status: p.active ? 'Active' : 'Inactive', path: '/products' });
        }
      }
      for (const m of materials) {
        if (m.name.toLowerCase().includes(q) || m.materialCode.toLowerCase().includes(q)) {
          found.push({ group: 'Materials', id: m.id, title: m.name, subtitle: m.materialCode, status: m.category, path: '/materials' });
        }
      }
      for (const s of sos) {
        if (s.orderNumber.toLowerCase().includes(q) || s.customerPoRef.toLowerCase().includes(q)) {
          found.push({ group: 'Sales Orders', id: s.id, title: s.orderNumber, subtitle: `PO Ref: ${s.customerPoRef}`, status: s.status, path: '/sales-orders' });
        }
      }
      for (const po of pos) {
        if (po.orderNumber.toLowerCase().includes(q) || (po.batchNumber ?? '').toLowerCase().includes(q)) {
          found.push({ group: 'Production Orders', id: po.id, title: po.orderNumber, subtitle: `Batch: ${po.batchNumber ?? '—'}`, status: po.status, path: `/production-orders/${po.id}` });
        }
      }
      for (const jc of jcs) {
        if (jc.jobCardNumber.toLowerCase().includes(q) || jc.operationName.toLowerCase().includes(q)) {
          found.push({ group: 'Job Cards', id: jc.id, title: jc.jobCardNumber, subtitle: jc.operationName, status: jc.status, path: '/job-cards' });
        }
      }
      for (const mc of machines) {
        if (mc.name.toLowerCase().includes(q) || mc.machineCode.toLowerCase().includes(q)) {
          found.push({ group: 'Machines', id: mc.id, title: mc.name, subtitle: mc.machineCode, status: mc.status, path: '/machines' });
        }
      }
      for (const b of batches) {
        if (b.batchNumber.toLowerCase().includes(q) || b.itemName.toLowerCase().includes(q)) {
          found.push({ group: 'Batches', id: b.id, title: b.batchNumber, subtitle: b.itemName, status: b.qualityStatus, path: '/traceability' });
        }
      }
      for (const n of ncrs) {
        if (n.ncrNumber.toLowerCase().includes(q) || n.recordedIssue.toLowerCase().includes(q)) {
          found.push({ group: 'NCR Records', id: n.id, title: n.ncrNumber, subtitle: n.itemName, status: n.status, path: '/quality/ncr' });
        }
      }
      for (const p of pOs) {
        if (p.poNumber.toLowerCase().includes(q)) {
          found.push({ group: 'Purchase Orders', id: p.id, title: p.poNumber, subtitle: p.orderDate, status: p.status, path: '/purchase-orders' });
        }
      }
      for (const sup of suppliers) {
        if (sup.name.toLowerCase().includes(q) || sup.supplierCode.toLowerCase().includes(q)) {
          found.push({ group: 'Suppliers', id: sup.id, title: sup.name, subtitle: sup.supplierCode, status: sup.status, path: '/suppliers' });
        }
      }
      for (const inv of invoices) {
        if (inv.invoiceNumber.toLowerCase().includes(q)) {
          found.push({ group: 'Invoices', id: inv.id, title: inv.invoiceNumber, subtitle: inv.invoiceDate, status: inv.status, path: '/invoices' });
        }
      }
      for (const e of emps) {
        if (e.name.toLowerCase().includes(q) || e.empCode.toLowerCase().includes(q)) {
          found.push({ group: 'Employees', id: e.id, title: e.name, subtitle: `${e.empCode} • ${e.designation}`, status: e.status, path: '/employees' });
        }
      }

      setResults(found.slice(0, 30));
      setLoading(false);
    }, 180);

    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    (acc[r.group] ??= []).push(r);
    return acc;
  }, {});

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 pt-16 px-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Global Search"
    >
      <div className="w-full max-w-xl rounded-lg border border-border bg-card shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search orders, products, materials, machines, batches, NCRs, invoices..."
            className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {!query.trim() ? (
            <div className="px-3 py-8 text-center text-xs text-muted-foreground">
              Type a keyword, code (e.g. <span className="font-mono">POEAGE-PRO</span>, <span className="font-mono">FG-IMB</span>, <span className="font-mono">LOT-RM</span>), or company name.
            </div>
          ) : loading ? (
            <div className="px-3 py-6 text-center text-xs text-muted-foreground">Searching local records...</div>
          ) : results.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-muted-foreground">No records matched "{query}".</div>
          ) : (
            Object.entries(grouped).map(([group, items]) => (
              <div key={group} className="mb-2">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group}
                </div>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setQuery('');
                      navigate(item.path);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left hover:bg-secondary transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-foreground truncate">{item.title}</div>
                      <div className="text-[11px] text-muted-foreground font-mono truncate">{item.subtitle}</div>
                    </div>
                    {item.status && <StatusBadge status={item.status} />}
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border bg-secondary/40 px-3 py-1.5 text-[10px] text-muted-foreground">
          <span>Indexed local browser query</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
}
