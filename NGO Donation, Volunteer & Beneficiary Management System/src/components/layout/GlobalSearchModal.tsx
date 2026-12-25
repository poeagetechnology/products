import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { ALL_NAV_ITEMS } from '@/config/navigation';

interface SearchResult {
  group: string;
  label: string;
  sublabel: string;
  route: string;
}

export function GlobalSearchModal() {
  const open = useAppStore((s) => s.globalSearchOpen);
  const setOpen = useAppStore((s) => s.setGlobalSearchOpen);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);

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
    const timer = setTimeout(async () => {
      const navHits: SearchResult[] = ALL_NAV_ITEMS.filter(
        (item) => !q || item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
      )
        .slice(0, q ? 8 : 6)
        .map((n) => ({
          group: 'Pages',
          label: n.label,
          sublabel: n.group,
          route: n.path,
        }));

      if (!q) {
        setResults(navHits);
        return;
      }

      const [donors, beneficiaries, volunteers, campaigns, programs, tasks, items] =
        await Promise.all([
          db.donors.filter((d) => !d.archived && (d.name.toLowerCase().includes(q) || d.ref.toLowerCase().includes(q) || d.email.toLowerCase().includes(q))).limit(5).toArray(),
          db.beneficiaries.filter((b) => !b.archived && (b.name.toLowerCase().includes(q) || b.ref.toLowerCase().includes(q) || b.district.toLowerCase().includes(q))).limit(5).toArray(),
          db.volunteers.filter((v) => !v.archived && (v.fullName.toLowerCase().includes(q) || v.ref.toLowerCase().includes(q))).limit(5).toArray(),
          db.campaigns.filter((c) => !c.archived && (c.name.toLowerCase().includes(q) || c.ref.toLowerCase().includes(q))).limit(5).toArray(),
          db.programs.filter((p) => !p.archived && (p.name.toLowerCase().includes(q) || p.ref.toLowerCase().includes(q))).limit(5).toArray(),
          db.tasks.filter((t) => !t.archived && (t.title.toLowerCase().includes(q) || t.ref.toLowerCase().includes(q))).limit(4).toArray(),
          db.inventoryItems.filter((i) => !i.archived && (i.name.toLowerCase().includes(q) || i.itemCode.toLowerCase().includes(q))).limit(4).toArray(),
        ]);

      const merged: SearchResult[] = [
        ...navHits,
        ...donors.map((d) => ({ group: 'Donors', label: d.name, sublabel: `${d.ref} • ${d.district}`, route: '/donors' })),
        ...beneficiaries.map((b) => ({ group: 'Beneficiaries', label: b.name, sublabel: `${b.anonymizedCode} • ${b.district}`, route: '/beneficiaries' })),
        ...volunteers.map((v) => ({ group: 'Volunteers', label: v.fullName, sublabel: `${v.ref} • ${v.category}`, route: '/volunteers' })),
        ...campaigns.map((c) => ({ group: 'Campaigns', label: c.name, sublabel: `${c.ref} • ${c.status}`, route: '/fundraising/campaigns' })),
        ...programs.map((p) => ({ group: 'Programs', label: p.name, sublabel: `${p.ref} • ${p.category}`, route: '/programs' })),
        ...tasks.map((t) => ({ group: 'Tasks', label: t.title, sublabel: `${t.ref} • ${t.status}`, route: '/organization/tasks' })),
        ...items.map((i) => ({ group: 'Inventory', label: i.name, sublabel: `${i.itemCode} • ${i.availableStock} ${i.unit}`, route: '/inventory/items' })),
      ];
      setResults(merged);
    }, 150);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-20 backdrop-blur-[1px]"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Global Search"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-secondary)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search donors, beneficiaries, volunteers, campaigns, pages..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
          <kbd className="rounded bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
            ESC
          </kbd>
        </div>
        <div className="max-h-[380px] overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--text-secondary)]">No results found.</p>
          ) : (
            results.map((r, idx) => (
              <button
                key={`${r.group}-${r.label}-${idx}`}
                type="button"
                onClick={() => {
                  navigate(r.route);
                  setOpen(false);
                }}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left transition-colors hover:bg-[var(--surface-elevated)]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#166534]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#166534] dark:bg-emerald-500/20 dark:text-emerald-300">
                      {r.group}
                    </span>
                    <span className="truncate text-sm font-medium text-[var(--text-primary)]">{r.label}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">{r.sublabel}</p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
