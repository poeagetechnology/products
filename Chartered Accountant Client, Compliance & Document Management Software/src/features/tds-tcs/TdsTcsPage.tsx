import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { formatDate, formatINR, maskPAN } from '@/utils/format';

export function TdsTcsPage() {
  const [tab, setTab] = useState<'returns' | 'transactions'>('returns');
  const returns = useLiveQuery(() => db.tdsReturns.filter((r) => !r.isArchived).toArray(), []) ?? [];
  const txns = useLiveQuery(() => db.tdsTransactions.filter((t) => !t.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.tradeName])), [clients]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="TDS & TCS Compliance"
        description="Quarterly Forms 24Q, 26Q, 27Q, 27EQ, deductee transactions, and deposit reconciliation."
        badge="Configurable Rates"
      />
      <div className="flex gap-1 border-b border-border pb-2">
        <button type="button" onClick={() => setTab('returns')} className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === 'returns' ? 'bg-navy text-white' : 'text-muted-foreground hover:bg-muted'}`}>
          Quarterly Returns ({returns.length})
        </button>
        <button type="button" onClick={() => setTab('transactions')} className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === 'transactions' ? 'bg-navy text-white' : 'text-muted-foreground hover:bg-muted'}`}>
          Deduction Transactions ({txns.length})
        </button>
      </div>
      {tab === 'returns' ? (
        <DataTable
          data={returns}
          exportTitle="TDS Quarterly Returns"
          exportFilename="poeage-ca-tds-returns"
          columns={[
            { accessorKey: 'referenceNo', header: 'Ref' },
            { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
            { accessorKey: 'tan', header: 'TAN', cell: ({ row }) => <span className="font-mono text-xs">{row.original.tan}</span> },
            { accessorKey: 'returnCategory', header: 'Form' },
            { accessorKey: 'quarter', header: 'Quarter' },
            { accessorKey: 'deductionAmount', header: 'Deducted', cell: ({ row }) => formatINR(row.original.deductionAmount) },
            { accessorKey: 'depositAmount', header: 'Deposited', cell: ({ row }) => formatINR(row.original.depositAmount) },
            { id: 'diff', header: 'Diff', cell: ({ row }) => <span className={row.original.deductionAmount > row.original.depositAmount ? 'font-bold text-red-600' : 'text-emerald-600'}>{formatINR(row.original.deductionAmount - row.original.depositAmount)}</span> },
            { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          ]}
        />
      ) : (
        <DataTable
          data={txns}
          exportTitle="TDS Transactions"
          exportFilename="poeage-ca-tds-transactions"
          columns={[
            { accessorKey: 'deducteeName', header: 'Deductee' },
            { accessorKey: 'deducteePan', header: 'Masked PAN', cell: ({ row }) => <span className="font-mono text-xs">{maskPAN(row.original.deducteePan)}</span> },
            { accessorKey: 'section', header: 'Section' },
            { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => formatDate(row.original.paymentDate) },
            { accessorKey: 'grossAmount', header: 'Gross', cell: ({ row }) => formatINR(row.original.grossAmount) },
            { accessorKey: 'rate', header: 'Rate', cell: ({ row }) => `${row.original.rate}%` },
            { accessorKey: 'deductionAmount', header: 'TDS', cell: ({ row }) => formatINR(row.original.deductionAmount) },
            { accessorKey: 'challanRef', header: 'Challan' },
          ]}
        />
      )}
    </div>
  );
}
