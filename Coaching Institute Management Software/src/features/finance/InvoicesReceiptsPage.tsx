import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/common/Button';
import { generateFeeReceiptPDF } from '@/services/export.service';
import { formatDate, formatINR } from '@/utils/format';
import type { Payment } from '@/types/entities';

export function InvoicesReceiptsPage() {
  const payments = useLiveQuery(() => db.payments.reverse().toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get('default'), []);

  const columns = useMemo<ColumnDef<Payment, any>[]>(
    () => [
      { accessorKey: 'receiptNo', header: 'Receipt No', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'studentId', header: 'Student', cell: ({ getValue }) => students.find((s) => s.id === getValue())?.name ?? getValue() },
      { accessorKey: 'paymentDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'method', header: 'Method' },
      { accessorKey: 'transactionRef', header: 'Ref No' },
      { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-num font-bold text-emerald-600">{formatINR(getValue())}</span> },
      {
        id: 'actions',
        header: 'Receipt',
        cell: ({ row }) => (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const stu = students.find((s) => s.id === row.original.studentId);
              const dem = demands.find((d) => d.id === row.original.feeDemandId);
              if (stu && dem && settings) generateFeeReceiptPDF({ settings, student: stu, demand: dem, payment: row.original });
            }}
          >
            <Download className="h-3.5 w-3.5" /> PDF
          </Button>
        ),
      },
    ],
    [students, demands, settings]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Invoices & Payment Receipts" description="Download demonstration PDF receipts for posted fee payments." />
      <DataTable data={payments} columns={columns} exportTitle="Payment Receipts" exportFilename="poeage-receipts" />
    </div>
  );
}
