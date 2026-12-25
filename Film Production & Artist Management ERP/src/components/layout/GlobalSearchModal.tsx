import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { Dialog, DialogContent } from '@/components/ui/primitives';
import { Search, Film, Users, Layers, Megaphone, HardHat, MapPin, Camera, Receipt } from 'lucide-react';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  to: string;
}

export function GlobalSearchModal() {
  const open = useAppStore((s) => s.searchOpen);
  const setOpen = useAppStore((s) => s.setSearchOpen);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const data = useLiveQuery(async () => {
    if (!open) return null;
    const [projects, artists, scenes, calls, crew, locations, equipment, invoices] = await Promise.all([
      db.projects.toArray(),
      db.artists.toArray(),
      db.scenes.toArray(),
      db.castingCalls.toArray(),
      db.crew.toArray(),
      db.locations.toArray(),
      db.equipment.toArray(),
      db.invoices.toArray(),
    ]);
    return { projects, artists, scenes, calls, crew, locations, equipment, invoices };
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];
    const pushIf = (ok: boolean, item: SearchResult) => {
      if (ok && out.length < 40) out.push(item);
    };

    for (const p of data.projects) {
      pushIf(!q || `${p.title} ${p.ref} ${p.genre} ${p.director}`.toLowerCase().includes(q), {
        id: `p-${p.id}`,
        group: 'Film Projects',
        title: p.title,
        subtitle: `${p.ref} • ${p.type} • ${p.status}`,
        to: `/productions/${p.id}`,
      });
    }
    if (q) {
      for (const a of data.artists) {
        pushIf(`${a.name} ${a.ref} ${a.category} ${a.city}`.toLowerCase().includes(q), {
          id: `a-${a.id}`,
          group: 'Artists',
          title: a.name,
          subtitle: `${a.ref} • ${a.category} • ${a.city}`,
          to: `/artists/${a.id}`,
        });
      }
      for (const s of data.scenes) {
        pushIf(`${s.sceneNumber} ${s.heading} ${s.storyLocation}`.toLowerCase().includes(q), {
          id: `s-${s.id}`,
          group: 'Scenes',
          title: `Scene ${s.sceneNumber} — ${s.heading}`,
          subtitle: `${s.intExt} / ${s.dayNight} • ${s.status}`,
          to: `/scenes`,
        });
      }
      for (const c of data.calls) {
        pushIf(`${c.ref} ${c.roleCategory} ${c.status}`.toLowerCase().includes(q), {
          id: `c-${c.id}`,
          group: 'Casting Calls',
          title: c.ref,
          subtitle: `${c.roleCategory} • ${c.status}`,
          to: `/casting-calls`,
        });
      }
      for (const cr of data.crew) {
        pushIf(`${cr.name} ${cr.ref} ${cr.department} ${cr.role}`.toLowerCase().includes(q), {
          id: `cr-${cr.id}`,
          group: 'Crew',
          title: cr.name,
          subtitle: `${cr.ref} • ${cr.role} (${cr.department})`,
          to: `/crew`,
        });
      }
      for (const l of data.locations) {
        pushIf(`${l.name} ${l.code} ${l.city}`.toLowerCase().includes(q), {
          id: `l-${l.id}`,
          group: 'Locations',
          title: l.name,
          subtitle: `${l.code} • ${l.city}`,
          to: `/locations`,
        });
      }
      for (const eq of data.equipment) {
        pushIf(`${eq.name} ${eq.ref} ${eq.category}`.toLowerCase().includes(q), {
          id: `eq-${eq.id}`,
          group: 'Equipment',
          title: eq.name,
          subtitle: `${eq.ref} • ${eq.category} • ${eq.status}`,
          to: `/equipment`,
        });
      }
      for (const inv of data.invoices) {
        pushIf(`${inv.ref} ${inv.clientName}`.toLowerCase().includes(q), {
          id: `inv-${inv.id}`,
          group: 'Invoices',
          title: inv.ref,
          subtitle: `${inv.clientName} • ${inv.status}`,
          to: `/invoices`,
        });
      }
    }
    return out;
  }, [data, query]);

  const iconFor = (group: string) => {
    switch (group) {
      case 'Film Projects': return <Film className="h-4 w-4 text-primary" />;
      case 'Artists': return <Users className="h-4 w-4 text-gold" />;
      case 'Scenes': return <Layers className="h-4 w-4 text-info" />;
      case 'Casting Calls': return <Megaphone className="h-4 w-4 text-warning" />;
      case 'Crew': return <HardHat className="h-4 w-4 text-success" />;
      case 'Locations': return <MapPin className="h-4 w-4 text-info" />;
      case 'Equipment': return <Camera className="h-4 w-4 text-warning" />;
      default: return <Receipt className="h-4 w-4 text-gold" />;
    }
  };

  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    (acc[r.group] ||= []).push(r);
    return acc;
  }, {});

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl p-0 overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, artists, scenes, casting calls, crew, locations, equipment..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="hidden sm:inline-block rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No matching demonstration records found.
            </div>
          ) : (
            Object.entries(grouped).map(([group, items]) => (
              <div key={group} className="mb-2">
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group}
                </div>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.to);
                      setOpen(false);
                      setQuery('');
                    }}
                    className="w-full flex items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-accent transition-colors"
                  >
                    {iconFor(item.group)}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-foreground truncate">{item.title}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{item.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
