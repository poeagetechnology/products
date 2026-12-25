import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { formatCompactCurrency, formatDate } from '@/lib/utils';
import { Select } from '@/components/ui/primitives';
import { PageHeader, SimpleDataTable, StatusBadge } from '@/components/shared/Common';

export function CrewPage() {
  const crew = useLiveQuery(() => db.crew.toArray(), []) || [];
  const [dept, setDept] = useState('all');
  const depts = Array.from(new Set(crew.map((c) => c.department))).sort();
  const filtered = crew.filter((c) => dept === 'all' || c.department === dept);

  return (
    <div className="space-y-5">
      <PageHeader title="Crew Directory" subtitle="Fictional production crew across direction, camera, lighting, sound, art, costume, editing, and VFX." />
      <Select className="w-56 h-8 text-xs" value={dept} onChange={(e) => setDept(e.target.value)}>
        <option value="all">All Departments ({depts.length})</option>
        {depts.map((d) => <option key={d} value={d}>{d}</option>)}
      </Select>
      <SimpleDataTable
        rows={filtered}
        exportTitle="Crew Directory"
        exportFilename="poeage-crew-directory"
        searchFn={(r, q) => `${r.ref} ${r.name} ${r.department} ${r.role}`.toLowerCase().includes(q)}
        columns={[
          { key: 'ref', label: 'Ref', render: (c) => <span className="font-mono text-gold">{c.ref}</span>, exportValue: (c) => c.ref },
          { key: 'name', label: 'Name', render: (c) => <span className="font-semibold">{c.name}</span>, exportValue: (c) => c.name },
          { key: 'dept', label: 'Department', render: (c) => c.department, exportValue: (c) => c.department },
          { key: 'role', label: 'Role', render: (c) => c.role, exportValue: (c) => c.role },
          { key: 'type', label: 'Type', render: (c) => c.employmentType, exportValue: (c) => c.employmentType },
          { key: 'rate', label: 'Daily Rate', render: (c) => formatCompactCurrency(c.dailyRate), exportValue: (c) => c.dailyRate },
          { key: 'avail', label: 'Availability', render: (c) => <StatusBadge status={c.availability} />, exportValue: (c) => c.availability },
        ]}
      />
    </div>
  );
}

export function CrewAssignmentsPage() {
  const assignments = useLiveQuery(() => db.crewAssignments.toArray(), []) || [];
  const crew = useLiveQuery(() => db.crew.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];

  return (
    <div className="space-y-5">
      <PageHeader title="Crew Assignments & Departments" subtitle="Track department staffing allocations, reporting managers, and date intervals." />
      <SimpleDataTable
        rows={assignments}
        exportTitle="Crew Assignments"
        exportFilename="poeage-crew-assignments"
        searchFn={(r, q) => `${r.department} ${r.responsibility} ${crew.find((c) => c.id === r.crewMemberId)?.name || ''}`.toLowerCase().includes(q)}
        columns={[
          { key: 'crew', label: 'Crew Member', render: (a) => crew.find((c) => c.id === a.crewMemberId)?.name || '—', exportValue: (a) => crew.find((c) => c.id === a.crewMemberId)?.name || '' },
          { key: 'proj', label: 'Project', render: (a) => projects.find((p) => p.id === a.projectId)?.title || '—', exportValue: (a) => projects.find((p) => p.id === a.projectId)?.title || '' },
          { key: 'dept', label: 'Department', render: (a) => a.department, exportValue: (a) => a.department },
          { key: 'window', label: 'Window', render: (a) => `${formatDate(a.startDate)} – ${formatDate(a.endDate)}`, exportValue: (a) => `${a.startDate} to ${a.endDate}` },
          { key: 'fee', label: 'Agreed Fee', render: (a) => formatCompactCurrency(a.agreedFee), exportValue: (a) => a.agreedFee },
          { key: 'status', label: 'Status', render: (a) => <StatusBadge status={a.status} />, exportValue: (a) => a.status },
        ]}
      />
    </div>
  );
}
