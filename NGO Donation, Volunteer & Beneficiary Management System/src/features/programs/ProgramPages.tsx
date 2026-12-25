import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { formatINR } from '@/utils/currency';
import { formatDate } from '@/utils/format';
import { DataTable } from '@/components/tables/DataTable';
import { Card, PageHeader, StatusBadge } from '@/components/common/ui';

export function ProgramsPage() {
  const programs = useLiveQuery(() => db.programs.filter((p) => !p.archived).toArray(), [], []);
  const projects = useLiveQuery(() => db.projects.toArray(), [], []);
  const bens = useLiveQuery(() => db.beneficiaries.toArray(), [], []);

  return (
    <div className="space-y-4">
      <PageHeader title="Programs" subtitle="Core social welfare initiatives across Tamil Nadu" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {programs.map((p) => {
          const projCount = projects.filter((x) => !x.archived && x.programId === p.id).length;
          const benCount = bens.filter((x) => !x.archived && x.programId === p.id).length;
          return (
            <Card key={p.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-xs text-[var(--text-secondary)]">{p.ref} • {p.category}</span>
                <StatusBadge status={p.status} />
              </div>
              <h3 className="mt-2 font-heading text-base font-bold text-[var(--text-primary)]">{p.name}</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2">{p.description}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-3 text-center text-xs">
                <div>
                  <div className="font-bold tabular-nums">{projCount}</div>
                  <div className="text-[10px] text-[var(--text-secondary)]">Projects</div>
                </div>
                <div>
                  <div className="font-bold tabular-nums">{benCount}</div>
                  <div className="text-[10px] text-[var(--text-secondary)]">Beneficiaries</div>
                </div>
                <div>
                  <div className="font-bold tabular-nums">{formatINR(p.approvedBudgetPaise)}</div>
                  <div className="text-[10px] text-[var(--text-secondary)]">Budget</div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function ProjectsPage() {
  const projects = useLiveQuery(() => db.projects.filter((p) => !p.archived).toArray(), [], []);
  const milestones = useLiveQuery(() => db.milestones.filter((m) => !m.archived).toArray(), [], []);
  const programs = useLiveQuery(() => db.programs.toArray(), [], []);
  const progMap = useMemo(() => new Map(programs.map((p) => [p.id, p.name])), [programs]);

  const progressMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of projects) {
      const pMs = milestones.filter((x) => x.projectId === p.id);
      if (!pMs.length) {
        m.set(p.id, 0);
        continue;
      }
      const totalW = pMs.reduce((a, b) => a + b.weight, 0);
      const doneW = pMs.filter((x) => x.completed).reduce((a, b) => a + b.weight, 0);
      m.set(p.id, totalW > 0 ? Math.round((doneW / totalW) * 100) : 0);
    }
    return m;
  }, [projects, milestones]);

  return (
    <div className="space-y-4">
      <PageHeader title="Projects" subtitle="Progress computed dynamically from weighted milestone completion" />
      <DataTable
        data={projects}
        exportTitle="Projects"
        exportHeaders={['Ref', 'Project', 'Program', 'District', 'Budget', 'Progress', 'Status']}
        exportRow={(p) => [p.ref, p.name, progMap.get(p.programId) ?? '', p.district, formatINR(p.approvedBudgetPaise), `${progressMap.get(p.id) ?? 0}%`, p.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'name', header: 'Project Name' },
          { id: 'program', header: 'Program', accessorFn: (p) => progMap.get(p.programId) ?? '', cell: ({ getValue }) => <span className="block max-w-[170px] truncate">{String(getValue())}</span> },
          { accessorKey: 'district', header: 'District' },
          { accessorKey: 'approvedBudgetPaise', header: 'Budget', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
          {
            id: 'progress',
            header: 'Progress',
            accessorFn: (p) => progressMap.get(p.id) ?? 0,
            cell: ({ getValue }) => (
              <div className="flex items-center gap-2 min-w-[90px]">
                <div className="h-1.5 flex-1 rounded-full bg-[var(--surface-elevated)]">
                  <div className="h-full rounded-full bg-[#166534] dark:bg-emerald-500" style={{ width: `${Number(getValue())}%` }} />
                </div>
                <span className="text-xs font-semibold tabular-nums">{String(getValue())}%</span>
              </div>
            ),
          },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function EventsPage({ outreachOnly = false }: { outreachOnly?: boolean }) {
  const events = useLiveQuery(() => db.events.filter((e) => !e.archived).toArray(), [], []);
  const rows = outreachOnly
    ? events.filter((e) => ['Community Outreach', 'CSR Event', 'Charity Awareness Event', 'Environmental Campaign'].includes(e.category))
    : events;
  return (
    <div className="space-y-4">
      <PageHeader
        title={outreachOnly ? 'Community Outreach' : 'Events'}
        subtitle="Awareness camps, distribution drives, and volunteer orientations"
      />
      <DataTable
        data={rows}
        exportTitle="NGO Events"
        exportHeaders={['Ref', 'Event', 'Category', 'Date', 'District', 'Registered', 'Budget', 'Status']}
        exportRow={(e) => [e.ref, e.title, e.category, e.startDate, e.district, `${e.registeredParticipants}/${e.expectedParticipants}`, formatINR(e.budgetPaise), e.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'title', header: 'Event Title' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'startDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'district', header: 'District' },
          { id: 'reg', header: 'Participants', accessorFn: (e) => `${e.registeredParticipants} / ${e.expectedParticipants}` },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function FieldActivitiesPage() {
  const rows = useLiveQuery(() => db.fieldActivities.filter((f) => !f.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Field Activities" subtitle="Descriptive field logs across Tamil Nadu (no real GPS tracking claimed)" />
      <DataTable
        data={rows}
        exportTitle="Field Activities"
        exportHeaders={['Ref', 'Type', 'Village', 'District', 'Date', 'Status']}
        exportRow={(f) => [f.ref, f.activityType, f.village, f.district, f.date, f.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'activityType', header: 'Activity Type' },
          { accessorKey: 'village', header: 'Village' },
          { accessorKey: 'district', header: 'District' },
          { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'outcome', header: 'Outcome', cell: ({ getValue }) => <span className="block max-w-[220px] truncate">{String(getValue())}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function MilestonesPage() {
  const rows = useLiveQuery(() => db.milestones.filter((m) => !m.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Project Milestones" subtitle="Weighted deliverables driving automatic project progress calculation" />
      <DataTable
        data={rows}
        exportTitle="Project Milestones"
        exportHeaders={['Ref', 'Title', 'Due Date', 'Weight %', 'Status']}
        exportRow={(m) => [m.ref, m.title, m.dueDate, m.weight, m.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'title', header: 'Milestone' },
          { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'weight', header: 'Weight', cell: ({ getValue }) => `${getValue()}%` },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}
