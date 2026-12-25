import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR } from '@/utils/format';
import type { FeeStructure } from '@/types/entities';

export function FeeStructuresPage() {
  const structures = useLiveQuery(() => db.feeStructures.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const columns = useMemo<ColumnDef<FeeStructure, any>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'courseId', header: 'Course', cell: ({ getValue }) => courses.find((c) => c.id === getValue())?.name ?? '—' },
      { accessorKey: 'branchId', header: 'Branch', cell: ({ getValue }) => branches.find((b) => b.id === getValue())?.city ?? '—' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-num font-semibold">{formatINR(getValue())}</span> },
      { accessorKey: 'dueRule', header: 'Installment Rule' },
      { accessorKey: 'effectiveDate', header: 'Effective', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    [courses, branches]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Fee Structures" description="Versioned fee structures across courses and branches." />
      <DataTable data={structures} columns={columns} exportTitle="Fee Structures" exportFilename="poeage-fee-structures" />
    </div>
  );
}
