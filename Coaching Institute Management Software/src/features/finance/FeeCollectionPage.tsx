import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CreditCard } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, Field, inputCls, selectCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { generateFeeReceiptPDF } from '@/services/export.service';
import { logActivity } from '@/services/activity.service';
import { formatDate, formatINR, rupeesToPaise } from '@/utils/format';
import { makeCode, makeId } from '@/utils/id';
import type { FeeDemand, Payment } from '@/types/entities';

export function FeeCollectionPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const [selected, setSelected] = useState<FeeDemand | null>(null);
  const [amountRupees, setAmountRupees] = useState('');
  const [method, setMethod] = useState<Payment['method']>('UPI');
  const [txRef, setTxRef] = useState('');

  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get('default'), []);

  const openDemands = useMemo(
    () =>
      demands.filter((d) => {
        if (branchId !== 'all' && d.branchId !== branchId) return false;
        return d.netAmountPaise - d.paidAmountPaise > 0;
      }),
    [demands, branchId]
  );

  const handleCollect = async () => {
    if (!selected) return;
    const payPaise = rupeesToPaise(amountRupees);
    const balance = Math.max(0, selected.netAmountPaise - selected.paidAmountPaise);
    if (payPaise <= 0) return toast.error('Enter a valid payment amount.');
    if (payPaise > balance) return toast.error(`Payment exceeds outstanding balance (${formatINR(balance)}).`);

    const now = new Date().toISOString();
    const newPaid = selected.paidAmountPaise + payPaise;
    const newStatus: FeeDemand['status'] = newPaid >= selected.netAmountPaise ? 'Paid' : 'Partially Paid';
    const payment: Payment = {
      id: makeId('pay'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      receiptNo: makeCode('RCP', Date.now() % 9999),
      studentId: selected.studentId,
      feeDemandId: selected.id,
      branchId: selected.branchId,
      amountPaise: payPaise,
      paymentDate: BRAND.demoReferenceDate,
      method,
      transactionRef: txRef.trim() || `DEMO-${Date.now().toString().slice(-6)}`,
      collectedBy: 'Demo Accountant',
      remarks: 'Simulated demo fee collection',
      reversed: false,
    };

    await db.transaction('rw', [db.feeDemands, db.payments], async () => {
      await db.payments.put(payment);
      await db.feeDemands.update(selected.id, { paidAmountPaise: newPaid, status: newStatus, updatedAt: now });
    });

    const student = students.find((s) => s.id === selected.studentId);
    if (student && settings) {
      generateFeeReceiptPDF({ settings, student, demand: { ...selected, paidAmountPaise: newPaid, status: newStatus }, payment });
    }
    await logActivity({
      module: 'Finance',
      action: 'Collected Fee',
      relatedRecord: payment.receiptNo,
      description: `Collected ${formatINR(payPaise)} for ${selected.invoiceNo}.`,
      branchId: selected.branchId,
    });
    toast.success(`Payment recorded (${payment.receiptNo}). PDF receipt downloaded.`);
    setSelected(null);
    setAmountRupees('');
    setTxRef('');
  };

  const columns = useMemo<ColumnDef<FeeDemand, any>[]>(
    () => [
      { accessorKey: 'invoiceNo', header: 'Invoice', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'studentId', header: 'Student', cell: ({ getValue }) => students.find((s) => s.id === getValue())?.name ?? getValue() },
      { accessorKey: 'description', header: 'Description' },
      { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'netAmountPaise', header: 'Net Fee', cell: ({ getValue }) => <span className="font-num">{formatINR(getValue())}</span> },
      { accessorKey: 'paidAmountPaise', header: 'Paid', cell: ({ getValue }) => <span className="font-num text-emerald-600">{formatINR(getValue())}</span> },
      { id: 'balance', header: 'Balance', cell: ({ row }) => <span className="font-num font-bold text-[#DC2626]">{formatINR(Math.max(0, row.original.netAmountPaise - row.original.paidAmountPaise))}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <Button
            size="sm"
            onClick={() => {
              setSelected(row.original);
              setAmountRupees(String(Math.round((row.original.netAmountPaise - row.original.paidAmountPaise) / 100)));
            }}
          >
            <CreditCard className="h-3.5 w-3.5" /> Collect
          </Button>
        ),
      },
    ],
    [students]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Fee Collection Counter" description="Record full or partial payments (simulated demo only — no real bank/UPI transactions) and auto-generate PDF receipts." />
      <DataTable data={openDemands} columns={columns} exportTitle="Pending Fee Demands" exportFilename="poeage-pending-fees" />

      <Modal open={!!selected} onOpenChange={(o) => !o && setSelected(null)} title="Collect Fee Payment (Demo)">
        {selected && (
          <div className="space-y-3">
            <div className="rounded-lg bg-[var(--bg)] p-3 text-xs">
              <div className="font-semibold">{students.find((s) => s.id === selected.studentId)?.name}</div>
              <div className="text-[var(--text-secondary)]">{selected.invoiceNo} • Balance: <strong className="font-num text-[#DC2626]">{formatINR(Math.max(0, selected.netAmountPaise - selected.paidAmountPaise))}</strong></div>
            </div>
            <Field label="Amount (₹)" required><input type="number" className={inputCls} value={amountRupees} onChange={(e) => setAmountRupees(e.target.value)} /></Field>
            <Field label="Payment Method">
              <select className={selectCls} value={method} onChange={(e) => setMethod(e.target.value as Payment['method'])}>
                <option>UPI</option><option>Cash</option><option>Bank transfer</option><option>Card reference</option><option>Cheque</option>
              </select>
            </Field>
            <Field label="Reference Number"><input className={inputCls} value={txRef} onChange={(e) => setTxRef(e.target.value)} placeholder="Auto-generated if blank" /></Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
              <Button variant="success" onClick={handleCollect}>Record & Download Receipt</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
