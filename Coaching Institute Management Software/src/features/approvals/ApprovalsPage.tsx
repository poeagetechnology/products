import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, X } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { logActivity } from '@/services/activity.service';
import { formatDate, formatINR } from '@/utils/format';
import type { ApprovalRequest } from '@/types/entities';

export function ApprovalsPage() {
  const approvals = useLiveQuery(() => db.approvals.reverse().toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const decide = async (req: ApprovalRequest, status: 'Approved' | 'Rejected') => {
    await db.approvals.update(req.id, { status, decisionDate: BRAND.demoReferenceDate, decisionReason: `${status} via Central Approval Queue.` });
    await logActivity({ module: 'Approvals', action: `${status} Request`, relatedRecord: req.requestNo, description: `${status} ${req.module}: ${req.relatedLabel}.`, branchId: req.branchId });
    toast.success(`${req.requestNo} ${status.toLowerCase()}.`);
  };

  const columns = useMemo<ColumnDef<ApprovalRequest, any>[]>(
    () => [
      { accessorKey: 'requestNo', header: 'Request ID', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'module', header: 'Module' },
      { accessorKey: 'relatedLabel', header: 'Details' },
      { accessorKey: 'branchId', header: 'Branch', cell: ({ getValue }) => branches.find((b) => b.id === getValue())?.city ?? '—' },
      { accessorKey: 'requestedBy', header: 'Requested By' },
      { accessorKey: 'requestDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => getValue() ? <span className="font-num">{formatINR(getValue())}</span> : '—' },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Decision',
        cell: ({ row }) =>
          row.original.status === 'Pending' ? (
            <div className="flex gap-1">
              <Button variant="success" size="sm" onClick={() => decide(row.original, 'Approved')}><Check className="h-3.5 w-3.5" /></Button>
              <Button variant="danger" size="sm" onClick={() => decide(row.original, 'Rejected')}><X className="h-3.5 w-3.5" /></Button>
            </div>
          ) : null,
      },
    ],
    [branches]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Central Approval System" description="Review discounts, scholarships, refunds, payroll, leave, certificates, and batch transfers." />
      <DataTable data={approvals} columns={columns} exportTitle="Approval Queue" exportFilename="poeage-approvals" />
    </div>
  );
}
