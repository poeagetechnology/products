import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Building2, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/common/DataTable';
import { ROLES } from '@/config/roles';
import { generateId } from '@/utils';
import type { Institution, InstitutionType } from '@/types/models';

export const OrganizationsPage: React.FC<{ initialTab?: 'institutions' | 'departments' | 'groups' | 'roles' }> = ({
  initialTab = 'institutions',
}) => {
  const [tab, setTab] = useState(initialTab);
  const [showAdd, setShowAdd] = useState(false);
  const [instName, setInstName] = useState('');
  const [instCode, setInstCode] = useState('');
  const [instType, setInstType] = useState<InstitutionType>('College');
  const [instEmail, setInstEmail] = useState('');

  const institutions = useLiveQuery(() => db.institutions.toArray(), []) ?? [];
  const departments = useLiveQuery(() => db.departments.toArray(), []) ?? [];
  const groups = useLiveQuery(() => db.learnerGroups.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.academicSessions.toArray(), []) ?? [];

  const handleAddInstitution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instName.trim() || !instCode.trim()) {
      toast.error('Institution name and code are required.');
      return;
    }
    const now = new Date().toISOString();
    const record: Institution = {
      id: generateId('inst'),
      code: instCode.trim().toUpperCase(),
      name: instName.trim(),
      type: instType,
      address: 'Tamil Nadu, India',
      email: instEmail.trim() || 'admin@example.edu',
      phone: '+91 44 2000 0000',
      website: 'https://poeagetechnology.com',
      administrator: 'Institution Administrator',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'admin',
      updatedBy: 'admin',
    };
    await db.institutions.put(record);
    toast.success(`Added ${record.name}`);
    setInstName('');
    setInstCode('');
    setInstEmail('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Organization Management"
        description="Manage institutions, departments, academic sessions, learner cohorts, and demonstration role permissions."
        actions={
          tab === 'institutions' && (
            <button
              onClick={() => setShowAdd((s) => !s)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-3.5 w-3.5" /> Add Institution
            </button>
          )
        }
      />

      <div className="flex items-center gap-1 border-b overflow-x-auto">
        {[
          { id: 'institutions', label: `Institutions (${institutions.length})` },
          { id: 'departments', label: `Departments (${departments.length})` },
          { id: 'groups', label: `Learner Groups (${groups.length})` },
          { id: 'roles', label: `Roles & Permissions (${ROLES.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`px-3.5 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {showAdd && tab === 'institutions' && (
        <form onSubmit={handleAddInstitution} className="rounded-lg border bg-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input value={instCode} onChange={(e) => setInstCode(e.target.value)} placeholder="Code (e.g., POEAGE-TN-03)" className="h-9 rounded-md border bg-background px-3 text-sm" required />
          <input value={instName} onChange={(e) => setInstName(e.target.value)} placeholder="Institution Name" className="h-9 rounded-md border bg-background px-3 text-sm sm:col-span-2" required />
          <select value={instType} onChange={(e) => setInstType(e.target.value as InstitutionType)} className="h-9 rounded-md border bg-background px-2 text-sm">
            {['School', 'College', 'University', 'Coaching Institute', 'Corporate Training Organization', 'Independent Training Centre', 'Certification Organization'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input value={instEmail} onChange={(e) => setInstEmail(e.target.value)} placeholder="Email" className="h-9 rounded-md border bg-background px-3 text-sm sm:col-span-2" />
          <div className="sm:col-span-2 flex items-center gap-2 justify-end">
            <button type="button" onClick={() => setShowAdd(false)} className="h-9 rounded-md border px-3 text-xs font-medium">Cancel</button>
            <button type="submit" className="h-9 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground">Save Institution</button>
          </div>
        </form>
      )}

      {tab === 'institutions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {institutions.map((inst) => (
            <div key={inst.id} className="rounded-lg border bg-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{inst.name}</h3>
                    <p className="text-xs text-muted-foreground font-mono">{inst.code} • {inst.type}</p>
                  </div>
                </div>
                <StatusBadge status={inst.status} />
              </div>
              <p className="text-xs text-muted-foreground">{inst.address}</p>
              <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t">
                <div><span className="text-muted-foreground">Admin:</span> {inst.administrator}</div>
                <div><span className="text-muted-foreground">Email:</span> {inst.email}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'departments' && (
        <DataTable
          data={departments}
          exportFilename="poeage-departments"
          columns={[
            { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
            { accessorKey: 'name', header: 'Department Name' },
            { accessorKey: 'headName', header: 'Head / Coordinator' },
            { accessorKey: 'description', header: 'Description' },
            { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          ]}
        />
      )}

      {tab === 'groups' && (
        <DataTable
          data={groups}
          exportFilename="poeage-learner-groups"
          columns={[
            { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
            { accessorKey: 'name', header: 'Group Name' },
            { accessorKey: 'category', header: 'Category' },
            { accessorKey: 'capacity', header: 'Capacity', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
            { accessorKey: 'startDate', header: 'Start Date' },
            { accessorKey: 'endDate', header: 'End Date' },
            { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          ]}
        />
      )}

      {tab === 'roles' && (
        <div className="space-y-3">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            All roles and permissions below are frontend demonstration controls only — not production-grade security or server-enforced authentication.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {ROLES.map((r) => (
              <div key={r.id} className="rounded-lg border bg-card p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">{r.label}</h3>
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">{r.category}</span>
                </div>
                <p className="text-xs text-muted-foreground">{r.description}</p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {r.permissions.map((p) => (
                    <span key={p} className="rounded border px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-sm font-semibold mb-2">Academic Sessions</h3>
            <div className="flex flex-wrap gap-2">
              {sessions.map((s) => (
                <div key={s.id} className="rounded-md border px-3 py-2 text-xs flex items-center gap-2">
                  <span className="font-semibold">{s.name}</span>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
