import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import type { CastingStage } from '@/database/schema';
import { Card, CardContent, CardHeader, CardTitle, Button, Select, Badge } from '@/components/ui/primitives';
import { PageHeader, SimpleDataTable, StatusBadge } from '@/components/shared/Common';
import { formatCompactCurrency, formatDate } from '@/lib/utils';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const STAGES: CastingStage[] = [
  'Received',
  'Under Review',
  'Audition Requested — Demo',
  'Audition Scheduled',
  'Audition Completed',
  'Shortlisted',
  'Final Review',
  'Selected — Demo',
  'Reserve',
  'Not Selected',
];

export function CastingPipelinePage() {
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const applications = useLiveQuery(() => db.applications.toArray(), []) || [];
  const artists = useLiveQuery(() => db.artists.toArray(), []) || [];
  const characters = useLiveQuery(() => db.characters.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];

  const filtered = applications.filter((a) => activeProjectId === 'all' || a.projectId === activeProjectId);

  const moveStage = async (appId: string, nextStage: CastingStage) => {
    const app = await db.applications.get(appId);
    if (!app) return;
    await db.applications.update(appId, {
      stage: nextStage,
      history: [...app.history, { date: new Date().toISOString().slice(0, 10), stage: nextStage, note: 'Manual pipeline transition' }],
    });
    await logActivity('Casting', 'Stage Updated', app.ref, `Moved application to "${nextStage}"`);
    toast.success(`Moved ${app.ref} to ${nextStage}.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interactive Casting Pipeline"
        subtitle="Kanban workflow for manual, role-relevant casting progression. Use accessible arrows or drag-and-drop."
      />

      <div className="overflow-x-auto pb-4">
        <div className="flex gap-3 min-w-max">
          {STAGES.map((stage, sIdx) => {
            const items = filtered.filter((a) => a.stage === stage);
            return (
              <div
                key={stage}
                className="w-[248px] shrink-0 rounded-[11px] border border-border bg-secondary/25 flex flex-col max-h-[70vh]"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const id = e.dataTransfer.getData('text/plain');
                  if (id) moveStage(id, stage);
                }}
              >
                <div className="px-3 py-2.5 border-b border-border/70 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold truncate">{stage}</span>
                  <Badge tone="neutral">{items.length}</Badge>
                </div>
                <div className="p-2 space-y-2 overflow-y-auto flex-1">
                  {items.slice(0, 20).map((app) => {
                    const art = artists.find((a) => a.id === app.artistId);
                    const ch = characters.find((c) => c.id === app.characterId);
                    const proj = projects.find((p) => p.id === app.projectId);
                    return (
                      <div
                        key={app.id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', app.id)}
                        className="rounded-lg border border-border bg-card p-2.5 shadow-sm cursor-grab active:cursor-grabbing hover:border-primary/40 space-y-1.5"
                      >
                        <div className="flex items-center gap-2">
                          {art && <img src={art.avatarUrl} alt={art.name} className="h-8 w-8 rounded-full object-cover shrink-0 border border-border" />}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{art?.name || 'Artist'}</div>
                            <div className="text-[10px] font-mono text-gold truncate">{ch?.name || app.ref}</div>
                          </div>
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate">{proj?.title}</div>
                        <div className="flex items-center justify-between pt-1 border-t border-border/50">
                          <span className="text-[10px] text-muted-foreground">{art?.availability}</span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={sIdx === 0}
                              onClick={() => moveStage(app.id, STAGES[sIdx - 1])}
                              className="rounded p-0.5 hover:bg-accent disabled:opacity-30"
                              title="Move to previous stage"
                              aria-label="Previous stage"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={sIdx === STAGES.length - 1}
                              onClick={() => moveStage(app.id, STAGES[sIdx + 1])}
                              className="rounded p-0.5 hover:bg-accent disabled:opacity-30"
                              title="Move to next stage"
                              aria-label="Next stage"
                            >
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {items.length > 20 && (
                    <div className="text-[10px] text-center text-muted-foreground py-1">+{items.length - 20} more records</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CastingCallsPage() {
  const calls = useLiveQuery(() => db.castingCalls.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const characters = useLiveQuery(() => db.characters.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Casting Calls" subtitle="Internal demonstration casting call records linked to fictional roles and characters." />
      <SimpleDataTable
        rows={calls}
        exportTitle="Casting Calls Register"
        exportFilename="poeage-casting-calls"
        searchFn={(r, q) => `${r.ref} ${r.roleCategory} ${r.castingDirector} ${r.status}`.toLowerCase().includes(q)}
        columns={[
          { key: 'ref', label: 'Ref', render: (c) => <span className="font-mono text-gold">{c.ref}</span>, exportValue: (c) => c.ref },
          { key: 'proj', label: 'Project', render: (c) => projects.find((p) => p.id === c.projectId)?.title || '—', exportValue: (c) => projects.find((p) => p.id === c.projectId)?.title || '' },
          { key: 'char', label: 'Character', render: (c) => characters.find((ch) => ch.id === c.characterId)?.name || '—', exportValue: (c) => characters.find((ch) => ch.id === c.characterId)?.name || '' },
          { key: 'cat', label: 'Role Category', render: (c) => c.roleCategory, exportValue: (c) => c.roleCategory },
          { key: 'deadline', label: 'Deadline', render: (c) => formatDate(c.applicationDeadline), exportValue: (c) => c.applicationDeadline },
          { key: 'fee', label: 'Demo Fee', render: (c) => formatCompactCurrency(c.feeAmount), exportValue: (c) => c.feeAmount },
          { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} />, exportValue: (c) => c.status },
        ]}
      />
    </div>
  );
}

export function ApplicationsPage() {
  const apps = useLiveQuery(() => db.applications.toArray(), []) || [];
  const artists = useLiveQuery(() => db.artists.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const characters = useLiveQuery(() => db.characters.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Casting Applications" subtitle="All demonstration artist submissions with duplicate-application protection and review history." />
      <SimpleDataTable
        rows={apps}
        exportTitle="Casting Applications"
        exportFilename="poeage-casting-applications"
        searchFn={(r, q) => `${r.ref} ${r.stage} ${artists.find((a) => a.id === r.artistId)?.name || ''}`.toLowerCase().includes(q)}
        columns={[
          { key: 'ref', label: 'Ref', render: (a) => <span className="font-mono text-gold">{a.ref}</span>, exportValue: (a) => a.ref },
          { key: 'artist', label: 'Artist', render: (a) => artists.find((x) => x.id === a.artistId)?.name || '—', exportValue: (a) => artists.find((x) => x.id === a.artistId)?.name || '' },
          { key: 'proj', label: 'Project', render: (a) => projects.find((x) => x.id === a.projectId)?.title || '—', exportValue: (a) => projects.find((x) => x.id === a.projectId)?.title || '' },
          { key: 'char', label: 'Character', render: (a) => characters.find((x) => x.id === a.characterId)?.name || '—', exportValue: (a) => characters.find((x) => x.id === a.characterId)?.name || '' },
          { key: 'date', label: 'Applied', render: (a) => formatDate(a.appliedDate), exportValue: (a) => a.appliedDate },
          { key: 'stage', label: 'Casting Stage', render: (a) => <StatusBadge status={a.stage} />, exportValue: (a) => a.stage },
        ]}
      />
    </div>
  );
}

export function AuditionsPage() {
  const auditions = useLiveQuery(() => db.auditions.toArray(), []) || [];
  const artists = useLiveQuery(() => db.artists.toArray(), []) || [];
  const characters = useLiveQuery(() => db.characters.toArray(), []) || [];
  const [filter, setFilter] = useState('all');
  const filtered = auditions.filter((a) => filter === 'all' || a.status === filter);

  return (
    <div className="space-y-5">
      <PageHeader title="Audition Management" subtitle="Audition schedules, manual reviewer observations, and status tracking." />
      <Select className="w-52 h-8 text-xs" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="all">All Audition Statuses</option>
        {['Scheduled', 'Checked In', 'Recorded Complete', 'Review Pending', 'Reviewed', 'Shortlisted', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
      </Select>
      <SimpleDataTable
        rows={filtered}
        exportTitle="Audition Schedule"
        exportFilename="poeage-auditions"
        searchFn={(r, q) => `${r.ref} ${r.reviewer} ${artists.find((a) => a.id === r.artistId)?.name || ''}`.toLowerCase().includes(q)}
        columns={[
          { key: 'ref', label: 'Ref', render: (a) => <span className="font-mono text-gold">{a.ref}</span>, exportValue: (a) => a.ref },
          { key: 'artist', label: 'Artist', render: (a) => artists.find((x) => x.id === a.artistId)?.name || '—', exportValue: (a) => artists.find((x) => x.id === a.artistId)?.name || '' },
          { key: 'char', label: 'Character', render: (a) => characters.find((x) => x.id === a.characterId)?.name || '—', exportValue: (a) => characters.find((x) => x.id === a.characterId)?.name || '' },
          { key: 'date', label: 'Date / Time', render: (a) => `${formatDate(a.date)} ${a.startTime}`, exportValue: (a) => `${a.date} ${a.startTime}` },
          { key: 'mode', label: 'Location / Mode', render: (a) => a.modeOrLocation, exportValue: (a) => a.modeOrLocation },
          { key: 'rev', label: 'Reviewer', render: (a) => a.reviewer, exportValue: (a) => a.reviewer },
          { key: 'rating', label: 'Manual Rating', render: (a) => (a.rating ? `${a.rating} / 5` : '—'), exportValue: (a) => a.rating ?? '' },
          { key: 'status', label: 'Status', render: (a) => <StatusBadge status={a.status} />, exportValue: (a) => a.status },
        ]}
      />
    </div>
  );
}

export function EngagementsPage() {
  const engagements = useLiveQuery(() => db.engagements.toArray(), []) || [];
  const artists = useLiveQuery(() => db.artists.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const characters = useLiveQuery(() => db.characters.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Artist Engagements" subtitle="Fictional engagement summaries, planned vs actual shoot days, and agreed demo fees (not legal contracts)." />
      <SimpleDataTable
        rows={engagements}
        exportTitle="Artist Engagements"
        exportFilename="poeage-artist-engagements"
        columns={[
          { key: 'ref', label: 'Ref', render: (e) => <span className="font-mono text-gold">{e.ref}</span>, exportValue: (e) => e.ref },
          { key: 'artist', label: 'Artist', render: (e) => artists.find((a) => a.id === e.artistId)?.name || '—', exportValue: (e) => artists.find((a) => a.id === e.artistId)?.name || '' },
          { key: 'proj', label: 'Project', render: (e) => projects.find((p) => p.id === e.projectId)?.title || '—', exportValue: (e) => projects.find((p) => p.id === e.projectId)?.title || '' },
          { key: 'char', label: 'Character', render: (e) => characters.find((c) => c.id === e.characterId)?.name || '—', exportValue: (e) => characters.find((c) => c.id === e.characterId)?.name || '' },
          { key: 'days', label: 'Days (Act/Plan)', render: (e) => `${e.actualShootDays}/${e.plannedShootDays}`, exportValue: (e) => `${e.actualShootDays}/${e.plannedShootDays}` },
          { key: 'fee', label: 'Total Agreed Fee', render: (e) => formatCompactCurrency(e.totalAgreedFee), exportValue: (e) => e.totalAgreedFee },
          { key: 'status', label: 'Status', render: (e) => <StatusBadge status={e.status} />, exportValue: (e) => e.status },
        ]}
      />
    </div>
  );
}

export function CharactersPage() {
  const chars = useLiveQuery(() => db.characters.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const artists = useLiveQuery(() => db.artists.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Character Breakdown & Casting" subtitle="Role requirements, playing-age ranges, languages, and assigned fictional artists." />
      <SimpleDataTable
        rows={chars}
        exportTitle="Character Breakdown"
        exportFilename="poeage-characters"
        searchFn={(r, q) => `${r.ref} ${r.name} ${r.category}`.toLowerCase().includes(q)}
        columns={[
          { key: 'ref', label: 'Ref', render: (c) => <span className="font-mono text-gold">{c.ref}</span>, exportValue: (c) => c.ref },
          { key: 'name', label: 'Character', render: (c) => <span className="font-semibold">{c.name}</span>, exportValue: (c) => c.name },
          { key: 'proj', label: 'Project', render: (c) => projects.find((p) => p.id === c.projectId)?.title || '—', exportValue: (c) => projects.find((p) => p.id === c.projectId)?.title || '' },
          { key: 'cat', label: 'Category', render: (c) => c.category, exportValue: (c) => c.category },
          { key: 'age', label: 'Playing Age', render: (c) => c.playingAgeRange, exportValue: (c) => c.playingAgeRange },
          { key: 'cast', label: 'Assigned Artist', render: (c) => artists.find((a) => a.id === c.assignedArtistId)?.name || <span className="text-warning">Open</span>, exportValue: (c) => artists.find((a) => a.id === c.assignedArtistId)?.name || 'Open' },
        ]}
      />
    </div>
  );
}

// Keep unused Card imports satisfied by re-exporting helper panel if needed
export { Card, CardContent, CardHeader, CardTitle, Button };
