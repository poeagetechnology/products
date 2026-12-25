import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { calculateBomShortage } from '@/domain/projects/calculations';
import { PageHeader, DemoBanner } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatCapacity, formatDate, formatINR } from '@/utils/format';

export function EngineeringDocumentsPage() {
  const docs = useLiveQuery(() => db.engineeringDocuments.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const pMap = new Map(projects.map((p) => [p.id, p.name]));
  const rows = docs.map((d) => ({ ...d, projectName: pMap.get(d.projectId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'title', header: 'Document Title', cell: ({ row }) => <span className="font-medium">{row.original.title}</span> },
    { accessorKey: 'projectName', header: 'Project' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'revision', header: 'Revision', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.revision}</span> },
    { accessorKey: 'preparedBy', header: 'Prepared By' },
    { accessorKey: 'submissionDate', header: 'Submitted', cell: ({ row }) => formatDate(row.original.submissionDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <DemoBanner message="Engineering document references are fictional tracking placeholders — not certified construction drawings." />
      <PageHeader title="Engineering Documents" description="Track project document references, revisions, and simulated review statuses." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Engineering Documents' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search documents..." />
    </div>
  );
}

export function BillOfMaterialsPage() {
  const bom = useLiveQuery(() => db.bomItems.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const pMap = new Map(projects.map((p) => [p.id, p.name]));
  const rows = bom.map((b) => ({ ...b, projectName: pMap.get(b.projectId) || '—', shortage: calculateBomShortage(b) }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'projectName', header: 'Project', cell: ({ row }) => <span className="font-medium">{row.original.projectName}</span> },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'sku', header: 'SKU', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.sku}</span> },
    { accessorKey: 'requiredQty', header: 'Req' },
    { accessorKey: 'reservedQty', header: 'Res' },
    { accessorKey: 'issuedQty', header: 'Issued' },
    { accessorKey: 'shortage', header: 'Shortage', cell: ({ row }) => <span className={`tabular-nums font-semibold ${row.original.shortage > 0 ? 'text-[#DC2626]' : 'text-[#15803D]'}`}>{row.original.shortage}</span> },
    { accessorKey: 'unitCostPaise', header: 'Est. Total', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.requiredQty * row.original.unitCostPaise)}</span> },
  ];
  return (
    <div>
      <PageHeader title="Bill of Materials" description="Approved material requirements, allocations, and shortages across active installation projects." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Bill of Materials' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search project, SKU, product..." />
    </div>
  );
}

export function ProjectTasksPage() {
  const tasks = useLiveQuery(() => db.projectTasks.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const pMap = new Map(projects.map((p) => [p.id, p.name]));
  const eMap = new Map(employees.map((e) => [e.id, e.name]));
  const rows = tasks.map((t) => ({ ...t, projectName: pMap.get(t.projectId) || '—', assignee: t.assignedEmployeeId ? eMap.get(t.assignedEmployeeId) || '—' : 'Unassigned' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'title', header: 'Task', cell: ({ row }) => <span className="font-medium">{row.original.title}</span> },
    { accessorKey: 'projectName', header: 'Project' },
    { accessorKey: 'assignee', header: 'Assigned To' },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Project Tasks & Milestones" description="Track project task assignments, due dates, and milestone completion." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Project Tasks & Milestones' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search tasks..." />
    </div>
  );
}

export function UtilityApplicationsPage() {
  const apps = useLiveQuery(() => db.utilityApplications.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = apps.map((a) => ({ ...a, customerName: cMap.get(a.customerId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Ref #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'applicationType', header: 'Type' },
    { accessorKey: 'utilityProviderName', header: 'Provider (Demo Text)' },
    { accessorKey: 'utilityRefMasked', header: 'Masked Ref', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.utilityRefMasked}</span> },
    { accessorKey: 'applicationDate', header: 'Date', cell: ({ row }) => formatDate(row.original.applicationDate) },
    { accessorKey: 'status', header: 'Recorded Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <DemoBanner message="Simulated Manual Tracking Only — No real electricity provider submission or integration occurs." />
      <PageHeader title="Utility Application Tracking" description="Manually record demo utility application references, checklists, and simulated status updates." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Utility Applications' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search ref #, customer..." />
    </div>
  );
}

export function SubsidyApplicationsPage() {
  const apps = useLiveQuery(() => db.subsidyApplications.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = apps.map((a) => ({ ...a, customerName: cMap.get(a.customerId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Ref #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'schemeName', header: 'Illustrative Scheme (Fictional)' },
    { accessorKey: 'hypotheticalAmountPaise', header: 'Hypothetical Amt', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.hypotheticalAmountPaise)}</span> },
    { accessorKey: 'followUpDate', header: 'Follow-up', cell: ({ row }) => formatDate(row.original.followUpDate) },
    { accessorKey: 'status', header: 'Recorded Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <DemoBanner message="Fictional Subsidy Records — Separate from customer receivables. No real government portal submission occurs." />
      <PageHeader title="Subsidy Application Tracking" description="Track hypothetical demonstration subsidy records independently of customer invoices." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Subsidy Applications' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search ref #, customer..." />
    </div>
  );
}

export function CommissioningHandoverPage() {
  const records = useLiveQuery(() => db.commissioningRecords.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = records.map((r) => ({ ...r, customerName: cMap.get(r.customerId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Handover #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'installedDcKwp', header: 'Installed DC', cell: ({ row }) => <span className="tabular-nums font-medium">{formatCapacity(row.original.installedDcKwp)}</span> },
    { accessorKey: 'installedAcKw', header: 'Installed AC', cell: ({ row }) => <span className="tabular-nums">{formatCapacity(row.original.installedAcKw, 'kW')}</span> },
    { accessorKey: 'verificationDocRef', header: 'Verification Ref', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.verificationDocRef || '—'}</span> },
    { accessorKey: 'completionDate', header: 'Date', cell: ({ row }) => formatDate(row.original.completionDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <DemoBanner message="Handover checklists are administrative demonstration records — they do not certify electrical safety or compliance." />
      <PageHeader title="Commissioning & Handover" description="Administrative completion records, serial reconciliation, and customer handover documents." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Commissioning & Handover' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search handover records..." />
    </div>
  );
}
