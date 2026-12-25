import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { generateId } from '@/utils';
import { logActivity } from '@/services/activity.service';
import type { Learner } from '@/types/models';

export const LearnersPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeInstitutionId } = useAppStore();
  const [showAdd, setShowAdd] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [groupId, setGroupId] = useState('grp_1');

  const learners = useLiveQuery(() => db.learners.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.enrollments.toArray(), []) ?? [];
  const groups = useLiveQuery(() => db.learnerGroups.toArray(), []) ?? [];
  const departments = useLiveQuery(() => db.departments.toArray(), []) ?? [];

  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g.name])), [groups]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);

  const rows = useMemo(() => {
    const enrollStats = new Map<string, { active: number; completed: number; totalPct: number; count: number }>();
    enrollments.forEach((e) => {
      const s = enrollStats.get(e.learnerId) ?? { active: 0, completed: 0, totalPct: 0, count: 0 };
      if (e.status === 'Completed') s.completed++;
      else s.active++;
      s.totalPct += e.progressPct;
      s.count++;
      enrollStats.set(e.learnerId, s);
    });

    return learners
      .filter((l) => (activeInstitutionId === 'all' ? true : l.institutionId === activeInstitutionId))
      .filter((l) => (statusFilter === 'all' ? true : l.status === statusFilter))
      .map((l) => {
        const s = enrollStats.get(l.id);
        return {
          ...l,
          departmentName: deptMap.get(l.departmentId) ?? '—',
          groupName: groupMap.get(l.groupId) ?? '—',
          activeCourses: s?.active ?? 0,
          completedCourses: s?.completed ?? 0,
          avgProgress: s && s.count > 0 ? Math.round(s.totalPct / s.count) : 0,
        };
      });
  }, [learners, enrollments, deptMap, groupMap, activeInstitutionId, statusFilter]);

  const handleAddLearner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error('Name and email are required.');
      return;
    }
    const grp = groups.find((g) => g.id === groupId) ?? groups[0];
    const now = new Date().toISOString();
    const record: Learner = {
      id: generateId('lrn'),
      learnerCode: `LRN-2026-${String(learners.length + 1).padStart(4, '0')}`,
      name: name.trim(),
      email: email.trim(),
      mobile: mobile.trim() || '+91 90000 00000',
      institutionId: grp?.institutionId ?? 'inst_1',
      departmentId: grp?.departmentId ?? 'dept_1',
      groupId: grp?.id ?? 'grp_1',
      sessionId: 'sess_2',
      registrationDate: now.slice(0, 10),
      educationLevel: 'Undergraduate',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'admin',
      updatedBy: 'admin',
    };
    await db.learners.put(record);
    await logActivity('Learners', 'Created Learner', record.learnerCode, `Registered learner ${record.name}.`);
    toast.success(`Registered ${record.name}`);
    setName('');
    setEmail('');
    setMobile('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Learner Directory"
        description={`${rows.length} fictional demonstration learner records with live enrollment and progress summaries.`}
        actions={
          <button
            onClick={() => setShowAdd((s) => !s)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-3.5 w-3.5" /> Add Learner
          </button>
        }
      />

      {showAdd && (
        <form onSubmit={handleAddLearner} className="rounded-lg border bg-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" className="h-9 rounded-md border bg-background px-3 text-sm" required />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="h-9 rounded-md border bg-background px-3 text-sm" required />
          <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Mobile Number" className="h-9 rounded-md border bg-background px-3 text-sm" />
          <select value={groupId} onChange={(e) => setGroupId(e.target.value)} className="h-9 rounded-md border bg-background px-2 text-sm">
            {groups.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
          <div className="sm:col-span-4 flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="h-8 rounded-md border px-3 text-xs">Cancel</button>
            <button type="submit" className="h-8 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground">Register Learner</button>
          </div>
        </form>
      )}

      <DataTable
        data={rows}
        searchPlaceholder="Search by name, ID, email, or group..."
        exportFilename="poeage-learners"
        onRowClick={(row) => navigate(`/learners/${row.id}`)}
        toolbarExtra={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-md border bg-background px-2 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending Enrollment">Pending Enrollment</option>
            <option value="Completed">Completed</option>
            <option value="Temporarily Inactive">Temporarily Inactive</option>
          </select>
        }
        columns={[
          { accessorKey: 'learnerCode', header: 'Learner ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'name', header: 'Name', cell: ({ row }) => <div><p className="font-medium text-foreground">{row.original.name}</p><p className="text-[11px] text-muted-foreground">{row.original.email}</p></div> },
          { accessorKey: 'departmentName', header: 'Department' },
          { accessorKey: 'groupName', header: 'Cohort / Group' },
          { accessorKey: 'activeCourses', header: 'Active', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'completedCourses', header: 'Done', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          {
            accessorKey: 'avgProgress',
            header: 'Progress',
            cell: ({ getValue }) => {
              const v = Number(getValue());
              return (
                <div className="flex items-center gap-2 min-w-[90px]">
                  <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${v}%` }} />
                  </div>
                  <span className="font-mono text-[11px] w-8 text-right">{v}%</span>
                </div>
              );
            },
          },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
};
