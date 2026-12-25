import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/FormControls';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { useUIStore } from '@/stores/uiStore';
import type { ModuleKey } from '@/types/permissions';

interface SearchResultItem {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  route: string;
  module: ModuleKey;
}

export const GlobalSearch: React.FC = () => {
  const open = useUIStore((s) => s.globalSearchOpen);
  const setOpen = useUIStore((s) => s.setGlobalSearchOpen);
  const { activeRole, settings } = useAppContext();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, setOpen]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim().toLowerCase()), 180);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    if (!debounced) {
      setResults([]);
      return;
    }

    let cancelled = false;
    const canView = (mod: ModuleKey) =>
      activeRole === 'super_admin' ||
      (settings.permissionsMatrix[activeRole]?.[mod]?.includes('view') ?? false);

    (async () => {
      const items: SearchResultItem[] = [];

      if (canView('patients')) {
        const pats = await db.patients
          .filter(
            (p) =>
              p.fullName.toLowerCase().includes(debounced) ||
              p.referenceNumber.toLowerCase().includes(debounced)
          )
          .limit(6)
          .toArray();
        pats.forEach((p) =>
          items.push({
            id: `p-${p.id}`,
            group: 'Patients',
            title: `${p.fullName} (${p.referenceNumber})`,
            subtitle: `${p.gender} • ${p.city} • ${p.status}`,
            route: `/patients/${p.id}`,
            module: 'patients',
          })
        );
      }

      if (canView('appointments')) {
        const appts = await db.appointments
          .filter((a) => a.referenceNumber.toLowerCase().includes(debounced))
          .limit(5)
          .toArray();
        appts.forEach((a) =>
          items.push({
            id: `a-${a.id}`,
            group: 'Appointments',
            title: a.referenceNumber,
            subtitle: `${a.appointmentDate} ${a.startTime} • ${a.status}`,
            route: '/appointments',
            module: 'appointments',
          })
        );
      }

      if (canView('admissions')) {
        const adms = await db.admissions
          .filter((a) => a.referenceNumber.toLowerCase().includes(debounced))
          .limit(5)
          .toArray();
        adms.forEach((a) =>
          items.push({
            id: `adm-${a.id}`,
            group: 'Admissions',
            title: a.referenceNumber,
            subtitle: `${a.admissionType} • ${a.status}`,
            route: `/admissions/${a.id}`,
            module: 'admissions',
          })
        );
      }

      if (canView('doctors')) {
        const docs = await db.doctors
          .filter(
            (d) =>
              d.name.toLowerCase().includes(debounced) ||
              d.code.toLowerCase().includes(debounced)
          )
          .limit(5)
          .toArray();
        docs.forEach((d) =>
          items.push({
            id: `doc-${d.id}`,
            group: 'Doctors',
            title: d.name,
            subtitle: `${d.specialization} • ${d.consultingRoom}`,
            route: `/doctors/${d.id}`,
            module: 'doctors',
          })
        );
      }

      if (canView('billing')) {
        const invs = await db.invoices
          .filter((i) => i.referenceNumber.toLowerCase().includes(debounced))
          .limit(5)
          .toArray();
        invs.forEach((i) =>
          items.push({
            id: `inv-${i.id}`,
            group: 'Invoices',
            title: i.referenceNumber,
            subtitle: `Date ${i.invoiceDate} • ${i.status}`,
            route: `/billing/${i.id}`,
            module: 'billing',
          })
        );
      }

      if (canView('pharmacy')) {
        const meds = await db.inventoryItems
          .filter(
            (m) =>
              m.kind === 'Medicine' &&
              (m.name.toLowerCase().includes(debounced) ||
                m.sku.toLowerCase().includes(debounced))
          )
          .limit(5)
          .toArray();
        meds.forEach((m) =>
          items.push({
            id: `med-${m.id}`,
            group: 'Medicines',
            title: `${m.name} (${m.sku})`,
            subtitle: `Available: ${m.availableQuantity} ${m.unit}`,
            route: '/pharmacy/inventory',
            module: 'pharmacy',
          })
        );
      }

      if (canView('laboratory')) {
        const labs = await db.labRequests
          .filter(
            (l) =>
              l.referenceNumber.toLowerCase().includes(debounced) ||
              l.sampleId.toLowerCase().includes(debounced)
          )
          .limit(5)
          .toArray();
        labs.forEach((l) =>
          items.push({
            id: `lab-${l.id}`,
            group: 'Lab Requests',
            title: `${l.referenceNumber} (${l.sampleId})`,
            subtitle: `${l.requestDate} • ${l.status}`,
            route: '/laboratory',
            module: 'laboratory',
          })
        );
      }

      if (canView('employees')) {
        const emps = await db.employees
          .filter(
            (e) =>
              e.name.toLowerCase().includes(debounced) ||
              e.referenceNumber.toLowerCase().includes(debounced)
          )
          .limit(5)
          .toArray();
        emps.forEach((e) =>
          items.push({
            id: `emp-${e.id}`,
            group: 'Employees',
            title: `${e.name} (${e.referenceNumber})`,
            subtitle: `${e.designation} • ${e.staffCategory}`,
            route: '/employees',
            module: 'employees',
          })
        );
      }

      if (!cancelled) setResults(items);
    })();

    return () => {
      cancelled = true;
    };
  }, [debounced, open, activeRole, settings.permissionsMatrix]);

  const grouped = useMemo(() => {
    const map = new Map<string, SearchResultItem[]>();
    for (const r of results) {
      const list = map.get(r.group) ?? [];
      list.push(r);
      map.set(r.group, list);
    }
    return Array.from(map.entries());
  }, [results]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>Global Record Search</DialogTitle>
        </DialogHeader>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patient name, UHID, appointment, IPD, doctor, invoice, medicine, lab, employee..."
            className="pl-9"
          />
        </div>
        <div className="mt-3 max-h-[55vh] overflow-y-auto space-y-3">
          {!debounced && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Type to search across permitted fictional hospital records. Shortcut: Ctrl+K / Cmd+K.
            </p>
          )}
          {debounced && grouped.length === 0 && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No permitted records matched "{query}".
            </p>
          )}
          {grouped.map(([group, list]) => (
            <div key={group}>
              <p className="mb-1 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group}
              </p>
              <div className="divide-y divide-border rounded-lg border border-border">
                {list.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setQuery('');
                      navigate(item.route);
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-surface transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{item.subtitle}</p>
                    </div>
                    <span className="ml-2 text-[11px] text-primary shrink-0">Open</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
