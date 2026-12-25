import { useLiveQuery } from 'dexie-react-hooks';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { formatDate, formatINR } from '@/utils/format';

export function ServicesPage() {
  const services = useLiveQuery(() => db.services.filter((s) => !s.isArchived).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Service Catalogue" description="Standard professional fee definitions, SAC codes, billing frequencies, and configurable tax rates." />
      <DataTable
        data={services}
        exportTitle="Service Catalogue"
        exportFilename="poeage-ca-services"
        columns={[
          { accessorKey: 'code', header: 'Code' },
          { accessorKey: 'name', header: 'Service Name' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'sacCode', header: 'SAC' },
          { accessorKey: 'billingUnit', header: 'Billing Unit' },
          { accessorKey: 'standardFee', header: 'Std Fee', cell: ({ row }) => formatINR(row.original.standardFee) },
          { accessorKey: 'taxRate', header: 'GST %', cell: ({ row }) => `${row.original.taxRate}%` },
          { id: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.isActive ? 'Active' : 'Inactive'} /> },
        ]}
      />
    </div>
  );
}

export function QuotationsPage() {
  const quotes = useLiveQuery(() => db.quotations.filter((q) => !q.isArchived).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Quotations" description="Prepare fee proposals and track internal issuance, acceptance, and conversion status." />
      <DataTable
        data={quotes}
        exportTitle="Quotations"
        exportFilename="poeage-ca-quotations"
        columns={[
          { accessorKey: 'quotationNo', header: 'Quotation No' },
          { accessorKey: 'recipientName', header: 'Client / Lead' },
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
          { accessorKey: 'validUntil', header: 'Valid Until', cell: ({ row }) => formatDate(row.original.validUntil) },
          { accessorKey: 'taxableTotal', header: 'Taxable', cell: ({ row }) => formatINR(row.original.taxableTotal) },
          { accessorKey: 'taxTotal', header: 'Tax', cell: ({ row }) => formatINR(row.original.taxTotal) },
          { accessorKey: 'grandTotal', header: 'Total', cell: ({ row }) => <span className="font-semibold">{formatINR(row.original.grandTotal)}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
        ]}
      />
    </div>
  );
}

export function ExpensesPage() {
  const expenses = useLiveQuery(() => db.expenses.filter((e) => !e.isArchived).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Practice Expenses" description="Track office overheads, vendor payouts, and client-reimbursable engagement expenses." />
      <DataTable
        data={expenses}
        exportTitle="Expenses Register"
        exportFilename="poeage-ca-expenses"
        columns={[
          { accessorKey: 'expenseRef', header: 'Ref' },
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'vendor', header: 'Vendor' },
          { accessorKey: 'paymentMethod', header: 'Method' },
          { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => formatINR(row.original.amount) },
          { accessorKey: 'reimbursable', header: 'Reimbursable', cell: ({ row }) => row.original.reimbursable ? 'Yes' : 'No' },
          { accessorKey: 'approvalStatus', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.approvalStatus} /> },
        ]}
      />
    </div>
  );
}

export function CreditNotesPage() {
  const cns = useLiveQuery(() => db.creditNotes.filter((c) => !c.isArchived).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Credit Notes" description="Fee revisions and invoice credit adjustments linked to original invoices." />
      <DataTable
        data={cns}
        exportTitle="Credit Notes"
        exportFilename="poeage-ca-credit-notes"
        columns={[
          { accessorKey: 'creditNoteNo', header: 'CN No' },
          { accessorKey: 'invoiceNo', header: 'Original Invoice' },
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
          { accessorKey: 'reason', header: 'Reason' },
          { accessorKey: 'taxableAmount', header: 'Taxable', cell: ({ row }) => formatINR(row.original.taxableAmount) },
          { accessorKey: 'taxAmount', header: 'Tax', cell: ({ row }) => formatINR(row.original.taxAmount) },
          { accessorKey: 'totalAmount', header: 'Total', cell: ({ row }) => <span className="font-semibold">{formatINR(row.original.totalAmount)}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
        ]}
      />
    </div>
  );
}
