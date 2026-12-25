import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR } from '@/utils/format';
import type { ReferralRecord } from '@/types/entities';

export function ReferralsPage() {
  const referrals = useLiveQuery(() => db.referrals.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];

  const columns = useMemo<ColumnDef<ReferralRecord, any>[]>(
    () => [
      { accessorKey: 'referralCode', header: 'Code', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'referrerName', header: 'Referrer', cell: ({ row }) => `${row.original.referrerName} (${row.original.referrerType})` },
      { accessorKey: 'referredName', header: 'Referred Lead' },
      { accessorKey: 'courseId', header: 'Course', cell: ({ getValue }) => courses.find((c) => c.id === getValue())?.code ?? '—' },
      { accessorKey: 'referralDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'rewardPaise', header: 'Reward', cell: ({ getValue }) => <span className="font-num">{formatINR(getValue())}</span> },
      { accessorKey: 'admissionStatus', header: 'Admission', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      { accessorKey: 'rewardStatus', header: 'Reward Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    [courses]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Referral Management" description="Track student, alumni, and guardian referrals and reward approvals." />
      <DataTable data={referrals} columns={columns} exportTitle="Referral Report" exportFilename="poeage-referrals" />
    </div>
  );
}
