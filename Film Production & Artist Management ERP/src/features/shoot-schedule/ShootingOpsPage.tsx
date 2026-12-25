import { useLiveQuery } from 'dexie-react-hooks';
import { db, logActivity } from '@/database/db';
import { formatCompactCurrency, formatDate } from '@/lib/utils';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/primitives';
import { PageHeader, SimpleDataTable, StatusBadge } from '@/components/shared/Common';
import { generateBrandedPdf } from '@/lib/exporters';
import { toast } from 'sonner';
import { FileDown, CheckCircle2 } from 'lucide-react';

export function ShootSchedulePage() {
  const shootDays = useLiveQuery(() => db.shootDays.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const locations = useLiveQuery(() => db.locations.toArray(), []) || [];

  return (
    <div className="space-y-5">
      <PageHeader title="Shooting Schedule" subtitle="All planned, active, and completed shoot days across film productions." />
      <SimpleDataTable
        rows={[...shootDays].sort((a, b) => a.date.localeCompare(b.date))}
        exportTitle="Shooting Schedule"
        exportFilename="poeage-shooting-schedule"
        searchFn={(r, q) => `${r.ref} ${r.status} ${projects.find((p) => p.id === r.projectId)?.title || ''}`.toLowerCase().includes(q)}
        columns={[
          { key: 'ref', label: 'Ref', render: (s) => <span className="font-mono text-gold">{s.ref}</span>, exportValue: (s) => s.ref },
          { key: 'proj', label: 'Project', render: (s) => projects.find((p) => p.id === s.projectId)?.title || '—', exportValue: (s) => projects.find((p) => p.id === s.projectId)?.title || '' },
          { key: 'day', label: 'Day', render: (s) => `Day ${s.dayNumber}`, exportValue: (s) => s.dayNumber },
          { key: 'date', label: 'Date', render: (s) => formatDate(s.date), exportValue: (s) => s.date },
          { key: 'loc', label: 'Location', render: (s) => locations.find((l) => l.id === s.locationId)?.name || '—', exportValue: (s) => locations.find((l) => l.id === s.locationId)?.name || '' },
          { key: 'call', label: 'Call / Wrap', render: (s) => `${s.callTime} – ${s.wrapTime}`, exportValue: (s) => `${s.callTime} - ${s.wrapTime}` },
          { key: 'scn', label: 'Scenes', render: (s) => s.sceneIds.length, exportValue: (s) => s.sceneIds.length },
          { key: 'status', label: 'Status', render: (s) => <StatusBadge status={s.status} />, exportValue: (s) => s.status },
        ]}
      />
    </div>
  );
}

export function CallSheetsPage() {
  const callSheets = useLiveQuery(() => db.callSheets.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];

  const downloadCallSheet = (cs: (typeof callSheets)[number]) => {
    const proj = projects.find((p) => p.id === cs.projectId);
    generateBrandedPdf({
      title: `Production Call Sheet — ${proj?.title || 'Project'}`,
      reference: `${cs.ref} (Rev ${cs.revision})`,
      subtitle: `Location: ${cs.locationName} • Call: ${cs.generalCallTime} • Wrap: ${cs.wrapTime}`,
      headers: ['Item', 'Details'],
      rows: [
        ['Shoot Date', formatDate(cs.date)],
        ['General Call Time', cs.generalCallTime],
        ['Planned Wrap Time', cs.wrapTime],
        ['Location', cs.locationName],
        ['Instructions', cs.instructions],
        ['Emergency Placeholder', cs.emergencyPlaceholder],
        ['Distribution Status', cs.status],
      ],
      filename: `${cs.ref}-rev${cs.revision}`,
    });
  };

  const reviseCallSheet = async (id: string) => {
    const cs = await db.callSheets.get(id);
    if (!cs) return;
    await db.callSheets.update(id, {
      revision: cs.revision + 1,
      status: 'Revised',
      updatedAt: new Date().toISOString(),
    });
    await logActivity('Call Sheets', 'Revised', cs.ref, `Issued revision ${cs.revision + 1}`);
    toast.success(`Call sheet ${cs.ref} updated to Revision ${cs.revision + 1}.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Production Call Sheets" subtitle="Revision-safe call sheets with branded demonstration PDF export." />
      <SimpleDataTable
        rows={callSheets}
        exportTitle="Call Sheets Register"
        exportFilename="poeage-call-sheets"
        columns={[
          { key: 'ref', label: 'Ref', render: (c) => <span className="font-mono text-gold">{c.ref}</span>, exportValue: (c) => c.ref },
          { key: 'rev', label: 'Rev', render: (c) => `v${c.revision}`, exportValue: (c) => c.revision },
          { key: 'proj', label: 'Project', render: (c) => projects.find((p) => p.id === c.projectId)?.title || '—', exportValue: (c) => projects.find((p) => p.id === c.projectId)?.title || '' },
          { key: 'date', label: 'Date', render: (c) => formatDate(c.date), exportValue: (c) => c.date },
          { key: 'call', label: 'Call Time', render: (c) => c.generalCallTime, exportValue: (c) => c.generalCallTime },
          { key: 'loc', label: 'Location', render: (c) => c.locationName, exportValue: (c) => c.locationName },
          { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} />, exportValue: (c) => c.status },
          {
            key: 'actions',
            label: 'Actions',
            render: (c) => (
              <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => downloadCallSheet(c)}>
                  <FileDown className="h-3 w-3" /> PDF
                </Button>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => reviseCallSheet(c.id)}>
                  Revise
                </Button>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

export function DailyReportsPage() {
  const reports = useLiveQuery(() => db.dailyReports.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Daily Production Reports (DPR)" subtitle="Planned vs recorded shoot execution, cast/crew attendance, delays, and expenses." />
      <SimpleDataTable
        rows={reports}
        exportTitle="Daily Production Reports"
        exportFilename="poeage-daily-reports"
        columns={[
          { key: 'ref', label: 'DPR Ref', render: (r) => <span className="font-mono text-gold">{r.ref}</span>, exportValue: (r) => r.ref },
          { key: 'proj', label: 'Project', render: (r) => projects.find((p) => p.id === r.projectId)?.title || '—', exportValue: (r) => projects.find((p) => p.id === r.projectId)?.title || '' },
          { key: 'date', label: 'Date', render: (r) => formatDate(r.date), exportValue: (r) => r.date },
          { key: 'scn', label: 'Scenes Done', render: (r) => `${r.completedSceneIds.length}/${r.scheduledSceneIds.length}`, exportValue: (r) => `${r.completedSceneIds.length}/${r.scheduledSceneIds.length}` },
          { key: 'att', label: 'Cast / Crew', render: (r) => `${r.castAttendanceCount} / ${r.crewAttendanceCount}`, exportValue: (r) => `${r.castAttendanceCount}/${r.crewAttendanceCount}` },
          { key: 'delay', label: 'Delay', render: (r) => (r.delayMinutes > 0 ? <span className="text-warning">{r.delayMinutes}m</span> : <span className="text-success">On time</span>), exportValue: (r) => r.delayMinutes },
          { key: 'exp', label: 'Recorded Expense', render: (r) => formatCompactCurrency(r.recordedExpenseAmount), exportValue: (r) => r.recordedExpenseAmount },
        ]}
      />
    </div>
  );
}

export function StoryboardsPage() {
  const panels = useLiveQuery(() => db.storyboards.toArray(), []) || [];
  const shots = useLiveQuery(() => db.shots.toArray(), []) || [];
  return (
    <div className="space-y-6">
      <PageHeader title="Storyboards & Shot Lists" subtitle="Original fictional storyboard references and structured camera shot planning." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {panels.map((p) => (
          <Card key={p.id} className="overflow-hidden">
            <img src={p.imageUrl} alt={p.caption} className="w-full h-36 object-cover border-b border-border" />
            <CardContent className="p-3">
              <div className="text-[10px] font-mono text-gold">Panel #{p.order}</div>
              <div className="text-xs font-semibold mt-0.5 truncate">{p.caption}</div>
              <p className="text-[11px] text-muted-foreground mt-0.5">{p.notes}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <SimpleDataTable
        rows={shots}
        exportTitle="Shot List"
        exportFilename="poeage-shot-list"
        columns={[
          { key: 'num', label: 'Shot', render: (s) => <span className="font-mono text-gold">{s.shotNumber}</span>, exportValue: (s) => s.shotNumber },
          { key: 'desc', label: 'Description', render: (s) => s.description, exportValue: (s) => s.description },
          { key: 'frame', label: 'Framing', render: (s) => s.framing, exportValue: (s) => s.framing },
          { key: 'angle', label: 'Angle', render: (s) => s.angle, exportValue: (s) => s.angle },
          { key: 'move', label: 'Movement', render: (s) => s.movement, exportValue: (s) => s.movement },
          { key: 'status', label: 'Status', render: (s) => <StatusBadge status={s.status} />, exportValue: (s) => s.status },
        ]}
      />
    </div>
  );
}

export function ContinuityPage() {
  const items = useLiveQuery(() => db.continuity.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Continuity Records" subtitle="Take references, costume looks, props, and manual continuity tracking across shoot days." />
      <SimpleDataTable
        rows={items}
        exportTitle="Continuity Report"
        exportFilename="poeage-continuity"
        columns={[
          { key: 'take', label: 'Take Ref', render: (c) => <span className="font-mono text-gold">{c.takeRef}</span>, exportValue: (c) => c.takeRef },
          { key: 'costume', label: 'Costume', render: (c) => c.costumeRef, exportValue: (c) => c.costumeRef },
          { key: 'prop', label: 'Prop', render: (c) => c.propRef, exportValue: (c) => c.propRef },
          { key: 'note', label: 'Continuity Note', render: (c) => c.notes, exportValue: (c) => c.notes },
          { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} />, exportValue: (c) => c.status },
        ]}
      />
    </div>
  );
}

export function ChecklistsPage() {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const toggleTask = async (id: string, curr: string) => {
    const next = curr === 'Completed' ? 'In Progress' : 'Completed';
    await db.tasks.update(id, { status: next });
    toast.success(`Task marked ${next}.`);
  };
  return (
    <div className="space-y-5">
      <PageHeader title="Pre-production Checklist & Tasks" subtitle="Departmental readiness tasks across active film productions." />
      <SimpleDataTable
        rows={tasks}
        exportTitle="Pre-production Checklist"
        exportFilename="poeage-checklist"
        columns={[
          { key: 'title', label: 'Task', render: (t) => <span className="font-medium">{t.title}</span>, exportValue: (t) => t.title },
          { key: 'proj', label: 'Project', render: (t) => projects.find((p) => p.id === t.projectId)?.title || '—', exportValue: (t) => projects.find((p) => p.id === t.projectId)?.title || '' },
          { key: 'dept', label: 'Department', render: (t) => t.department, exportValue: (t) => t.department },
          { key: 'due', label: 'Due', render: (t) => formatDate(t.dueDate), exportValue: (t) => t.dueDate },
          { key: 'status', label: 'Status', render: (t) => <StatusBadge status={t.status} />, exportValue: (t) => t.status },
          {
            key: 'act',
            label: 'Action',
            render: (t) => (
              <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => toggleTask(t.id, t.status)}>
                <CheckCircle2 className="h-3.5 w-3.5" /> {t.status === 'Completed' ? 'Reopen' : 'Complete'}
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}

export { Card, CardContent, CardHeader, CardTitle };
