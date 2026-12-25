import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CreditCard, Download, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import {
  issueCreditNote,
  issueDraftInvoice,
  recordPayment,
} from '@/domain/services/billingService';
import type { PaymentMethod } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { PrintDocumentDialog } from '@/components/printing/PrintDocumentDialog';
import { exportInvoicePdf } from '@/utils/exporters';
import { formatINR, toPaise } from '@/utils/money';

export const InvoiceDetailsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { actor, can, hospitalProfile, settings, effectiveBranchId } = useAppContext();

  const [payOpen, setPayOpen] = useState(false);
  const [payAmountRupees, setPayAmountRupees] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Cash');
  const [payRef, setPayRef] = useState('');

  const [cnOpen, setCnOpen] = useState(false);
  const [cnAmountRupees, setCnAmountRupees] = useState('');
  const [cnReason, setCnReason] = useState('Administrative adjustment (Demo)');
  const [printOpen, setPrintOpen] = useState(false);

  const bundle = useLiveQuery(async () => {
    if (!id) return null;
    const invoice = await db.invoices.get(id);
    if (!invoice) return null;
    const [patient, payments, creditNotes] = await Promise.all([
      db.patients.get(invoice.patientId),
      db.payments.where('invoiceId').equals(invoice.id).toArray(),
      db.creditNotes.where('invoiceId').equals(invoice.id).toArray(),
    ]);
    return { invoice, patient, payments, creditNotes };
  }, [id]);

  if (bundle === undefined) return <LoadingSkeleton rows={5} />;
  if (!bundle) {
    return (
      <div className="p-6 text-center">
        <Button size="sm" onClick={() => navigate('/billing')}>Back to Billing</Button>
      </div>
    );
  }

  const { invoice, patient } = bundle;

  const handleDownloadPdf = async () => {
    await exportInvoicePdf({
      hospitalName: hospitalProfile.invoiceDisplayName || hospitalProfile.name,
      hospitalAddress: `${hospitalProfile.address}, ${hospitalProfile.city}, ${hospitalProfile.state}`,
      invoiceNumber: invoice.referenceNumber,
      invoiceDate: invoice.invoiceDate,
      patientId: patient?.referenceNumber ?? invoice.patientId,
      patientName: patient?.fullName ?? 'Demo Patient',
      lines: invoice.lines.map((l) => ({
        description: l.description,
        category: l.category,
        qty: l.quantity,
        unitPrice: formatINR(l.unitPricePaise, false),
        discount: formatINR(l.discountPaise, false),
        tax: formatINR(l.taxAmountPaise, false),
        total: formatINR(l.lineTotalPaise, false),
      })),
      subtotal: formatINR(invoice.subtotalPaise),
      discount: formatINR(invoice.discountPaise),
      tax: formatINR(invoice.taxPaise),
      netAmount: formatINR(invoice.netAmountPaise),
      paidAmount: formatINR(invoice.paidAmountPaise),
      balanceAmount: formatINR(invoice.balancePaise),
      footerNote: settings.billing.printFooter,
    });
    toast.success(`Downloaded ${invoice.referenceNumber}.pdf`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Invoice ${invoice.referenceNumber}`}
        description={`Patient: ${patient?.fullName ?? invoice.patientId} (${patient?.referenceNumber ?? ''}) • Date: ${invoice.invoiceDate}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setPrintOpen(true)}>
              <Printer className="h-3.5 w-3.5" /> Print A4
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownloadPdf}>
              <Download className="h-3.5 w-3.5" /> PDF
            </Button>
            {invoice.status === 'Draft' && can('billing', 'edit') && (
              <Button
                size="sm"
                onClick={async () => {
                  await issueDraftInvoice(invoice.id, actor);
                  toast.success(`Issued ${invoice.referenceNumber}`);
                }}
              >
                Issue Invoice
              </Button>
            )}
            {invoice.balancePaise > 0 &&
              invoice.status !== 'Draft' &&
              invoice.status !== 'Cancelled' &&
              can('payments', 'create') && (
                <Button
                  size="sm"
                  onClick={() => {
                    setPayAmountRupees(String(invoice.balancePaise / 100));
                    setPayOpen(true);
                  }}
                >
                  <CreditCard className="h-3.5 w-3.5" /> Record Payment
                </Button>
              )}
            {invoice.balancePaise > 0 &&
              invoice.status !== 'Draft' &&
              invoice.status !== 'Cancelled' &&
              can('billing', 'edit') && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCnAmountRupees(String(Math.min(500, invoice.balancePaise / 100)));
                    setCnOpen(true);
                  }}
                >
                  Credit Note
                </Button>
              )}
          </div>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-[11px] text-muted-foreground">Status</p>
          <div className="mt-1"><StatusBadge status={invoice.status} /></div>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-[11px] text-muted-foreground">Net Amount</p>
          <p className="mt-1 font-heading text-lg font-bold tabular-nums">{formatINR(invoice.netAmountPaise)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-[11px] text-muted-foreground">Amount Paid</p>
          <p className="mt-1 font-heading text-lg font-bold text-success tabular-nums">{formatINR(invoice.paidAmountPaise)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-[11px] text-muted-foreground">Credit Applied</p>
          <p className="mt-1 font-heading text-lg font-bold tabular-nums">{formatINR(invoice.creditAmountPaise)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-[11px] text-muted-foreground">Outstanding Balance</p>
          <p className="mt-1 font-heading text-lg font-bold text-warning tabular-nums">{formatINR(invoice.balancePaise)}</p>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Itemized Services</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Description</th>
                <th className="py-2 text-left">Category</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Unit Price</th>
                <th className="py-2 text-right">Discount</th>
                <th className="py-2 text-right">Tax</th>
                <th className="py-2 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {invoice.lines.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 font-medium">{l.description}</td>
                  <td className="py-2">{l.category}</td>
                  <td className="py-2 text-right">{l.quantity}</td>
                  <td className="py-2 text-right">{formatINR(l.unitPricePaise)}</td>
                  <td className="py-2 text-right">{formatINR(l.discountPaise)}</td>
                  <td className="py-2 text-right">{formatINR(l.taxAmountPaise)}</td>
                  <td className="py-2 text-right font-semibold">{formatINR(l.lineTotalPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Payment Receipts ({bundle.payments.length}) & Credit Notes ({bundle.creditNotes.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-xs">
          {bundle.payments.map((p) => (
            <div key={p.id} className="flex justify-between border-b border-border/50 pb-1.5">
              <span><strong className="font-mono">{p.referenceNumber}</strong> — {p.paymentMethod} ({p.paymentDate})</span>
              <span className="font-semibold tabular-nums">{formatINR(p.amountPaise)} <StatusBadge status={p.status} /></span>
            </div>
          ))}
          {bundle.creditNotes.map((c) => (
            <div key={c.id} className="flex justify-between border-b border-border/50 pb-1.5">
              <span><strong className="font-mono">{c.referenceNumber}</strong> — Credit Note ({c.reason})</span>
              <span className="font-semibold tabular-nums">{formatINR(c.amountPaise)}</span>
            </div>
          ))}
          {patient && (
            <Link to={`/patients/${patient.id}`} className="inline-block pt-2 text-primary hover:underline">
              Open Patient Profile
            </Link>
          )}
        </CardContent>
      </Card>

      {/* Record Payment Modal */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Record Demo Payment</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label required>Amount (INR) — Max {formatINR(invoice.balancePaise)}</Label>
              <Input type="number" min="0.01" step="0.01" value={payAmountRupees} onChange={(e) => setPayAmountRupees(e.target.value)} />
            </div>
            <div>
              <Label required>Payment Method (Demo)</Label>
              <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
                {(['Cash', 'UPI — Simulated', 'Card — Simulated', 'Bank Transfer — Simulated', 'Advance Balance'] as PaymentMethod[]).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>
            </div>
            <div><Label>Simulated Reference (Optional)</Label><Input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="SIM-REF-..." /></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setPayOpen(false)}>Cancel</Button>
              <Button
                size="sm"
                onClick={async () => {
                  try {
                    const amt = toPaise(Number(payAmountRupees));
                    const rct = await recordPayment(
                      {
                        patientId: invoice.patientId,
                        invoiceId: invoice.id,
                        branchId: invoice.branchId ?? effectiveBranchId,
                        amountPaise: amt,
                        paymentMethod: payMethod,
                        transactionReference: payRef || undefined,
                      },
                      actor
                    );
                    toast.success(`Recorded receipt ${rct.referenceNumber}`);
                    setPayOpen(false);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Payment failed');
                  }
                }}
              >
                Confirm Payment
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Credit Note Modal */}
      <Dialog open={cnOpen} onOpenChange={setCnOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Issue Credit Note</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label required>Amount (INR)</Label><Input type="number" min="0.01" step="0.01" value={cnAmountRupees} onChange={(e) => setCnAmountRupees(e.target.value)} /></div>
            <div><Label required>Reason</Label><Input value={cnReason} onChange={(e) => setCnReason(e.target.value)} /></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setCnOpen(false)}>Cancel</Button>
              <Button
                size="sm"
                onClick={async () => {
                  try {
                    const cn = await issueCreditNote(
                      { invoiceId: invoice.id, amountPaise: toPaise(Number(cnAmountRupees)), reason: cnReason },
                      actor
                    );
                    toast.success(`Applied credit note ${cn.referenceNumber}`);
                    setCnOpen(false);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Credit note failed');
                  }
                }}
              >
                Apply Credit Note
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <PrintDocumentDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        title="Demonstration Hospital Invoice"
        referenceNumber={invoice.referenceNumber}
      >
        <div className="space-y-3 text-xs">
          <p><strong>Patient:</strong> {patient?.fullName} ({patient?.referenceNumber})</p>
          <table className="w-full border-collapse border border-slate-300">
            <thead><tr className="bg-slate-100"><th className="border p-2 text-left">Description</th><th className="border p-2 text-right">Qty</th><th className="border p-2 text-right">Total</th></tr></thead>
            <tbody>
              {invoice.lines.map((l) => (
                <tr key={l.id}><td className="border p-2">{l.description}</td><td className="border p-2 text-right">{l.quantity}</td><td className="border p-2 text-right">{formatINR(l.lineTotalPaise)}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="text-right space-y-1">
            <p>Net Amount: <strong>{formatINR(invoice.netAmountPaise)}</strong></p>
            <p>Paid: {formatINR(invoice.paidAmountPaise)} • Balance: <strong>{formatINR(invoice.balancePaise)}</strong></p>
          </div>
        </div>
      </PrintDocumentDialog>
    </div>
  );
};
