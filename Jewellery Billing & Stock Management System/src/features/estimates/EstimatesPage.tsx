import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { formatINR, formatDate } from '@/utils/format';
import type { Estimate } from '@/types';
import { PageHeader, Badge, Button, statusToBadgeTone } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';

export const EstimatesPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useUIStore((s) => s.selectedBranchId);
  const estimates = useLiveQuery(() => db.estimates.toArray(), [], []);

  const scoped = useMemo(
    () =>
      estimates
        .filter((e) => branchId === 'ALL' || e.branchId === branchId)
        .sort((a, b) => b.estimateDate.localeCompare(a.estimateDate)),
    [estimates, branchId]
  );

  const columns = useMemo<ColumnDef<Estimate>[]>(
    () => [
      { header: 'Estimate #', accessorKey: 'estimateNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Customer', accessorKey: 'customerName' },
      { header: 'Date', accessorKey: 'estimateDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Expiry', accessorKey: 'expiryDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Metal Value', accessorKey: 'metalValuePaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Making', accessorKey: 'makingChargeValuePaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Estimated Total', accessorKey: 'estimatedTotalPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>()}</Badge> },
    ],
    []
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Estimates & Quotations"
        subtitle="Pre-sales quotations that do not deduct physical stock or recognise revenue."
        actions={
          <Button size="sm" onClick={() => navigate('/pos')}>
            <Plus className="h-3.5 w-3.5" /> New Estimate in POS
          </Button>
        }
      />
      <DataTable
        data={scoped}
        columns={columns}
        searchPlaceholder="Search estimate # or customer…"
        exportTitle="Estimates Register"
        exportHeaders={['Estimate #', 'Customer', 'Date', 'Total (₹)', 'Status']}
        exportRowMapper={(e) => [e.estimateNumber, e.customerName, formatDate(e.estimateDate), (e.estimatedTotalPaise / 100).toFixed(2), e.status]}
      />
    </div>
  );
};
