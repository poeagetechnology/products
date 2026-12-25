import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Grid, List, Search, Star } from 'lucide-react';
import { db } from '@/database/db';
import { Badge, Button, Card, Input, PageHeader, Select } from '@/components/ui/primitives';
import { formatNumber } from '@/utils/format';

export const ProjectPortfolioPage: React.FC = () => {
  const navigate = useNavigate();
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [favOnly, setFavOnly] = useState(false);

  const types = useMemo(
    () => Array.from(new Set(projects.map((p) => p.buildingType))),
    [projects],
  );

  const filtered = useMemo(
    () =>
      projects.filter((p) => {
        if (favOnly && !p.isFavourite) return false;
        if (typeFilter !== 'ALL' && p.buildingType !== typeFilter) return false;
        if (
          search &&
          !p.name.toLowerCase().includes(search.toLowerCase()) &&
          !p.city.toLowerCase().includes(search.toLowerCase()) &&
          !p.clientName.toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [projects, favOnly, typeFilter, search],
  );

  async function toggleFavourite(id: string, current?: boolean) {
    await db.projects.update(id, { isFavourite: !current });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Architectural Project Portfolio"
        subtitle="Internal visual portfolio of active and completed studio appointments."
        badge={`${filtered.length} Projects`}
        actions={
          <div className="flex items-center gap-1.5">
            <Button
              variant={favOnly ? 'accent' : 'outline'}
              size="sm"
              onClick={() => setFavOnly(!favOnly)}
            >
              <Star className="h-3.5 w-3.5" /> Favourites
            </Button>
            <Button variant={view === 'grid' ? 'primary' : 'outline'} size="icon" onClick={() => setView('grid')}>
              <Grid className="h-4 w-4" />
            </Button>
            <Button variant={view === 'list' ? 'primary' : 'outline'} size="icon" onClick={() => setView('list')}>
              <List className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      <Card className="p-3 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-3.5 w-3.5 text-[var(--text-secondary)] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by project, client, or location..."
            className="pl-8 h-8 text-xs"
          />
        </div>
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="h-8 text-xs w-48">
          <option value="ALL">All Building Types</option>
          {types.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </Select>
      </Card>

      {view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((p) => (
            <Card
              key={p.id}
              onClick={() => navigate(`/projects/${p.id}`)}
              className="overflow-hidden cursor-pointer hover:shadow-lg transition-all group"
            >
              <div className="relative h-40 overflow-hidden bg-[#172b3d]">
                <img
                  src={p.coverImage}
                  alt={p.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavourite(p.id, p.isFavourite);
                  }}
                  className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/45 flex items-center justify-center text-white hover:bg-black/70 cursor-pointer"
                  aria-label="Toggle favourite"
                >
                  <Star className={`h-3.5 w-3.5 ${p.isFavourite ? 'fill-amber-400 text-amber-400' : ''}`} />
                </button>
                <div className="absolute top-2 left-2">
                  <Badge variant="navy">{p.projectCode}</Badge>
                </div>
                <div className="absolute bottom-2 left-2">
                  <Badge variant="status">{p.currentStage}</Badge>
                </div>
              </div>
              <div className="p-3.5 space-y-2">
                <div>
                  <h3 className="text-sm font-semibold truncate">{p.name}</h3>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {p.buildingType} · {p.city}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-[var(--border)]">
                  <div>
                    <span className="text-[var(--text-secondary)] block">Plot Area</span>
                    <span className="font-mono-tech font-medium">{formatNumber(p.plotArea)} sf</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)] block">Built-up</span>
                    <span className="font-mono-tech font-medium">{formatNumber(p.proposedBuiltUpArea)} sf</span>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[var(--text-secondary)] truncate">{p.projectArchitectName}</span>
                    <span className="font-mono-tech font-semibold">{p.designProgress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                    <div className="h-full bg-[#b85c38]" style={{ width: `${p.designProgress}%` }} />
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="divide-y divide-[var(--border)]">
          {filtered.map((p) => (
            <div
              key={p.id}
              onClick={() => navigate(`/projects/${p.id}`)}
              className="p-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[var(--surface-alt)]/60"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img src={p.coverImage} alt={p.name} className="h-12 w-20 object-cover rounded border border-[var(--border)] shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{p.name}</div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">
                    {p.projectCode} · {p.clientName} · {p.city} · {p.buildingType}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Badge variant="status">{p.currentStage}</Badge>
                <span className="font-mono-tech text-xs font-semibold w-10 text-right">{p.designProgress}%</span>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
};
