import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';

export function SitesPage() {
  const sites = useLiveQuery(() => db.customerSites.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const rows = sites.map((s) => ({ ...s, customerName: cusMap.get(s.customerId) || '—' }));
  type Row = (typeof rows)[number];

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: 'refNumber', header: 'Site ID', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'siteName', header: 'Site Name', cell: ({ row }) => <span className="font-medium">{row.original.siteName}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'propertyCategory', header: 'Category' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'roofType', header: 'Roof Type' },
    { accessorKey: 'availableAreaSqFt', header: 'Available Area', cell: ({ row }) => <span className="tabular-nums">{row.original.availableAreaSqFt} sq ft</span> },
    { accessorKey: 'utilityRefMasked', header: 'Utility Ref (Demo)', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.utilityRefMasked}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Customer Sites"
        description="Installation sites linked to customer accounts with masked demonstration utility references."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Customer Sites' }]}
      />
      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search site ID, name, city..."
        exportFilename="poeage-customer-sites"
        exportHeaders={['Site ID', 'Site Name', 'Customer', 'Category', 'City', 'Roof Type', 'Area (sq ft)', 'Status']}
        exportRowMapper={(r) => [r.refNumber, r.siteName, r.customerName, r.propertyCategory, r.city, r.roofType, r.availableAreaSqFt, r.status]}
      />
    </div>
  );
}
