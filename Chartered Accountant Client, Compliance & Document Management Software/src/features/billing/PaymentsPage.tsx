import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Plus, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PAYMENT_METHODS, type PaymentMethod } from '@/constants/branding';
import { db } from '@/database/db';
import { validatePaymentAllocation } from '@/services/calculation.service';
import { exportPaymentReceiptPdf } from '@/services/export.service';
import { usePreferenceStore } from '@/stores/preference.store';
import type { Payment } from '@/types/models';
import { formatDate, formatINR, generateId, roundMoney, todayISO } from '@/utils/format';

export function PaymentsPage() {
  const { financialYear } = usePreferenceStore();
  const [open, setOpen] = useState(false);

  const payments = useLiveQuery(() => db.payments.filter((p) => !p.isArchived).toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.filter((i) => !i.isArchived && i.outstandingBalance > 0).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.legalBusinessName])), [clients]);

  const [form, setForm] = useState({
    invoiceId: '',
    amount: 0,
    method: 'NEFT' as PaymentMethod,
    reference: '',
    date: todayISO(),
  });

  const selectedInvoice = invoices.find((i) => i.id === form.invoiceId) || invoices[0];

  const handleRecord = async () => {
    if (!selectedInvoice) return toast.error('No open invoices available to allocate.');
    const amt = Number(form.amount) || selectedInvoice.outstandingBalance;
    const allocAmt = Math.min(amt, selectedInvoice.outstandingBalance);
    const check = validatePaymentAllocation(amt, [
      { invoiceId: selectedInvoice.invoiceNo, invoiceOutstanding: selectedInvoice.outstandingBalance, allocatedAmount: allocAmt },
    ]);
    if (!check.valid) return toast.error(check.error);

    const now = new Date().toISOString();
    const newPaid = roundMoney(selectedInvoice.amountPaid + allocAmt);
    const newBal = Math.max(0, roundMoney(selectedInvoice.invoiceTotal - newPaid - selectedInvoice.creditAdjusted));
    const newPay: Payment = {
      id: generateId(),
      receiptNo: `RCP-${financialYear.slice(2, 4)}-${String(payments.length + 1).padStart(4, '0')}`,
      clientId: selectedInvoice.clientId,
      date: form.date,
      amount: amt,
      allocatedTotal: check.allocatedTotal,
      unallocatedAdvance: check.unallocatedAdvance,
      method: form.method,
      reference: form.reference || `UTR-DEMO-${Date.now().toString().slice(-6)}`,
      allocations: [{ invoiceId: selectedInvoice.id, invoiceNo: selectedInvoice.invoiceNo, allocatedAmount: allocAmt }],
      status: 'Received',
      notes: 'Simulated payment receipt.',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-0001',
      updatedBy: 'emp-0001',
      isArchived: false,
    };

    await db.transaction('rw', [db.payments, db.invoices], async () => {
      await db.payments.add(newPay);
      await db.invoices.update(selectedInvoice.id, {
        amountPaid: newPaid,
        outstandingBalance: newBal,
        status: newBal === 0 ? 'Paid' : 'Partially Paid',
        updatedAt: now,
      });
    });

    toast.success(`Receipt ${newPay.receiptNo} recorded (${formatINR(amt)})`);
    setOpen(false);
  };

  const reversePayment = async (p: Payment) => {
    if (p.status !== 'Received') return;
    const now = new Date().toISOString();
    await db.transaction('rw', [db.payments, db.invoices], async () => {
      await db.payments.update(p.id, { status: 'Reversed', updatedAt: now });
      for (const a of p.allocations) {
        const inv = await db.invoices.get(a.invoiceId);
        if (!inv) continue;
        const nextPaid = Math.max(0, roundMoney(inv.amountPaid - a.allocatedAmount));
        const nextBal = roundMoney(inv.invoiceTotal - nextPaid - inv.creditAdjusted);
        await db.invoices.update(inv.id, {
          amountPaid: nextPaid,
          outstandingBalance: nextBal,
          status: nextPaid === 0 ? (inv.dueDate < todayISO() ? 'Overdue' : 'Issued') : 'Partially Paid',
          updatedAt: now,
        });
      }
    });
    toast.success(`Reversed payment ${p.receiptNo} and restored invoice balance`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payments & Collections"
        description="Record full or partial receipts, prevent over-allocation, treat excess as advance, and reverse safely. No live payment gateway."
        actions={
          <button type="button" onClick={() => {
            setForm({ ...form, invoiceId: invoices[0]?.id || '', amount: invoices[0]?.outstandingBalance || 0 });
            setOpen(true);
          }} className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">
            <Plus className="h-3.5 w-3.5" /> Record Payment
          </button>
        }
      />

      <DataTable
        data={payments}
        exportTitle="Payment Receipts"
        exportFilename="poeage-ca-payments"
        columns={[
          { accessorKey: 'receiptNo', header: 'Receipt No' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
          { accessorKey: 'method', header: 'Method' },
          { accessorKey: 'reference', header: 'Reference' },
          { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.amount)}</span> },
          { accessorKey: 'unallocatedAdvance', header: 'Advance', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.unallocatedAdvance)}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => (
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => exportPaymentReceiptPdf(row.original, clientMap.get(row.original.clientId) || 'Client')} className="rounded p-1 hover:bg-muted" title="Receipt PDF">
                  <Download className="h-3.5 w-3.5 text-tealbrand" />
                </button>
                {row.original.status === 'Received' && (
                  <button type="button" onClick={() => reversePayment(row.original)} className="rounded p-1 hover:bg-muted" title="Reverse payment">
                    <RotateCcw className="h-3.5 w-3.5 text-red-600" />
                  </button>
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Record Payment Receipt" footer={
        <>
          <button type="button" onClick={() => setOpen(false)} className="rounded border border-border px-3 py-1.5 text-xs">Cancel</button>
          <button type="button" onClick={handleRecord} className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white">Save Receipt</button>
        </>
      }>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div className="sm:col-span-2">
            <label className="font-medium">Open Invoice</label>
            <select value={form.invoiceId} onChange={(e) => {
              const inv = invoices.find((i) => i.id === e.target.value);
              setForm({ ...form, invoiceId: e.target.value, amount: inv?.outstandingBalance || 0 });
            }} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">
              {invoices.map((i) => <option key={i.id} value={i.id}>{i.invoiceNo} — {i.billingName} (Bal: {formatINR(i.outstandingBalance)})</option>)}
            </select>
          </div>
          <div><label className="font-medium">Amount Received (INR)</label><input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5 tabular-nums" /></div>
          <div><label className="font-medium">Payment Method</label><select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select></div>
          <div><label className="font-medium">Date</label><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">UTR / Reference</label><input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
        </div>
      </Modal>
    </div>
  );
}
