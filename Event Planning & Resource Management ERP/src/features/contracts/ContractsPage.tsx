import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { generateBrandedPdf } from '@/utils/export';
import { formatDate, formatINR, formatPdfINR } from '@/utils/format';
import type { Contract } from '@/types/erp';

export function ContractsPage() {
  const contracts = useLiveQuery(() => db.contracts.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];

  const downloadContract = async (c: Contract) => {
    const cli = clients.find((x) => x.id === c.clientId);
    const evt = events.find((x) => x.id === c.eventId);
    await generateBrandedPdf({
      title: 'Event Service Contract (Demo)',
      subtitle: c.title,
      refNumber: c.refNumber,
      metaPairs: [
        { label: 'Client', value: cli?.companyName || '—' },
        { label: 'Event', value: evt?.name || '—' },
        { label: 'Agreement Date', value: formatDate(c.agreementDate) },
        { label: 'Contract Value', value: formatPdfINR(c.contractValuePaise) },
        { label: 'Deposit Required', value: formatPdfINR(c.depositRequiredPaise) },
        { label: 'Status', value: c.status },
      ],
      headers: ['Milestone', 'Percentage', 'Amount', 'Due Date', 'Invoiced'],
      rows: c.milestones.map((m) => [m.title, `${m.percentage}%`, formatPdfINR(m.amountPaise), formatDate(m.dueDate), m.invoiced ? 'Yes' : 'No']),
      filename: `${c.refNumber.toLowerCase()}.pdf`,
    });
    toast.success('Contract preview PDF downloaded');
  };

  const columns = useMemo<ColumnDef<Contract, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Contract ID', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => clients.find((x) => x.id === row.original.clientId)?.companyName || '—' },
      { accessorKey: 'title', header: 'Contract Title', cell: ({ row }) => <div className="max-w-[220px] truncate font-medium">{row.original.title}</div> },
      { accessorKey: 'agreementDate', header: 'Agreement Date', cell: ({ row }) => formatDate(row.original.agreementDate) },
      { accessorKey: 'contractValuePaise', header: 'Contract Value', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.contractValuePaise)}</span> },
      { accessorKey: 'depositRequiredPaise', header: 'Deposit Req.', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.depositRequiredPaise)}</span> },
      { accessorKey: 'depositRecordedPaise', header: 'Deposit Rec.', cell: ({ row }) => <span className="tabular-nums text-status-success">{formatINR(row.original.depositRecordedPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'pdf',
        header: 'Preview',
        enableSorting: false,
        cell: ({ row }) => (
          <button type="button" onClick={() => downloadContract(row.original)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-secondary">
            <FileDown className="h-3 w-3" /> PDF
          </button>
        ),
      },
    ],
    [clients, events],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Event Contracts"
        description="Structured event agreements and payment milestones. Approvals are manually recorded demo statuses — not legally binding signatures."
      />
      <DataTable
        data={contracts}
        columns={columns}
        searchPlaceholder="Search contract ID, title…"
        exportTitle="Event Contracts"
        exportHeaders={['ID', 'Title', 'Agreement Date', 'Value', 'Deposit Req', 'Status']}
        exportRow={(c) => [c.refNumber, c.title, c.agreementDate, c.contractValuePaise / 100, c.depositRequiredPaise / 100, c.status]}
        filters={[{ key: 'status', label: 'Status', options: ['Draft', 'Internal Review', 'Client Review', 'Approval Recorded', 'Active', 'Completed', 'Cancelled'].map((s) => ({ label: s, value: s })) }]}
      />
    </div>
  );
}
