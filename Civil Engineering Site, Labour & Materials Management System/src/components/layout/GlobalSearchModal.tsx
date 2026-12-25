import { useLiveQuery } from 'dexie-react-hooks';
import { Building2, HardHat, Boxes, ClipboardList, ShoppingCart, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../database/db';
import { useAppStore } from '../../stores/appStore';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  path: string;
}

export function GlobalSearchModal() {
  const open = useAppStore((s) => s.globalSearchOpen);
  const setOpen = useAppStore((s) => s.setGlobalSearchOpen);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.workActivities.toArray(), []) ?? [];
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const contractors = useLiveQuery(() => db.contractors.toArray(), []) ?? [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];
    const match = (text: string) => !q || text.toLowerCase().includes(q);

    for (const s of sites) {
      if (match(`${s.code} ${s.name} ${s.city}`)) {
        out.push({ id: s.id, group: 'Sites', title: s.name, subtitle: `${s.code} · ${s.city}`, path: `/sites/${s.id}` });
      }
    }
    for (const w of workers) {
      if (match(`${w.code} ${w.name} ${w.category}`)) {
        out.push({ id: w.id, group: 'Labour', title: w.name, subtitle: `${w.code} · ${w.category}`, path: `/labour` });
      }
    }
    for (const m of materials) {
      if (match(`${m.code} ${m.name} ${m.category} ${m.brand}`)) {
        out.push({ id: m.id, group: 'Materials', title: m.name, subtitle: `${m.code} · ${m.category}`, path: `/materials` });
      }
    }
    for (const a of activities) {
      if (match(`${a.code} ${a.name} ${a.category}`)) {
        out.push({ id: a.id, group: 'Activities', title: a.name, subtitle: `${a.code} · ${a.progress}%`, path: `/planning/activities` });
      }
    }
    for (const p of pos) {
      if (match(`${p.code} ${p.status}`)) {
        out.push({ id: p.id, group: 'Purchase Orders', title: p.code, subtitle: `${p.orderedQty} ${p.unit} · ${p.status}`, path: `/procurement/purchase-orders` });
      }
    }
    for (const sup of suppliers) {
      if (match(`${sup.code} ${sup.name} ${sup.city}`)) {
        out.push({ id: sup.id, group: 'Suppliers', title: sup.name, subtitle: `${sup.code} · ${sup.category}`, path: `/procurement/suppliers` });
      }
    }
    for (const c of contractors) {
      if (match(`${c.code} ${c.name} ${c.tradeCategory}`)) {
        out.push({ id: c.id, group: 'Contractors', title: c.name, subtitle: `${c.code} · ${c.tradeCategory}`, path: `/contractors` });
      }
    }
    return out.slice(0, 24);
  }, [query, sites, workers, materials, activities, pos, suppliers, contractors]);

  if (!open) return null;

  const iconFor = (group: string) => {
    if (group === 'Sites') return <Building2 className="h-4 w-4 text-teal-600" />;
    if (group === 'Labour') return <HardHat className="h-4 w-4 text-orange-600" />;
    if (group === 'Materials') return <Boxes className="h-4 w-4 text-sky-600" />;
    if (group === 'Activities') return <ClipboardList className="h-4 w-4 text-emerald-600" />;
    return <ShoppingCart className="h-4 w-4 text-slate-500" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-16 sm:pt-24 backdrop-blur-[1px]"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-border bg-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
          <Search className="h-4 w-4 text-text-secondary shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sites, workers, materials, activities, POs, contractors..."
            className="w-full bg-transparent text-sm text-text placeholder:text-text-secondary focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded p-1 text-text-secondary hover:bg-surface-muted"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="py-8 text-center text-xs text-text-secondary">
              No records match &ldquo;{query}&rdquo;
            </p>
          ) : (
            <ul className="space-y-0.5">
              {results.map((r) => (
                <li key={`${r.group}-${r.id}`}>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(r.path);
                      setOpen(false);
                      setQuery('');
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-surface-muted transition-colors"
                  >
                    <div className="rounded-md bg-surface-muted p-1.5">{iconFor(r.group)}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-text">{r.title}</p>
                      <p className="truncate text-[11px] text-text-secondary">{r.subtitle}</p>
                    </div>
                    <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-text-secondary">
                      {r.group}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-surface-muted/40 px-3.5 py-2 text-[11px] text-text-secondary">
          <span>Tip: Press Ctrl/Cmd + K anytime</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
