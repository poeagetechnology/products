import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Play, CheckCircle2, Clock, FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader, SectionCard } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { btnSecondary } from '@/components/ui/Modal';
import { generateBrandedPdf } from '@/utils/export';
import type { RunOfShowSegment } from '@/types/erp';

export function RunOfShowPage() {
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const [selectedEventId, setSelectedEventId] = useState('evt-01');
  const evt = events.find((e) => e.id === selectedEventId) ?? events[0];
  const segments = useLiveQuery(
    () => (evt ? db.eventSegments.where('eventId').equals(evt.id).sortBy('sequence') : []),
    [evt?.id],
  ) ?? [];

  const updateSeg = async (seg: RunOfShowSegment, status: RunOfShowSegment['status']) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    const patch: Partial<RunOfShowSegment> = { status, updatedAt: new Date().toISOString() };
    if (status === 'In Progress') patch.actualStart = nowTime;
    if (status === 'Completed') patch.actualEnd = nowTime;
    await db.eventSegments.update(seg.id, patch);
    toast.success(`"${seg.title}" → ${status}`);
  };

  const printSheet = async () => {
    if (!evt) return;
    await generateBrandedPdf({
      title: 'Run of Show — Program Cue Sheet',
      subtitle: evt.name,
      refNumber: evt.refNumber,
      headers: ['#', 'Start', 'End', 'Dur (m)', 'Segment', 'Stage', 'Audio Cue', 'Lighting Cue', 'Status'],
      rows: segments.map((s) => [s.sequence, s.scheduledStart, s.scheduledEnd, s.plannedDurationMin, s.title, s.stage, s.audioCue || '—', s.lightingCue || '—', s.status]),
      filename: `${evt.refNumber.toLowerCase()}-run-of-show.pdf`,
    });
    toast.success('Run sheet PDF downloaded');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Run of Show"
        description="Control event-day program sequence, AV/lighting cues, and track actual vs scheduled timings."
        actions={
          <>
            <select value={evt?.id || ''} onChange={(e) => setSelectedEventId(e.target.value)} className="h-9 rounded-btn border border-border bg-card px-3 text-xs">
              {events.slice(0, 12).map((e) => <option key={e.id} value={e.id}>{e.refNumber} — {e.name}</option>)}
            </select>
            <button type="button" onClick={printSheet} className={btnSecondary}>
              <FileDown className="h-4 w-4" /> Run Sheet PDF
            </button>
          </>
        }
      />

      <SectionCard title={evt?.name || 'Program Schedule'} subtitle={`${segments.length} cues`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-border bg-secondary/60 text-left text-muted-foreground">
              <tr>
                <th className="p-2.5">#</th>
                <th className="p-2.5">Scheduled</th>
                <th className="p-2.5">Dur</th>
                <th className="p-2.5">Program Segment</th>
                <th className="p-2.5">Stage</th>
                <th className="p-2.5">Audio / Lighting Cues</th>
                <th className="p-2.5">Actual</th>
                <th className="p-2.5">Status</th>
                <th className="p-2.5">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {segments.map((s) => (
                <tr key={s.id} className={s.status === 'In Progress' ? 'bg-indigo-50/50 dark:bg-indigo-950/30' : ''}>
                  <td className="p-2.5 font-mono font-semibold">{s.sequence}</td>
                  <td className="p-2.5 tabular-nums whitespace-nowrap">{s.scheduledStart} – {s.scheduledEnd}</td>
                  <td className="p-2.5 tabular-nums">{s.plannedDurationMin}m</td>
                  <td className="p-2.5 font-medium text-foreground">{s.title}</td>
                  <td className="p-2.5">{s.stage}</td>
                  <td className="p-2.5 text-muted-foreground max-w-[220px] truncate">{s.audioCue} · {s.lightingCue}</td>
                  <td className="p-2.5 tabular-nums whitespace-nowrap">{s.actualStart || '—'} – {s.actualEnd || '—'}</td>
                  <td className="p-2.5"><StatusBadge status={s.status} /></td>
                  <td className="p-2.5">
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => updateSeg(s, 'In Progress')} title="Start" className="rounded border border-indigo-300 bg-indigo-50 p-1 text-indigo-700 hover:bg-indigo-100"><Play className="h-3 w-3" /></button>
                      <button type="button" onClick={() => updateSeg(s, 'Completed')} title="Complete" className="rounded border border-emerald-300 bg-emerald-50 p-1 text-emerald-700 hover:bg-emerald-100"><CheckCircle2 className="h-3 w-3" /></button>
                      <button type="button" onClick={() => updateSeg(s, 'Delayed')} title="Delay" className="rounded border border-amber-300 bg-amber-50 p-1 text-amber-700 hover:bg-amber-100"><Clock className="h-3 w-3" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
