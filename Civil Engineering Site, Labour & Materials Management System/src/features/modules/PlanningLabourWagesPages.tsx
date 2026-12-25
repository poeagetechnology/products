import { type ColumnDef } from '@tanstack/react-table';
import { useLiveQuery } from 'dexie-react-hooks';
import { CrudModulePage } from '../../components/common/CrudModulePage';
import { KpiCard } from '../../components/ui/KpiCard';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { db } from '../../database/db';
import { calcActivityProgress } from '../../services/business/calculations';
import type {
  DailyWorkPlan,
  EmployeeSalary,
  LabourAdvance,
  LabourGroup,
  LabourTransfer,
  LabourWorker,
  OvertimeRecord,
  PieceRateAgreement,
  SiteTask,
  TimesheetRecord,
  WagePayment,
  WageSettlement,
  WorkActivity,
  WorkConstraint,
} from '../../types/models';
import { formatDate, formatINR, formatINRCompact } from '../../utils/format';
import { Calendar, IndianRupee, TrendingUp, Users } from 'lucide-react';

export function WorkActivitiesPage() {
  const data = useLiveQuery(() => db.workActivities.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? '—';

  const columns: ColumnDef<WorkActivity, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Work Activity', cell: ({ row }) => <div><p className="font-semibold text-text">{row.original.name}</p><p className="text-[11px] text-text-secondary">{row.original.category}</p></div> },
    { accessorKey: 'siteId', header: 'Site', cell: ({ row }) => siteName(row.original.siteId) },
    { id: 'qty', header: 'Completed / Planned', cell: ({ row }) => <span className="font-mono-tech">{row.original.completedQty} / {row.original.plannedQty} {row.original.unit}</span> },
    { accessorKey: 'progress', header: 'Progress', cell: ({ getValue }) => <span className="font-mono-tech font-semibold text-primary">{String(getValue())}%</span> },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <CrudModulePage<WorkActivity>
      title="Construction Work Activities"
      description="Activity library and execution progress across excavation, PCC, RCC, reinforcement, masonry, and finishing."
      entityName="Activity"
      refPrefix="ACT"
      table={db.workActivities}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="completed"
      statusOptions={['planned', 'ready', 'in_progress', 'blocked', 'delayed', 'completed', 'verified']}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Activity', key: 'name' }, { header: 'Category', key: 'category' }, { header: 'Site', key: 'site' }, { header: 'Planned', key: 'planned' }, { header: 'Completed', key: 'completed' }, { header: 'Progress %', key: 'progress' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, name: r.name, category: r.category, site: siteName(r.siteId), planned: `${r.plannedQty} ${r.unit}`, completed: `${r.completedQty} ${r.unit}`, progress: `${r.progress}%`, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'name', label: 'Activity Name', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'select', required: true, options: ['Excavation', 'PCC', 'RCC', 'Reinforcement', 'Formwork', 'Blockwork', 'Brickwork', 'Plastering', 'Waterproofing', 'Flooring', 'Plumbing', 'Electrical work', 'Painting'].map((v) => ({ value: v, label: v })) },
        { name: 'plannedQty', label: 'Planned Quantity', type: 'number', required: true, defaultValue: 100 },
        { name: 'completedQty', label: 'Completed Quantity', type: 'number', defaultValue: 0 },
        { name: 'unit', label: 'Unit', type: 'select', defaultValue: 'm³', options: ['m³', 'm²', 'MT', 'm', 'Nos', 'Sq.ft', 'Cu.ft'].map((v) => ({ value: v, label: v })) },
        { name: 'requiredWorkers', label: 'Required Workers', type: 'number', defaultValue: 8 },
        { name: 'priority', label: 'Priority', type: 'select', defaultValue: 'medium', options: ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v })) },
        { name: 'status', label: 'Status', type: 'select', defaultValue: 'planned', options: ['planned', 'ready', 'in_progress', 'blocked', 'delayed', 'completed'].map((v) => ({ value: v, label: v })) },
        { name: 'description', label: 'Description', type: 'textarea' },
      ]}
      beforeSave={(v) => ({
        ...v,
        progress: calcActivityProgress(Number(v.completedQty || 0), Number(v.plannedQty || 0)),
        plannedUnitCost: 1500,
        plannedStartDate: new Date().toISOString().slice(0, 10),
        plannedFinishDate: new Date().toISOString().slice(0, 10),
        responsibleEngineerId: 'eng-1',
        requiredLabourCategory: 'General labour',
        qualityCheckRequired: true,
      })}
    />
  );
}

