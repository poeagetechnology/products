import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader, DemoBanner } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatCapacity, formatEnergy, formatINR } from '@/utils/format';

export function SolarEstimatesPage() {
  const navigate = useNavigate();
  const estimates = useLiveQuery(() => db.solarSystemEstimates.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const rows = estimates.map((e) => ({ ...e, customerName: cusMap.get(e.customerId) || '—' }));
  type Row = (typeof rows)[number];

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: 'refNumber', header: 'Estimate ID', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer', cell: ({ row }) => <span className="font-medium">{row.original.customerName}</span> },
    { accessorKey: 'systemCategory', header: 'Category' },
    { accessorKey: 'dcCapacityKwp', header: 'DC Array', cell: ({ row }) => <span className="tabular-nums font-medium">{formatCapacity(row.original.dcCapacityKwp, 'kWp')}</span> },
    { accessorKey: 'acCapacityKw', header: 'AC Inverter', cell: ({ row }) => <span className="tabular-nums">{formatCapacity(row.original.acCapacityKw, 'kW')}</span> },
    { accessorKey: 'annualGenerationKwh', header: 'Illus. Annual kWh', cell: ({ row }) => <span className="tabular-nums">{formatEnergy(row.original.annualGenerationKwh)}</span> },
    { accessorKey: 'totalEstimatedCostPaise', header: 'Est. Cost', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.totalEstimatedCostPaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <DemoBanner message="All solar capacity and energy generation estimates are illustrative scenarios — not guaranteed outputs or engineering designs." />
      <PageHeader
        title="Solar System Estimates"
        description="Illustrative system sizing, energy assumptions, and commercial cost estimates."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Solar System Estimates' }]}
        actions={
          <Button onClick={() => navigate('/solar-estimates/new')}>
            <Plus className="h-4 w-4" /> New System Estimate
          </Button>
        }
      />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search estimate ID, customer..." />
    </div>
  );
}
