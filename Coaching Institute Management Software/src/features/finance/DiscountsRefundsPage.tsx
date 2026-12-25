import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { formatDate, formatINR } from '@/utils/format';
import type { DiscountOrScholarship, RefundRecord } from '@/types/entities';

export function DiscountsRefundsPage() {
  const [tab, setTab] = useState<'discounts' | 'refunds'>('discounts');
  const discounts = useLiveQuery(() => db.discounts.toArray(), []) ?? [];
  const refunds = useLiveQuery(() => db.refunds.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];

  const discCols = useMemo<ColumnDef<DiscountOrScholarship, any>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'name', header: 'Scheme' },
      { accessorKey: 'kind', header: 'Type' },
      { accessorKey: 'studentId', header: 'Student', cell: ({ getValue }) => students.find((s) => s.id === getValue())?.name ?? '—' },
      { accessorKey: 'awardedAmountPaise', header: 'Awarded', cell: ({ getValue }) => <span className="font-num font-semibold">{formatINR(getValue())}</span> },
      { accessorKey: 'awardDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    [students]
  );

  const refCols = useMemo<ColumnDef<RefundRecord, any>[]>(
    () => [
      { accessorKey: 'refundNo', header: 'Refund ID', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'studentId', header: 'Student', cell: ({ getValue }) => students.find((s) => s.id === getValue())?.name ?? '—' },
      { accessorKey: 'requestedPaise', header: 'Requested', cell: ({ getValue }) => <span className="font-num">{formatINR(getValue())}</span> },
      { accessorKey: 'approvedPaise', header: 'Approved', cell: ({ getValue }) => <span className="font-num font-semibold">{formatINR(getValue())}</span> },
      { accessorKey: 'reason', header: 'Reason' },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    [students]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Discounts, Scholarships & Refunds"
        description="Approved concessions, merit awards, and withdrawal refund records."
        actions={
          <>
            <Button size="sm" variant={tab === 'discounts' ? 'primary' : 'outline'} onClick={() => setTab('discounts')}>Discounts ({discounts.length})</Button>
            <Button size="sm" variant={tab === 'refunds' ? 'primary' : 'outline'} onClick={() => setTab('refunds')}>Refunds ({refunds.length})</Button>
          </>
        }
      />
      {tab === 'discounts' ? (
        <DataTable data={discounts} columns={discCols} exportTitle="Discounts & Scholarships" exportFilename="poeage-discounts" />
      ) : (
        <DataTable data={refunds} columns={refCols} exportTitle="Refund Records" exportFilename="poeage-refunds" />
      )}
    </div>
  );
}
