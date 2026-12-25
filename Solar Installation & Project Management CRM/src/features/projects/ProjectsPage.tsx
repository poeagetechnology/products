import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SelectNative } from '@/components/ui/input';
import { formatCapacity, formatDate, formatINR } from '@/utils/format';

export function ProjectsPage() {
  const navigate = useNavigate();
  const { selectedBranchId } = useAppStore();
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const [statusFilter, setStatusFilter] = useState('all');
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const empMap = new Map(employees.map((e) => [e.id, e.name]));

  const rows = useMemo(
    () =>
      projects
        .filter((p) => (selectedBranchId === 'all' || p.branchId === selectedBranchId) && (statusFilter === 'all' || p.status === statusFilter))
        .map((p) => ({
          ...p,
          customerName: cusMap.get(p.customerId) || '—',
          pmName: p.projectManagerId ? empMap.get(p.projectManagerId) || '—' : '—',
        })),
    [projects, selectedBranchId, statusFilter, cusMap, empMap]
  );

  type Row = (typeof rows)[number];

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: 'refNumber', header: 'Project ID', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    {
      accessorKey: 'name',
      header: 'Project',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.name}</div>
          <div className="text-[11px] text-muted-foreground">{row.original.customerName}</div>
        </div>
      ),
    },
    { accessorKey: 'plannedDcKwp', header: 'DC Capacity', cell: ({ row }) => <span className="tabular-nums font-medium">{formatCapacity(row.original.plannedDcKwp, 'kWp', 1)}</span> },
    { accessorKey: 'pmName', header: 'Manager' },
    { accessorKey: 'contractValuePaise', header: 'Value', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.contractValuePaise)}</span> },
    { accessorKey: 'materialReadiness', header: 'Materials', cell: ({ row }) => <StatusBadge status={row.original.materialReadiness} /> },
    {
      accessorKey: 'progressPct',
      header: 'Progress',
      cell: ({ row }) => (
        <div className="flex items-center gap-2 min-w-[90px]">
          <div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: `${row.original.progressPct}%` }} />
          </div>
          <span className="text-xs tabular-nums w-8 text-right">{row.original.progressPct}%</span>
        </div>
      ),
    },
    { accessorKey: 'targetCompletionDate', header: 'Target Date', cell: ({ row }) => formatDate(row.original.targetCompletionDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Installation Projects"
        description="End-to-end solar EPC project portfolio tracking capacity, readiness, milestones, and documentation."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Installation Projects' }]}
      />
      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search project ID, name, customer..."
        onRowClick={(r) => navigate(`/projects/${r.id}`)}
        exportFilename="poeage-installation-projects"
        exportHeaders={['Project ID', 'Name', 'Customer', 'Category', 'DC kWp', 'AC kW', 'Value (INR)', 'Progress %', 'Status']}
        exportRowMapper={(r) => [r.refNumber, r.name, r.customerName, r.systemCategory, r.plannedDcKwp, r.plannedAcKw, r.contractValuePaise / 100, r.progressPct, r.status]}
        toolbarExtra={
          <SelectNative value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44 h-9">
            <option value="all">All Stages</option>
            <option value="Approved">Approved</option>
            <option value="Documentation Review">Documentation Review</option>
            <option value="Material Planning">Material Planning</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Installation In Progress">Installation In Progress</option>
            <option value="Handover Pending">Handover Pending</option>
            <option value="Completed">Completed</option>
          </SelectNative>
        }
      />
    </div>
  );
}