export function DailyWorkPlanPage({ heading = 'Daily Work Plan' }: { heading?: string }) {
  const data = useLiveQuery(() => db.dailyWorkPlans.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.workActivities.toArray(), []) ?? [];
  const actName = (id: string) => activities.find((a) => a.id === id)?.name ?? '—';

  const columns: ColumnDef<DailyWorkPlan, unknown>[] = [
    { accessorKey: 'code', header: 'Plan No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'planDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'activityId', header: 'Work Activity', cell: ({ row }) => actName(row.original.activityId) },
    { id: 'target', header: 'Target', cell: ({ row }) => <span className="font-mono-tech">{row.original.targetQty} {row.original.unit}</span> },
    { id: 'workers', header: 'Allocated / Req', cell: ({ row }) => <span className="font-mono-tech">{row.original.allocatedWorkers}/{row.original.requiredWorkers}</span> },
    { accessorKey: 'materialReadiness', header: 'Material', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <CrudModulePage<DailyWorkPlan>
      title={heading}
      description="Daily target quantities, labour requirements, material & equipment readiness tracking."
      entityName="Work Plan"
      refPrefix="PLAN"
      table={db.dailyWorkPlans}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="completed"
      statusOptions={['draft', 'planned', 'ready', 'in_progress', 'completed', 'blocked']}
      exportColumns={[{ header: 'Plan No', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Activity', key: 'activity' }, { header: 'Target', key: 'target' }, { header: 'Workers', key: 'workers' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, date: r.planDate, activity: actName(r.activityId), target: `${r.targetQty} ${r.unit}`, workers: `${r.allocatedWorkers}/${r.requiredWorkers}`, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'activityId', label: 'Activity', type: 'select', required: true, options: activities.map((a) => ({ value: a.id, label: a.name })) },
        { name: 'planDate', label: 'Plan Date', type: 'date', required: true },
        { name: 'targetQty', label: 'Target Qty', type: 'number', required: true, defaultValue: 10 },
        { name: 'unit', label: 'Unit', type: 'text', defaultValue: 'm³' },
        { name: 'requiredWorkers', label: 'Required Workers', type: 'number', defaultValue: 8 },
        { name: 'allocatedWorkers', label: 'Allocated Workers', type: 'number', defaultValue: 8 },
        { name: 'materialReadiness', label: 'Material Readiness', type: 'select', defaultValue: 'ready', options: ['ready', 'pending', 'shortage'].map((v) => ({ value: v, label: v })) },
        { name: 'status', label: 'Status', type: 'select', defaultValue: 'planned', options: ['draft', 'planned', 'ready', 'in_progress', 'completed', 'blocked'].map((v) => ({ value: v, label: v })) },
      ]}
      beforeSave={(v) => ({ ...v, shift: 'Day', responsibleEngineerId: 'eng-1', supervisorId: 'sup-1', equipmentReadiness: 'ready', drawingAvailable: true, predecessorComplete: true, approvalRecorded: true, priority: 'medium' })}
    />
  );
}

export function WorkConstraintsPage() {
  const data = useLiveQuery(() => db.workConstraints.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.workActivities.toArray(), []) ?? [];

  const columns: ColumnDef<WorkConstraint, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'constraintType', header: 'Constraint Type' },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'responsiblePerson', header: 'Owner' },
    { accessorKey: 'requiredResolutionDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <CrudModulePage<WorkConstraint>
      title="Work Constraints Register"
      description="Track labour shortages, material delays, drawing holds, and approvals blocking lookahead activities."
      entityName="Constraint"
      refPrefix="CONSTR"
      table={db.workConstraints}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="resolved"
      statusOptions={['open', 'assigned', 'in_progress', 'resolved', 'closed']}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Type', key: 'type' }, { header: 'Owner', key: 'owner' }, { header: 'Due', key: 'due' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, type: r.constraintType, owner: r.responsiblePerson, due: r.requiredResolutionDate, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'activityId', label: 'Activity', type: 'select', required: true, options: activities.map((a) => ({ value: a.id, label: a.name })) },
        { name: 'constraintType', label: 'Type', type: 'select', required: true, options: ['Labour shortage', 'Material shortage', 'Equipment unavailable', 'Drawing pending', 'Client approval pending', 'Quality issue', 'Weather interruption'].map((v) => ({ value: v, label: v })) },
        { name: 'responsiblePerson', label: 'Responsible Person', type: 'text', required: true },
        { name: 'requiredResolutionDate', label: 'Resolution Due Date', type: 'date', required: true },
        { name: 'priority', label: 'Priority', type: 'select', defaultValue: 'high', options: ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v })) },
        { name: 'status', label: 'Status', type: 'select', defaultValue: 'open', options: ['open', 'assigned', 'in_progress', 'resolved', 'closed'].map((v) => ({ value: v, label: v })) },
        { name: 'description', label: 'Description', type: 'textarea', required: true },
      ]}
      beforeSave={(v) => ({ ...v, raisedDate: new Date().toISOString().slice(0, 10) })}
    />
  );
}

