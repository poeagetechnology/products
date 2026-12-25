import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Users, Tractor, ClipboardList, Receipt, FileText, Building2 } from 'lucide-react';
import { Modal } from './Modal';
import { db } from '@/database/db';

interface SearchResult {
  group: string;
  title: string;
  subtitle: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function GlobalSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const q = query.trim().toLowerCase();
      if (!q) {
        setResults([]);
        return;
      }
      const [customers, units, jobs, invoices, orders, suppliers] = await Promise.all([
        db.customers.toArray(),
        db.machineryStockUnits.toArray(),
        db.workshopJobCards.toArray(),
        db.invoices.toArray(),
        db.salesOrders.toArray(),
        db.suppliers.toArray(),
      ]);

      const found: SearchResult[] = [];
      for (const c of customers) {
        if (c.name.toLowerCase().includes(q) || c.village.toLowerCase().includes(q) || c.customerCode.toLowerCase().includes(q)) {
          found.push({ group: 'Farmers & Customers', title: `${c.customerCode} — ${c.name}`, subtitle: `${c.village}, ${c.district} · ${c.category}`, path: `/customers/${c.id}`, icon: Users });
        }
        if (found.length >= 24) break;
      }
      for (const u of units) {
        if (u.unitCode.toLowerCase().includes(q) || u.serialNumber.toLowerCase().includes(q) || (u.engineNumber ?? '').toLowerCase().includes(q) || (u.chassisNumber ?? '').toLowerCase().includes(q)) {
          found.push({ group: 'Engine & Chassis Registry', title: `${u.unitCode} — ${u.serialNumber}`, subtitle: `Engine: ${u.engineNumber ?? 'N/A'} · Chassis: ${u.chassisNumber ?? 'N/A'}`, path: `/machinery-stock/${u.id}`, icon: Tractor });
        }
      }
      for (const j of jobs) {
        if (j.jobCode.toLowerCase().includes(q) || j.reportedComplaint.toLowerCase().includes(q)) {
          found.push({ group: 'Workshop Job Cards', title: j.jobCode, subtitle: `${j.reportedComplaint} · ${j.status}`, path: `/workshop-jobs/${j.id}`, icon: ClipboardList });
        }
      }
      for (const so of orders) {
        if (so.orderCode.toLowerCase().includes(q)) {
          found.push({ group: 'Sales Orders', title: so.orderCode, subtitle: `Order Date: ${so.orderDate} · ${so.status}`, path: `/sales-orders/${so.id}`, icon: FileText });
        }
      }
      for (const inv of invoices) {
        if (inv.invoiceCode.toLowerCase().includes(q)) {
          found.push({ group: 'Invoices', title: inv.invoiceCode, subtitle: `${inv.type} · ${inv.status}`, path: '/invoices', icon: Receipt });
        }
      }
      for (const s of suppliers) {
        if (s.name.toLowerCase().includes(q) || s.supplierCode.toLowerCase().includes(q)) {
          found.push({ group: 'Suppliers', title: `${s.supplierCode} — ${s.name}`, subtitle: `${s.category} · ${s.city}`, path: '/suppliers', icon: Building2 });
        }
      }
      setResults(found.slice(0, 20));
    }, 180);
    return () => clearTimeout(timer);
  }, [query, open]);

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Global Search" description="Search farmers, villages, serial/engine/chassis numbers, job cards, sales orders & invoices (Ctrl+K)." size="md">
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type name, village, POEAGE-MCH-0001, engine number, invoice…"
            className="w-full rounded-[8px] border border-border bg-background pl-9 pr-3 py-2 text-[14px] text-foreground focus:border-primary focus:outline-none"
          />
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-border">
          {!query.trim() && (
            <p className="py-6 text-center text-[13px] text-text-muted">Start typing to search across local dealership records.</p>
          )}
          {query.trim() && results.length === 0 && (
            <p className="py-6 text-center text-[13px] text-text-muted">No matching records for "{query}".</p>
          )}
          {results.map((r, i) => {
            const Icon = r.icon;
            return (
              <button
                key={`${r.path}-${i}`}
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  navigate(r.path);
                }}
                className="w-full flex items-center gap-3 px-2.5 py-2.5 text-left hover:bg-surface-secondary rounded-[6px] transition-colors"
              >
                <div className="rounded-[6px] bg-primary/10 p-1.5 text-primary shrink-0">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-foreground truncate">{r.title}</div>
                  <div className="text-[11px] text-text-muted truncate">{r.subtitle}</div>
                </div>
                <span className="text-[10px] font-medium uppercase tracking-wide text-text-muted shrink-0">{r.group}</span>
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
