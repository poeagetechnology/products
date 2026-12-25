import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, X, Users, IdCard, CalendarDays, Scissors, Package, Receipt, UserCheck } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';

interface SearchResult {
  group: string;
  label: string;
  sub: string;
  path: string;
  icon: React.ReactNode;
}

export function CommandSearch() {
  const { commandOpen, setCommandOpen } = useAppStore();
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      } else if (e.key === 'Escape' && commandOpen) {
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandOpen, setCommandOpen]);

  const data = useLiveQuery(async () => {
    if (!commandOpen) return null;
    const [customers, memberships, plans, employees, services, products, invoices, appointments] = await Promise.all([
      db.customers.limit(100).toArray(),
      db.memberships.limit(100).toArray(),
      db.membershipPlans.toArray(),
      db.employees.toArray(),
      db.services.limit(60).toArray(),
      db.products.limit(80).toArray(),
      db.invoices.limit(80).toArray(),
      db.appointments.limit(80).toArray(),
    ]);
    return { customers, memberships, plans, employees, services, products, invoices, appointments };
  }, [commandOpen]);

  const results = useMemo<SearchResult[]>(() => {
    if (!data) return [];
    const term = q.trim().toLowerCase();
    const out: SearchResult[] = [];
    const hit = (s?: string) => !term || (s || '').toLowerCase().includes(term);

    data.memberships
      .filter((m) => hit(m.refNumber) || hit(m.planSnapshotName))
      .slice(0, 5)
      .forEach((m) =>
        out.push({
          group: 'Memberships',
          label: `${m.refNumber} — ${m.planSnapshotName}`,
          sub: `Status: ${m.status} · Credits: ${m.availableCredits}`,
          path: `/memberships/${m.id}`,
          icon: <IdCard className="w-4 h-4 text-primary" />,
        }),
      );

    data.customers
      .filter((c) => hit(c.name) || hit(c.refNumber) || hit(c.city))
      .slice(0, 5)
      .forEach((c) =>
        out.push({
          group: 'Customers',
          label: `${c.name} (${c.refNumber})`,
          sub: `${c.city} · ${c.segment}`,
          path: `/customers/${c.id}`,
          icon: <Users className="w-4 h-4 text-bronze" />,
        }),
      );

    data.employees
      .filter((e) => hit(e.name) || hit(e.refNumber) || hit(e.designation))
      .slice(0, 4)
      .forEach((e) =>
        out.push({
          group: 'Employees',
          label: `${e.name} (${e.refNumber})`,
          sub: `${e.designation} · ${e.dutyStatus}`,
          path: '/staff',
          icon: <UserCheck className="w-4 h-4 text-info" />,
        }),
      );

    data.services
      .filter((s) => hit(s.name) || hit(s.category))
      .slice(0, 4)
      .forEach((s) =>
        out.push({
          group: 'Services',
          label: s.name,
          sub: `${s.category} · ${s.durationMinutes} min`,
          path: '/services',
          icon: <Scissors className="w-4 h-4 text-primary" />,
        }),
      );

    data.products
      .filter((p) => hit(p.name) || hit(p.sku))
      .slice(0, 4)
      .forEach((p) =>
        out.push({
          group: 'Products',
          label: `${p.name} (${p.sku})`,
          sub: `Stock: ${p.availableStock} ${p.unit}`,
          path: '/inventory/products',
          icon: <Package className="w-4 h-4 text-warning" />,
        }),
      );

    data.invoices
      .filter((i) => hit(i.refNumber) || hit(i.invoiceType))
      .slice(0, 4)
      .forEach((i) =>
        out.push({
          group: 'Invoices',
          label: `${i.refNumber} — ${i.invoiceType}`,
          sub: `Status: ${i.status}`,
          path: '/billing/invoices',
          icon: <Receipt className="w-4 h-4 text-success" />,
        }),
      );

    data.appointments
      .filter((a) => hit(a.refNumber) || hit(a.serviceName))
      .slice(0, 3)
      .forEach((a) =>
        out.push({
          group: 'Appointments',
          label: `${a.refNumber} — ${a.serviceName}`,
          sub: `${a.date} ${a.startTime} · ${a.status}`,
          path: '/appointments',
          icon: <CalendarDays className="w-4 h-4 text-info" />,
        }),
      );

    return out;
  }, [data, q]);

  if (!commandOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-16 sm:pt-24 p-4"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-card border border-border rounded-card shadow-elevated overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search members, customers, staff, services, invoices..."
            className="flex-1 bg-transparent text-sm outline-none text-foreground placeholder:text-muted-foreground"
          />
          <button
            onClick={() => setCommandOpen(false)}
            className="p-1 text-muted-foreground hover:text-foreground"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">No matching records found.</div>
          ) : (
            results.map((r, idx) => (
              <button
                key={idx}
                onClick={() => {
                  navigate(r.path);
                  setCommandOpen(false);
                  setQ('');
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-secondary text-left transition-colors"
              >
                {r.icon}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-foreground truncate">{r.label}</div>
                  <div className="text-xs text-muted-foreground truncate">{r.sub}</div>
                </div>
                <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-secondary text-muted-foreground">
                  {r.group}
                </span>
              </button>
            ))
          )}
        </div>
        <div className="px-4 py-2 border-t border-border bg-secondary/40 text-[11px] text-muted-foreground flex justify-between">
          <span>Press Esc to close</span>
          <span>Local IndexedDB search</span>
        </div>
      </div>
    </div>
  );
}
