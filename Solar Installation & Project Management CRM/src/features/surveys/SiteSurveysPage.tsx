import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader, DemoBanner } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/format';

export function SiteSurveysPage() {
  const surveys = useLiveQuery(() => db.siteSurveys.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const empMap = new Map(employees.map((e) => [e.id, e.name]));

  const rows = surveys.map((s) => ({
    ...s,
    customerName: cusMap.get(s.customerId) || '—',
    engineerName: s.assignedEngineerId ? empMap.get(s.assignedEngineerId) || '—' : '—',
  }));
  type Row = (typeof rows)[number];

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: 'refNumber', header: 'Survey ID', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer', cell: ({ row }) => <span className="font-medium">{row.original.customerName}</span> },
    { accessorKey: 'roofCategory', header: 'Roof Type' },
    { accessorKey: 'availableAreaSqFt', header: 'Area', cell: ({ row }) => <span className="tabular-nums">{row.original.availableAreaSqFt} sq ft</span> },
    { accessorKey: 'engineerName', header: 'Assigned Engineer' },
    { accessorKey: 'surveyDate', header: 'Survey Date', cell: ({ row }) => formatDate(row.original.surveyDate) },
    { accessorKey: 'shadingObservations', header: 'Observations' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <DemoBanner message="Site survey records document observations only. They do not certify roof structural suitability or electrical safety." />
      <PageHeader
        title="Site Surveys"
        description="Track site assessment documentation, customer-reported roof details, and fictional review statuses."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Site Surveys' }]}
      />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search survey ID, customer, roof type..." />
    </div>
  );
}
