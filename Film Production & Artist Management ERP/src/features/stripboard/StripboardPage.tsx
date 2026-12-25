import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { calculateShootDayDurationMinutes, formatEighths } from '@/domain/validators/scheduling';
import { formatDate } from '@/lib/utils';
import { Badge, Button, Select } from '@/components/ui/primitives';
import { PageHeader, StatusBadge } from '@/components/shared/Common';
import { generateBrandedPdf } from '@/lib/exporters';
import { toast } from 'sonner';
import { FileDown, Clock, AlertTriangle } from 'lucide-react';

export function StripboardPage() {
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const [localProjectId, setLocalProjectId] = useState<string>('');
  const projectId = localProjectId || (activeProjectId !== 'all' ? activeProjectId : projects[0]?.id || 'proj-1');

  const scenes = useLiveQuery(() => db.scenes.where('projectId').equals(projectId).toArray(), [projectId]) || [];
  const shootDays = useLiveQuery(() => db.shootDays.where('projectId').equals(projectId).toArray(), [projectId]) || [];
  const locations = useLiveQuery(() => db.locations.toArray(), []) || [];

  const sortedDays = [...shootDays].sort((a, b) => a.dayNumber - b.dayNumber);
  const scheduledSet = new Set(sortedDays.flatMap((sd) => sd.sceneIds));
  const unscheduled = scenes.filter((s) => !scheduledSet.has(s.id));

  const assignSceneToDay = async (sceneId: string, targetDayId: string | null) => {
    await db.transaction('rw', db.shootDays, db.scenes, async () => {
      for (const sd of sortedDays) {
        if (sd.sceneIds.includes(sceneId)) {
          await db.shootDays.update(sd.id, { sceneIds: sd.sceneIds.filter((id) => id !== sceneId) });
        }
      }
      if (targetDayId) {
        const target = await db.shootDays.get(targetDayId);
        if (target && !target.sceneIds.includes(sceneId)) {
          await db.shootDays.update(targetDayId, { sceneIds: [...target.sceneIds, sceneId] });
          await db.scenes.update(sceneId, { status: 'Scheduled' });
        }
      } else {
        await db.scenes.update(sceneId, { status: 'Not Scheduled' });
      }
    });
    await logActivity('Stripboard', 'Moved Scene', sceneId, `Reassigned scene strip on project ${projectId}`);
    toast.success('Stripboard updated.');
  };

  const stripColor = (intExt: string, dayNight: string) => {
    if (intExt === 'INT' && dayNight === 'DAY') return 'border-l-4 border-l-[#F4F3F1] bg-card';
    if (intExt === 'INT' && dayNight !== 'DAY') return 'border-l-4 border-l-[#7CA7E8] bg-card';
    if (intExt !== 'INT' && dayNight === 'DAY') return 'border-l-4 border-l-[#E9BA66] bg-card';
    return 'border-l-4 border-l-[#59C599] bg-card';
  };

  const exportStripboard = () => {
    const proj = projects.find((p) => p.id === projectId);
    generateBrandedPdf({
      title: `Production Stripboard — ${proj?.title || 'Project'}`,
      reference: `STRIP-${proj?.ref || 'DEMO'}`,
      headers: ['Shoot Day', 'Date', 'Location', 'Scenes', 'Est Duration'],
      rows: sortedDays.map((sd) => {
        const dayScenes = sd.sceneIds.map((id) => scenes.find((s) => s.id === id)).filter(Boolean) as typeof scenes;
        return [
          `Day ${sd.dayNumber}`,
          formatDate(sd.date),
          locations.find((l) => l.id === sd.locationId)?.name || '—',
          dayScenes.map((s) => `Scn ${s.sceneNumber}`).join(', ') || 'None',
          `${calculateShootDayDurationMinutes(dayScenes)} min`,
        ];
      }),
      filename: `${proj?.ref || 'project'}-stripboard`,
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interactive Production Stripboard"
        subtitle="Color-coded INT/EXT & DAY/NIGHT scene strips. Drag scenes between shoot days or use accessible dropdowns."
        actions={
          <>
            <Select className="w-56 h-8 text-xs" value={projectId} onChange={(e) => setLocalProjectId(e.target.value)}>
              {projects.slice(0, 10).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </Select>
            <Button variant="outline" size="sm" onClick={exportStripboard}><FileDown className="h-3.5 w-3.5" /> Export PDF</Button>
          </>
        }
      />

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#F4F3F1]" /> INT / DAY</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#7CA7E8]" /> INT / NIGHT</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#E9BA66]" /> EXT / DAY</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#59C599]" /> EXT / NIGHT</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Unscheduled scenes bank */}
        <div
          className="xl:col-span-3 rounded-[11px] border border-border bg-secondary/25 p-3 space-y-2 max-h-[72vh] overflow-y-auto"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const id = e.dataTransfer.getData('text/plain');
            if (id) assignSceneToDay(id, null);
          }}
        >
          <div className="flex items-center justify-between pb-1 border-b border-border/70">
            <span className="text-xs font-semibold">Unscheduled Scenes</span>
            <Badge tone="warning">{unscheduled.length}</Badge>
          </div>
          {unscheduled.length === 0 ? (
            <p className="text-[11px] text-muted-foreground py-4 text-center">All scenes assigned to shoot days.</p>
          ) : (
            unscheduled.map((s) => (
              <div
                key={s.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', s.id)}
                className={`rounded-md border border-border p-2.5 shadow-sm cursor-grab space-y-1 ${stripColor(s.intExt, s.dayNight)}`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono font-bold text-gold">Scn {s.sceneNumber}</span>
                  <span className="text-[10px] text-muted-foreground">{s.intExt}/{s.dayNight} • {formatEighths(s.pageCountEighths)} pg</span>
                </div>
                <div className="text-[11px] font-medium truncate">{s.storyLocation}</div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] text-muted-foreground">{s.estimatedMinutes}m</span>
                  <select
                    aria-label={`Assign Scene ${s.sceneNumber} to shoot day`}
                    className="h-6 rounded border border-input bg-background px-1 text-[10px]"
                    defaultValue=""
                    onChange={(e) => e.target.value && assignSceneToDay(s.id, e.target.value)}
                  >
                    <option value="">Move to Day…</option>
                    {sortedDays.map((sd) => <option key={sd.id} value={sd.id}>Day {sd.dayNumber}</option>)}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Shoot Days Columns */}
        <div className="xl:col-span-9 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {sortedDays.map((sd) => {
            const dayScenes = sd.sceneIds.map((id) => scenes.find((s) => s.id === id)).filter(Boolean) as typeof scenes;
            const totalMin = calculateShootDayDurationMinutes(dayScenes);
            const loc = locations.find((l) => l.id === sd.locationId);
            const overloaded = totalMin > 600;
            return (
              <div
                key={sd.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const id = e.dataTransfer.getData('text/plain');
                  if (id) assignSceneToDay(id, sd.id);
                }}
                className="rounded-[11px] border border-border bg-card/60 p-3 space-y-2.5 min-h-[180px]"
              >
                <div className="flex items-start justify-between gap-2 border-b border-border/70 pb-2">
                  <div>
                    <div className="font-display font-bold text-sm text-foreground">Day {sd.dayNumber} <span className="text-[10px] font-mono text-gold ml-1">{sd.ref}</span></div>
                    <div className="text-[10px] text-muted-foreground">{formatDate(sd.date)} • {loc?.name || 'Location'}</div>
                  </div>
                  <StatusBadge status={sd.status} />
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1 text-muted-foreground"><Clock className="h-3 w-3" /> {totalMin} min planned</span>
                  {overloaded && <span className="flex items-center gap-1 text-warning text-[10px]"><AlertTriangle className="h-3 w-3" /> Heavy day</span>}
                </div>

                <div className="space-y-1.5">
                  {dayScenes.length === 0 ? (
                    <div className="rounded-md border border-dashed border-border py-5 text-center text-[11px] text-muted-foreground">
                      Drop scenes here
                    </div>
                  ) : (
                    dayScenes.map((s) => (
                      <div
                        key={s.id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', s.id)}
                        className={`rounded-md border border-border p-2 shadow-sm cursor-grab space-y-1 ${stripColor(s.intExt, s.dayNight)}`}
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono font-bold text-gold">Scn {s.sceneNumber}</span>
                          <span className="text-[10px] text-muted-foreground">{s.intExt}/{s.dayNight} • {s.estimatedMinutes}m</span>
                        </div>
                        <div className="text-[11px] truncate">{s.storyLocation}</div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => assignSceneToDay(s.id, null)}
                            className="text-[10px] text-muted-foreground hover:text-destructive"
                          >
                            Unschedule
                          </button>
                        </div>
                      </div>
                    ))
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