export function SiteCalendarPage() {
  const plans = useLiveQuery(() => db.dailyWorkPlans.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const inspections = useLiveQuery(() => db.qualityInspections.toArray(), []) ?? [];

  const events = [
    ...plans.slice(0, 10).map((p) => ({ date: p.planDate, label: `Work Plan: ${p.code}`, type: 'Planning', status: p.status })),
    ...tasks.slice(0, 8).map((t) => ({ date: t.dueDate, label: `Task: ${t.title}`, type: 'Task', status: t.status })),
    ...pos.slice(0, 6).map((po) => ({ date: po.expectedDeliveryDate, label: `PO Delivery: ${po.code}`, type: 'Delivery', status: po.status })),
    ...inspections.slice(0, 6).map((qc) => ({ date: qc.inspectionDate, label: `QC: ${qc.inspectionType}`, type: 'Quality', status: qc.status })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-4">
      <PageHeader title="Site Calendar & Schedule Agenda" description="Consolidated agenda of daily work plans, expected deliveries, quality inspections, and tasks." badge={`${events.length} events`} />
      <div className="rounded-lg border border-border bg-surface divide-y divide-border/70">
        {events.map((ev, i) => (
          <div key={i} className="flex items-center justify-between gap-3 p-3 text-xs hover:bg-surface-muted/40">
            <div className="flex items-center gap-3 min-w-0">
              <div className="rounded bg-primary/10 px-2 py-1 text-primary font-mono-tech text-[11px] font-semibold whitespace-nowrap flex items-center gap-1">
                <Calendar className="h-3 w-3" /> {formatDate(ev.date, 'dd MMM')}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-text truncate">{ev.label}</p>
                <p className="text-[11px] text-text-secondary">{ev.type}</p>
              </div>
            </div>
            <StatusBadge status={ev.status} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TasksPage() {
  const data = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<SiteTask, unknown>[] = [
    { accessorKey: 'code', header: 'Task ID', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'title', header: 'Task' },
    { accessorKey: 'assignedTo', header: 'Assigned To' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<SiteTask>
      title="Site Tasks"
      description="Action items assigned to engineers, supervisors, storekeepers, and accountants."
      entityName="Task"
      refPrefix="TSK"
      table={db.tasks}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="completed"
      statusOptions={['pending', 'in_progress', 'blocked', 'completed', 'overdue']}
      exportColumns={[{ header: 'ID', key: 'code' }, { header: 'Title', key: 'title' }, { header: 'Assigned', key: 'assigned' }, { header: 'Due', key: 'due' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, title: r.title, assigned: r.assignedTo, due: r.dueDate, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'title', label: 'Task Title', type: 'text', required: true },
        { name: 'assignedTo', label: 'Assigned To', type: 'text', required: true },
        { name: 'dueDate', label: 'Due Date', type: 'date', required: true },
        { name: 'priority', label: 'Priority', type: 'select', defaultValue: 'medium', options: ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v })) },
        { name: 'status', label: 'Status', type: 'select', defaultValue: 'pending', options: ['pending', 'in_progress', 'blocked', 'completed'].map((v) => ({ value: v, label: v })) },
        { name: 'description', label: 'Description', type: 'textarea' },
      ]}
      beforeSave={(v) => ({ ...v, startDate: new Date().toISOString().slice(0, 10) })}
    />
  );
}

export function LabourMasterPage() {
  const data = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const contractors = useLiveQuery(() => db.contractors.toArray(), []) ?? [];
  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? '—';

  const columns: ColumnDef<LabourWorker, unknown>[] = [
    { accessorKey: 'code', header: 'ID', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Worker Name', cell: ({ row }) => <div><p className="font-semibold text-text">{row.original.name}</p><p className="text-[11px] text-text-secondary">{row.original.employmentType}</p></div> },
    { accessorKey: 'category', header: 'Trade Category' },
    { accessorKey: 'skillLevel', header: 'Skill' },
    { accessorKey: 'siteId', header: 'Assigned Site', cell: ({ row }) => siteName(row.original.siteId) },
    { accessorKey: 'wageRate', header: 'Wage Rate', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.wageRate)}/{row.original.wageType === 'daily' ? 'day' : row.original.wageType}</span> },
    { accessorKey: 'outstandingWages', header: 'Outstanding', cell: ({ getValue }) => <span className="tabular-nums text-amber-600 font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <CrudModulePage<LabourWorker>
      title="Labour Workforce Master"
      description="Comprehensive construction workforce database using fictional/masked demo contact records."
      entityName="Worker"
      refPrefix="LAB"
      table={db.labourWorkers}
      data={data}
      columns={columns}
      sites={sites}
      statusOptions={['active', 'available', 'assigned', 'on_leave', 'inactive']}
      exportColumns={[{ header: 'ID', key: 'code' }, { header: 'Name', key: 'name' }, { header: 'Category', key: 'category' }, { header: 'Skill', key: 'skill' }, { header: 'Site', key: 'site' }, { header: 'Wage Rate', key: 'rate' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, name: r.name, category: r.category, skill: r.skillLevel, site: siteName(r.siteId), rate: r.wageRate, status: r.status })}
      fields={[
        { name: 'name', label: 'Worker Name', type: 'text', required: true },
        { name: 'mobile', label: 'Mobile (Masked/Demo)', type: 'text', required: true },
        { name: 'category', label: 'Trade Category', type: 'select', required: true, options: ['Mason', 'Mason helper', 'Bar bender', 'Shuttering carpenter', 'Concrete worker', 'Electrician', 'Plumber', 'Painter', 'Tile worker', 'General labour'].map((v) => ({ value: v, label: v })) },
        { name: 'skillLevel', label: 'Skill Level', type: 'select', defaultValue: 'Skilled', options: ['Skilled', 'Semi-Skilled', 'Unskilled'].map((v) => ({ value: v, label: v })) },
        { name: 'employmentType', label: 'Employment', type: 'select', defaultValue: 'Contractor', options: ['Direct', 'Contractor', 'Temporary', 'Piece-Rate'].map((v) => ({ value: v, label: v })) },
        { name: 'siteId', label: 'Assigned Site', type: 'select', required: true },
        { name: 'contractorId', label: 'Contractor', type: 'select', options: contractors.map((c) => ({ value: c.id, label: c.name })) },
        { name: 'wageType', label: 'Wage Type', type: 'select', defaultValue: 'daily', options: ['daily', 'hourly', 'piece_rate', 'monthly'].map((v) => ({ value: v, label: v })) },
        { name: 'wageRate', label: 'Wage Rate (INR)', type: 'number', required: true, defaultValue: 750 },
        { name: 'status', label: 'Status', type: 'select', defaultValue: 'active', options: ['active', 'available', 'on_leave', 'inactive'].map((v) => ({ value: v, label: v })) },
      ]}
      beforeSave={(v) => ({
        ...v,
        city: 'Salem',
        overtimeRate: Math.round((Number(v.wageRate || 0) / 8) * 1.5),
        safetyInductionCompleted: true,
        ppeIssued: true,
        joiningDate: new Date().toISOString().slice(0, 10),
        outstandingWages: 0,
      })}
    />
  );
}

export function LabourGroupsPage() {
  const data = useLiveQuery(() => db.labourGroups.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<LabourGroup, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Group / Gang Name' },
    { accessorKey: 'leaderName', header: 'Leader' },
    { accessorKey: 'category', header: 'Trade' },
    { id: 'members', header: 'Members', cell: ({ row }) => <span className="font-mono-tech font-semibold">{row.original.memberIds.length}</span> },
    { accessorKey: 'specialization', header: 'Specialization' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<LabourGroup>
      title="Labour Groups & Gangs"
      description="Crew-level management for bulk attendance, allocation, and group productivity."
      entityName="Labour Group"
      refPrefix="GRP"
      table={db.labourGroups}
      data={data}
      columns={columns}
      sites={sites}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Group', key: 'name' }, { header: 'Leader', key: 'leader' }, { header: 'Trade', key: 'category' }, { header: 'Members', key: 'members' }]}
      getExportRow={(r) => ({ code: r.code, name: r.name, leader: r.leaderName, category: r.category, members: r.memberIds.length })}
      fields={[
        { name: 'name', label: 'Group Name', type: 'text', required: true },
        { name: 'leaderName', label: 'Leader Name', type: 'text', required: true },
        { name: 'category', label: 'Trade Category', type: 'text', required: true },
        { name: 'siteId', label: 'Assigned Site', type: 'select', required: true },
        { name: 'specialization', label: 'Specialization', type: 'text', defaultValue: 'General civil work' },
      ]}
      beforeSave={(v) => ({ ...v, memberIds: [], status: 'active' })}
    />
  );
}

export function TimesheetsPage() {
  const data = useLiveQuery(() => db.timesheets.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const wName = (id: string) => workers.find((w) => w.id === id)?.name ?? '—';
  const columns: ColumnDef<TimesheetRecord, unknown>[] = [
    { accessorKey: 'code', header: 'TS No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'workDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'workerId', header: 'Worker', cell: ({ row }) => wName(row.original.workerId) },
    { accessorKey: 'regularHours', header: 'Regular Hrs', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}h</span> },
    { accessorKey: 'overtimeHours', header: 'OT Hrs', cell: ({ getValue }) => <span className="font-mono-tech text-orange-600">{String(getValue())}h</span> },
    { accessorKey: 'totalHours', header: 'Total', cell: ({ getValue }) => <span className="font-mono-tech font-bold">{String(getValue())}h</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<TimesheetRecord>
      title="Labour Timesheets"
      description="Activity-wise regular and overtime hours reconciled with daily attendance."
      entityName="Timesheet"
      refPrefix="TS"
      table={db.timesheets}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Worker', key: 'worker' }, { header: 'Regular', key: 'reg' }, { header: 'OT', key: 'ot' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, date: r.workDate, worker: wName(r.workerId), reg: r.regularHours, ot: r.overtimeHours, status: r.status })}
      disableCreate
    />
  );
}

export function OvertimePage() {
  const data = useLiveQuery(() => db.overtimeRecords.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const wName = (id: string) => workers.find((w) => w.id === id)?.name ?? '—';
  const columns: ColumnDef<OvertimeRecord, unknown>[] = [
    { accessorKey: 'code', header: 'OT No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'workDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'workerId', header: 'Worker', cell: ({ row }) => wName(row.original.workerId) },
    { accessorKey: 'requestedHours', header: 'Req Hrs', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}h</span> },
    { accessorKey: 'overtimeRate', header: 'OT Rate', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}/h</span> },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<OvertimeRecord>
      title="Overtime Approval Register"
      description="Review and approve extended shift overtime hours prior to wage settlement."
      entityName="Overtime"
      refPrefix="OT"
      table={db.overtimeRecords}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      statusOptions={['requested', 'pending_approval', 'approved', 'rejected', 'processed']}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Worker', key: 'worker' }, { header: 'Hours', key: 'hrs' }, { header: 'Amount', key: 'amt' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, date: r.workDate, worker: wName(r.workerId), hrs: r.requestedHours, amt: r.amount, status: r.status })}
      disableCreate
    />
  );
}

export function LabourProductivityPage() {
  const activities = useLiveQuery(() => db.workActivities.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const totalCompleted = activities.filter((a) => a.status === 'completed').length;
  const avgProgress = activities.length ? Math.round(activities.reduce((s, a) => s + a.progress, 0) / activities.length) : 0;

  return (
    <div className="space-y-4">
      <PageHeader title="Labour Productivity Analytics" description="Activity-specific output rates keeping measurement units separated." badge={`${activities.length} activities`} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Avg Activity Progress" value={`${avgProgress}%`} icon={TrendingUp} tone="teal" />
        <KpiCard label="Completed Activities" value={totalCompleted} icon={Users} tone="emerald" />
        <KpiCard label="Active Workforce" value={workers.length} icon={Users} tone="orange" />
        <KpiCard label="Avg Daily Rate" value={formatINR(Math.round(workers.reduce((s, w) => s + w.wageRate, 0) / Math.max(1, workers.length)))} icon={IndianRupee} tone="sky" />
      </div>
      <div className="rounded-lg border border-border bg-surface overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-surface-muted/80 border-b border-border text-[11px] uppercase text-text-secondary">
            <tr>
              <th className="px-3.5 py-2.5">Activity</th>
              <th className="px-3 py-2.5">Category</th>
              <th className="px-3 py-2.5">Completed Qty</th>
              <th className="px-3 py-2.5">Est. Crew</th>
              <th className="px-3 py-2.5">Output / Crew-Day</th>
              <th className="px-3.5 py-2.5">Progress</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {activities.slice(0, 20).map((a) => (
              <tr key={a.id} className="hover:bg-surface-muted/40">
                <td className="px-3.5 py-2.5 font-semibold text-text">{a.name}</td>
                <td className="px-3 py-2.5 text-text-secondary">{a.category}</td>
                <td className="px-3 py-2.5 font-mono-tech">{a.completedQty} {a.unit}</td>
                <td className="px-3 py-2.5 font-mono-tech">{a.requiredWorkers}</td>
                <td className="px-3 py-2.5 font-mono-tech text-primary font-semibold">
                  {(a.completedQty / Math.max(1, a.requiredWorkers * 3)).toFixed(2)} {a.unit}/wd
                </td>
                <td className="px-3.5 py-2.5 font-mono-tech">{a.progress}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function LabourTransfersPage() {
  const data = useLiveQuery(() => db.labourTransfers.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const sName = (id: string) => sites.find((s) => s.id === id)?.name ?? '—';
  const columns: ColumnDef<LabourTransfer, unknown>[] = [
    { accessorKey: 'code', header: 'Transfer No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'transferDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'sourceSiteId', header: 'From Site', cell: ({ row }) => sName(row.original.sourceSiteId) },
    { accessorKey: 'destinationSiteId', header: 'To Site', cell: ({ row }) => sName(row.original.destinationSiteId) },
    { id: 'cnt', header: 'Workers', cell: ({ row }) => <span className="font-mono-tech">{row.original.workerIds.length}</span> },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<LabourTransfer>
      title="Labour Site Transfers"
      description="Inter-site workforce transfers preserving historical attendance records."
      entityName="Transfer"
      refPrefix="LTR"
      table={db.labourTransfers}
      data={data}
      columns={columns}
      hasSiteFilter={false}
      canApprove
      approveStatus="received"
      statusOptions={['requested', 'approved', 'transferred', 'received', 'cancelled']}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'From', key: 'from' }, { header: 'To', key: 'to' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, date: r.transferDate, from: sName(r.sourceSiteId), to: sName(r.destinationSiteId), status: r.status })}
      disableCreate
    />
  );
}

export function WageSettlementsPage({ mode = 'weekly' }: { mode?: 'daily' | 'weekly' | 'outstanding' }) {
  const data = useLiveQuery(() => db.wageSettlements.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const sName = (id: string) => sites.find((s) => s.id === id)?.name ?? '—';

  const columns: ColumnDef<WageSettlement, unknown>[] = [
    { accessorKey: 'code', header: 'Ref No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { id: 'period', header: 'Period', cell: ({ row }) => `${formatDate(row.original.periodStart, 'dd MMM')} – ${formatDate(row.original.periodEnd, 'dd MMM')}` },
    { accessorKey: 'siteId', header: 'Site', cell: ({ row }) => sName(row.original.siteId) },
    { accessorKey: 'workerCount', header: 'Workers', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}</span> },
    { accessorKey: 'grossWages', header: 'Gross', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'advanceRecovery', header: 'Adv. Rec.', cell: ({ getValue }) => <span className="tabular-nums text-amber-600">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'netPayable', header: 'Net Payable', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'outstandingAmount', header: 'Outstanding', cell: ({ getValue }) => <span className="tabular-nums font-semibold text-red-600">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <CrudModulePage<WageSettlement>
      title={mode === 'daily' ? 'Daily Wages Register' : mode === 'outstanding' ? 'Outstanding Labour Wages' : 'Weekly Wage Settlements'}
      description="Wage processing using integer paise precision with advance recovery and duplicate-settlement protection."
      entityName="Wage Settlement"
      refPrefix="SET"
      table={db.wageSettlements}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="approved"
      filterFn={(r) => (mode === 'outstanding' ? r.outstandingAmount > 0 : mode === 'daily' ? r.settlementType === 'daily' : true)}
      statusOptions={['calculated', 'under_review', 'approved', 'partially_paid', 'paid']}
      summaryBar={(rows) => (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard label="Total Gross Wages" value={formatINRCompact(rows.reduce((s, r) => s + r.grossWages, 0))} icon={IndianRupee} tone="teal" />
          <KpiCard label="Net Payable" value={formatINRCompact(rows.reduce((s, r) => s + r.netPayable, 0))} icon={IndianRupee} tone="sky" />
          <KpiCard label="Paid Amount" value={formatINRCompact(rows.reduce((s, r) => s + r.paidAmount, 0))} icon={IndianRupee} tone="emerald" />
          <KpiCard label="Outstanding Balance" value={formatINRCompact(rows.reduce((s, r) => s + r.outstandingAmount, 0))} icon={IndianRupee} tone="red" />
        </div>
      )}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Site', key: 'site' }, { header: 'Workers', key: 'workers' }, { header: 'Gross', key: 'gross' }, { header: 'Net', key: 'net' }, { header: 'Paid', key: 'paid' }, { header: 'Outstanding', key: 'out' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, site: sName(r.siteId), workers: r.workerCount, gross: r.grossWages, net: r.netPayable, paid: r.paidAmount, out: r.outstandingAmount, status: r.status })}
      disableCreate
    />
  );
}

export function PieceRatePage() {
  const data = useLiveQuery(() => db.pieceRateAgreements.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<PieceRateAgreement, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'description', header: 'Work Package' },
    { id: 'qty', header: 'Certified / Agreed', cell: ({ row }) => <span className="font-mono-tech">{row.original.certifiedQty} / {row.original.agreedQty} {row.original.unit}</span> },
    { accessorKey: 'ratePerUnit', header: 'Rate', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'grossEarnings', header: 'Earnings', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'paidAmount', header: 'Paid', cell: ({ getValue }) => <span className="tabular-nums text-emerald-700 dark:text-emerald-400">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<PieceRateAgreement>
      title="Piece-Rate Labour Agreements"
      description="Quantity-certified piece-rate work packages avoiding double payment with daily wages."
      entityName="Piece-Rate"
      refPrefix="PRW"
      table={db.pieceRateAgreements}
      data={data}
      columns={columns}
      sites={sites}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Package', key: 'desc' }, { header: 'Earnings', key: 'earn' }, { header: 'Paid', key: 'paid' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, desc: r.description, earn: r.grossEarnings, paid: r.paidAmount, status: r.status })}
      disableCreate
    />
  );
}

export function LabourAdvancesPage() {
  const data = useLiveQuery(() => db.labourAdvances.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const wName = (id: string) => workers.find((w) => w.id === id)?.name ?? '—';
  const columns: ColumnDef<LabourAdvance, unknown>[] = [
    { accessorKey: 'code', header: 'Adv No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'advanceDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'workerId', header: 'Worker', cell: ({ row }) => wName(row.original.workerId) },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'recoveredAmount', header: 'Recovered', cell: ({ getValue }) => <span className="tabular-nums text-emerald-700">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'outstandingAmount', header: 'Balance', cell: ({ getValue }) => <span className="tabular-nums text-amber-600 font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<LabourAdvance>
      title="Labour Advances & Recovery"
      description="Track advances paid to workers and ensure recovery never exceeds outstanding advance balance."
      entityName="Advance"
      refPrefix="ADV"
      table={db.labourAdvances}
      data={data}
      columns={columns}
      sites={sites}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Worker', key: 'worker' }, { header: 'Amount', key: 'amt' }, { header: 'Recovered', key: 'rec' }, { header: 'Balance', key: 'bal' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, worker: wName(r.workerId), amt: r.amount, rec: r.recoveredAmount, bal: r.outstandingAmount, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'workerId', label: 'Worker', type: 'select', required: true, options: workers.map((w) => ({ value: w.id, label: `${w.name} (${w.code})` })) },
        { name: 'advanceDate', label: 'Advance Date', type: 'date', required: true },
        { name: 'amount', label: 'Advance Amount (INR)', type: 'number', required: true, min: 100 },
        { name: 'paymentMethod', label: 'Payment Method', type: 'select', defaultValue: 'Cash', options: ['Cash', 'UPI', 'Bank Transfer', 'Cheque'].map((v) => ({ value: v, label: v })) },
        { name: 'reason', label: 'Reason', type: 'text', required: true },
      ]}
      beforeSave={(v) => ({ ...v, recoveredAmount: 0, outstandingAmount: Number(v.amount || 0), status: 'paid' })}
    />
  );
}

export function WagePaymentsPage() {
  const data = useLiveQuery(() => db.wagePayments.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<WagePayment, unknown>[] = [
    { accessorKey: 'code', header: 'Payment No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'referenceNo', header: 'Demo Ref' },
    { accessorKey: 'paymentMethod', header: 'Method' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<WagePayment>
      title="Wage Payments Register"
      description="Confirmed demonstration wage payment transactions (no real bank transfers executed)."
      entityName="Payment"
      refPrefix="WPAY"
      table={db.wagePayments}
      data={data}
      columns={columns}
      sites={sites}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Method', key: 'method' }, { header: 'Amount', key: 'amt' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, date: r.paymentDate, method: r.paymentMethod, amt: r.amount, status: r.status })}
      disableCreate
    />
  );
}

export function EmployeePayrollPage() {
  const data = useLiveQuery(() => db.employeeSalaries.toArray(), []) ?? [];
  const columns: ColumnDef<EmployeeSalary, unknown>[] = [
    { accessorKey: 'code', header: 'Payslip No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'staffName', header: 'Employee' },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'month', header: 'Month' },
    { accessorKey: 'basicSalary', header: 'Basic', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'netSalary', header: 'Net Salary', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<EmployeeSalary>
      title="Employee Salary Register"
      description="Monthly demonstration payroll for civil engineers, supervisors, and office staff (non-statutory)."
      entityName="Salary"
      refPrefix="SAL"
      table={db.employeeSalaries}
      data={data}
      columns={columns}
      hasSiteFilter={false}
      canApprove
      approveStatus="approved"
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Employee', key: 'name' }, { header: 'Month', key: 'month' }, { header: 'Net Salary', key: 'net' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, name: r.staffName, month: r.month, net: r.netSalary, status: r.status })}
      disableCreate
    />
  );
}
