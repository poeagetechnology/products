import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, RotateCcw, Printer } from 'lucide-react';
import { db } from '@/database/db';
import { processSalesReturnTransaction } from '@/database/transactions';
import { useUIStore } from '@/stores/uiStore';
import { formatINR, formatDate } from '@/utils/format';
import type { SalesInvoice } from '@/types';
import { PageHeader, Badge, Button, statusToBadgeTone, Modal, Label, Select, Input } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { PrintableInvoiceModal } from '@/components/printing/PrintableInvoiceModal';
import { toast } from 'sonner';

export const SalesInvoicesPage: React.FC = () => {
  const { selectedBranchId, activeUserName, activeRoleId } = useUIStore();
  const [selectedInvoice, setSelectedInvoice] = useState<SalesInvoice | null>(null);
  const [returnTarget, setReturnTarget] = useState<SalesInvoice | null>(null);
  const [returnReason, setReturnReason] = useState('Customer exchange preference');
  const [returnDisposition, setReturnDisposition] = useState<'RESTOCK' | 'QUARANTINE' | 'REPAIR'>('RESTOCK');
  const [returnMethod, setReturnMethod] = useState<'STORE_CREDIT' | 'CASH' | 'UPI' | 'BANK_TRANSFER'>('STORE_CREDIT');

  const invoices = useLiveQuery(() => db.salesInvoices.toArray(), [], []);
  const branches = useLiveQuery(() => db.branches.toArray(), [], []);
  const settings = useLiveQuery(() => db.settings.get('default'), []);

  const scoped = useMemo(
    () =>
      [...invoices]
        .filter((i) => selectedBranchId === 'ALL' || i.branchId === selectedBranchId)
        .sort((a, b) => b.billingDate.localeCompare(a.billingDate)),
    [invoices, selectedBranchId]
  );

  const columns = useMemo<ColumnDef<SalesInvoice>[]>(
    () => [
      {
        header: 'Invoice #',
        accessorKey: 'invoiceNumber',
        cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span>,
      },
      { header: 'Date', accessorKey: 'billingDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Customer', accessorKey: 'customerName' },
      {
        header: 'Items',
        id: 'items',
        cell: ({ row }) => <span className="tabular-nums">{row.original.lines.length}</span>,
      },
      {
        header: 'Net Sales',
        accessorKey: 'taxableAmountPaise',
        cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>())}</span>,
      },
      {
        header: 'Tax',
        accessorKey: 'taxAmountPaise',
        cell: ({ getValue }) => <span className="tabular-nums text-muted-foreground">{formatINR(getValue<number>())}</span>,
      },
      {
        header: 'Total',
        accessorKey: 'invoiceTotalPaise',
        cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span>,
      },
      {
        header: 'Balance',
        accessorKey: 'outstandingPaise',
        cell: ({ getValue }) => (
          <span className={`tabular-nums ${getValue<number>() > 0 ? 'text-[var(--poeage-danger)] font-medium' : 'text-muted-foreground'}`}>
            {formatINR(getValue<number>())}
          </span>
        ),
      },
      {
        header: 'Payment',
        accessorKey: 'paymentStatus',
        cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge>,
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon-sm" onClick={() => setSelectedInvoice(row.original)} title="View / Print">
              <Printer className="h-3.5 w-3.5" />
            </Button>
            {row.original.invoiceStatus === 'FINALISED' && (
              <Button variant="ghost" size="icon-sm" onClick={() => setReturnTarget(row.original)} title="Process Return">
                <RotateCcw className="h-3.5 w-3.5 text-warning" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    []
  );

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    try {
      const eligibleLineIds = returnTarget.lines.filter((l) => !l.returned).map((l) => l.id);
      const ret = await processSalesReturnTransaction({
        invoiceId: returnTarget.id,
        lineIds: eligibleLineIds,
        disposition: returnDisposition,
        reason: returnReason,
        policyDeductionPaise: 0,
        settlementMethod: returnMethod,
        performedBy: activeUserName,
        roleId: activeRoleId,
      });
      toast.success(`Sales return ${ret.returnNumber} recorded.`);
      setReturnTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Return failed.');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Invoices"
        subtitle="Immutable finalised invoice snapshots with controlled return workflows."
      />
      <DataTable
        data={scoped}
        columns={columns}
        searchPlaceholder="Search invoice # or customer…"
        onRowClick={(r) => setSelectedInvoice(r)}
        exportTitle="Sales Invoices Register"
        exportHeaders={['Invoice #', 'Date', 'Customer', 'Taxable (₹)', 'Tax (₹)', 'Total (₹)', 'Outstanding (₹)', 'Status']}
        exportRowMapper={(r) => [
          r.invoiceNumber,
          formatDate(r.billingDate),
          r.customerName,
          (r.taxableAmountPaise / 100).toFixed(2),
          (r.taxAmountPaise / 100).toFixed(2),
          (r.invoiceTotalPaise / 100).toFixed(2),
          (r.outstandingPaise / 100).toFixed(2),
          r.paymentStatus,
        ]}
      />

      <PrintableInvoiceModal
        invoice={selectedInvoice}
        settings={settings}
        branch={branches.find((b) => b.id === selectedInvoice?.branchId)}
        onClose={() => setSelectedInvoice(null)}
      />

      <Modal
        open={Boolean(returnTarget)}
        onOpenChange={(open) => !open && setReturnTarget(null)}
        title={`Process Sales Return — ${returnTarget?.invoiceNumber ?? ''}`}
        description="Creates a linked reversal transaction and preserves the original finalised invoice."
      >
        <form onSubmit={handleReturnSubmit} className="space-y-4">
          <div>
            <Label required>Stock Disposition</Label>
            <Select value={returnDisposition} onChange={(e) => setReturnDisposition(e.target.value as any)}>
              <option value="RESTOCK">Return to Available Inventory</option>
              <option value="QUARANTINE">Quarantine for Inspection</option>
              <option value="REPAIR">Move to Repair Stock</option>
            </Select>
          </div>
          <div>
            <Label required>Settlement Method</Label>
            <Select value={returnMethod} onChange={(e) => setReturnMethod(e.target.value as any)}>
              <option value="STORE_CREDIT">Store Credit</option>
              <option value="CASH">Cash Refund</option>
              <option value="UPI">UPI Refund</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
            </Select>
          </div>
          <div>
            <Label required>Return Reason</Label>
            <Input value={returnReason} onChange={(e) => setReturnReason(e.target.value)} required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setReturnTarget(null)}>Cancel</Button>
            <Button type="submit" variant="danger">Confirm Return</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
