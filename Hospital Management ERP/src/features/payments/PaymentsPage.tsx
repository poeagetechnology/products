import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Printer, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { recordPayment, recordRefund } from '@/domain/services/billingService';
import type { Payment, PaymentMethod } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { PrintDocumentDialog } from '@/components/printing/PrintDocumentDialog';
import { formatINR, toPaise } from '@/utils/money';

export const PaymentsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();

  const [newOpen, setNewOpen] = useState(searchParams.get('action') === 'new');
  const [invoiceId, setInvoiceId] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [printPay, setPrintPay] = useState<Payment | null>(null);

  const data = useLiveQuery(async () => {
    const [payments, invoices, patients] = await Promise.all([
      db.payments.toArray(),
      db.invoices.filter((i) => i.balancePaise > 0 && i.status !== 'Draft' && i.status !== 'Cancelled').toArray(),
      db.patients.toArray(),
    ]);
    return { payments, invoices, patients };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const rows = data.payments
    .filter((p) => selectedBranchId === 'all' || p.branchId === selectedBranchId)
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = data.invoices.find((i) => i.id === invoiceId);
    if (!inv) return toast.error('Select an outstanding invoice.');
    try {
      const p = await recordPayment(
        {
          patientId: inv.patientId,
          invoiceId: inv.id,
          branchId: inv.branchId ?? effectiveBranchId,
          amountPaise: toPaise(Number(amountRupees)),
          paymentMethod: method,
        },
        actor
      );
      toast.success(`Recorded receipt ${p.referenceNumber}`);
      setNewOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Payment failed');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payments & Receipts (Demo)"
        description="Simulated receipts, partial invoice allocations, refunds, and patient account settlements. No live banking gateways."
        actions={
          can('payments', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> Record Demo Payment
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Receipt #</th>
                <th className="py-2 text-left">Patient</th>
                <th className="py-2 text-left">Date</th>
                <th className="py-2 text-left">Method</th>
                <th className="py-2 text-right">Amount</th>
                <th className="py-2 text-left">Status</th>
                <th className="py-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {rows.slice(0, 100).map((p) => (
                <tr key={p.id}>
                  <td className="py-2 font-mono font-semibold">{p.referenceNumber}</td>
                  <td className="py-2 font-medium">{patientMap.get(p.patientId)?.fullName ?? p.patientId}</td>
                  <td className="py-2">{p.paymentDate}</td>
                  <td className="py-2">{p.paymentMethod}</td>
                  <td className="py-2 text-right font-semibold">{formatINR(p.amountPaise)}</td>
                  <td className="py-2"><StatusBadge status={p.status} /></td>
                  <td className="py-2 flex gap-1">
                    {p.invoiceId && (
                      <Button size="sm" variant="ghost" onClick={() => navigate(`/billing/${p.invoiceId}`)}>
                        Invoice
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setPrintPay(p)}>
                      <Printer className="h-3.5 w-3.5" />
                    </Button>
                    {p.status === 'Completed' && can('payments', 'edit') && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await recordRefund({ paymentId: p.id, amountPaise: p.amountPaise, reason: 'Demo refund' }, actor);
                          toast.success(`Refunded ${p.referenceNumber}`);
                        }}
                        title="Refund Payment"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-danger" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Record Demo Payment</DialogTitle></DialogHeader>
          <form onSubmit={handleRecord} className="space-y-3">
            <div>
              <Label required>Outstanding Invoice</Label>
              <Select
                value={invoiceId}
                onChange={(e) => {
                  setInvoiceId(e.target.value);
                  const inv = data.invoices.find((i) => i.id === e.target.value);
                  if (inv) setAmountRupees(String(inv.balancePaise / 100));
                }}
                required
              >
                <option value="">Select invoice...</option>
                {data.invoices.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.referenceNumber} — {patientMap.get(i.patientId)?.fullName} (Due {formatINR(i.balancePaise)})
                  </option>
                ))}
              </Select>
            </div>
            <div><Label required>Amount (INR)</Label><Input type="number" min="0.01" step="0.01" value={amountRupees} onChange={(e) => setAmountRupees(e.target.value)} required /></div>
            <div>
              <Label required>Method</Label>
              <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                {(['Cash', 'UPI — Simulated', 'Card — Simulated', 'Bank Transfer — Simulated'] as PaymentMethod[]).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Record Receipt</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {printPay && (
        <PrintDocumentDialog
          open={Boolean(printPay)}
          onOpenChange={(o) => !o && setPrintPay(null)}
          title="Demonstration Payment Receipt"
          referenceNumber={printPay.referenceNumber}
        >
          <div className="text-xs space-y-2">
            <p><strong>Patient:</strong> {patientMap.get(printPay.patientId)?.fullName}</p>
            <p><strong>Date:</strong> {printPay.paymentDate}</p>
            <p><strong>Method:</strong> {printPay.paymentMethod}</p>
            <p><strong>Amount Received (Simulated):</strong> {formatINR(printPay.amountPaise)}</p>
          </div>
        </PrintDocumentDialog>
      )}
    </div>
  );
};
