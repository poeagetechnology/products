import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { ArrowRightLeft, CreditCard, Plus, Printer, Trash2 } from 'lucide-react';
import { db } from '@/database/db';
import { formatDateDisplay, nowISO, todayISO } from '@/utils/date';
import { calcLineTotalsPaise, formatINR, rupeesToPaise } from '@/utils/money';
import { generateId } from '@/utils/id';
import { convertEstimateToInvoice, logActivity, nextReference, recordPaymentSafe } from '@/domain/services';
import { calculateInvoiceTotals } from '@/domain/calculations';
import { DataTable } from '@/components/data-table/DataTable';
import {
  Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle,
  Input, Label, NativeSelect, PageHeader, StatCard, StatusBadge,
} from '@/components/ui/primitives';
import { generateDocumentPDF } from '@/utils/pdf';
import { toast } from 'sonner';
import type { Expense, Invoice, InvoiceLine, PaymentMethod } from '@/types/models';

// 1. Treatment Estimates
export const EstimatesPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [estimates, patients, dentists] = await Promise.all([
      db.estimates.toArray(),
      db.patients.toArray(),
      db.dentists.toArray(),
    ]);
    return { estimates, patients, dentists };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const pm = new Map(data.patients.map((p) => [p.id, p.fullName]));
    const dm = new Map(data.dentists.map((d) => [d.id, d.name]));
    return data.estimates.map((e) => ({
      ...e,
      patientName: pm.get(e.patientId) || 'Unknown',
      dentistName: dm.get(e.dentistId) || 'Unknown',
    }));
  }, [data]);

  const handleConvert = async (id: string) => {
    const res = await convertEstimateToInvoice(id);
    if (res.ok) toast.success(`Converted to Invoice ${res.invoice.referenceNumber}.`);
    else toast.error(res.error);
  };

  const handlePrint = async (r: (typeof rows)[number]) => {
    await generateDocumentPDF(
      {
        title: 'Treatment Estimate (Demo)',
        referenceNumber: r.referenceNumber,
        metaRows: [
          { label: 'Patient', value: r.patientName },
          { label: 'Dentist', value: r.dentistName },
          { label: 'Valid Until', value: formatDateDisplay(r.validUntil) },
          { label: 'Status', value: r.status },
        ],
        columns: [
          { header: 'Description', dataKey: 'desc' },
          { header: 'FDI', dataKey: 'tooth' },
          { header: 'Qty', dataKey: 'qty' },
          { header: 'Unit Price', dataKey: 'unit' },
          { header: 'Total', dataKey: 'total' },
        ],
        rows: r.items.map((it) => ({
          desc: it.description,
          tooth: it.toothNumber || '—',
          qty: it.quantity,
          unit: formatINR(it.unitPricePaise),
          total: formatINR(it.lineTotalPaise),
        })),
        footerSummary: [
          { label: 'Subtotal:', value: formatINR(r.subtotalPaise) },
          { label: 'Discount:', value: formatINR(r.discountPaise) },
          { label: 'Estimated Total:', value: formatINR(r.totalPaise) },
        ],
        watermark: 'DEMONSTRATION ESTIMATE — NOT A QUOTATION OR CONSENT',
      },
      `estimate-${r.referenceNumber}`
    );
  };

  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'referenceNumber', header: 'Estimate ID', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary">{row.original.referenceNumber}</span> },
    { accessorKey: 'patientName', header: 'Patient' },
    { accessorKey: 'dentistName', header: 'Dentist', cell: ({ row }) => <span className="text-xs">{row.original.dentistName}</span> },
    { accessorKey: 'totalPaise', header: 'Estimated Total', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold">{formatINR(row.original.totalPaise)}</span> },
    { accessorKey: 'validUntil', header: 'Valid Until', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(row.original.validUntil)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button size="xs" variant="ghost" onClick={() => handlePrint(row.original)} title="Print PDF"><Printer className="h-3.5 w-3.5" /></Button>
          {row.original.status !== 'Converted to Invoice' && (
            <Button size="xs" variant="outline" onClick={() => handleConvert(row.original.id)}>
              <ArrowRightLeft className="h-3 w-3" /> Convert
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Treatment Estimates" description="Cost planning kept separate from issued revenue invoices. Duplicate invoice conversion is prevented." />
      <DataTable data={rows as Record<string, unknown>[]} columns={columns as ColumnDef<Record<string, unknown>, unknown>[]} searchPlaceholder="Search estimate ID, patient..." exportTitle="Treatment Estimates — Demo" exportFilename="poeage-dental-estimates" />
    </div>
  );
};

// 2. Billing & Invoices
export const BillingPage: React.FC = () => {
  const [params] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(params.get('new') === '1');
  const [payInvoice, setPayInvoice] = useState<Invoice | null>(null);
  const [payAmt, setPayAmt] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI — Simulated');
  const [newPatientId, setNewPatientId] = useState('');
  const [newLines, setNewLines] = useState<{ procedureId: string; qty: number; discountRupees: number }[]>([
    { procedureId: '', qty: 1, discountRupees: 0 },
  ]);

  const data = useLiveQuery(async () => {
    const [invoices, patients, dentists, procedures] = await Promise.all([
      db.invoices.toArray(),
      db.patients.toArray(),
      db.dentists.toArray(),
      db.procedures.where('status').equals('Active').toArray(),
    ]);
    return { invoices, patients, dentists, procedures };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const pm = new Map(data.patients.map((p) => [p.id, p.fullName]));
    const dm = new Map(data.dentists.map((d) => [d.id, d.name]));
    return data.invoices
      .sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate))
      .map((i) => ({
        ...i,
        patientName: pm.get(i.patientId) || 'Unknown',
        dentistName: dm.get(i.dentistId || '') || '—',
      }));
  }, [data]);

  const totals = useMemo(() => {
    const active = rows.filter((r) => r.status !== 'Cancelled' && r.status !== 'Draft');
    return {
      billed: active.reduce((s, r) => s + r.totalPaise, 0),
      paid: active.reduce((s, r) => s + r.paidAmountPaise, 0),
      outstanding: active.reduce((s, r) => s + r.outstandingPaise, 0),
      overdueCount: active.filter((r) => r.status === 'Overdue').length,
    };
  }, [rows]);

  const handleCreateInvoice = async () => {
    if (!data) return;
    const pid = newPatientId || data.patients[0]?.id;
    const pat = data.patients.find((p) => p.id === pid);
    if (!pid || !pat) return;
    const ref = await nextReference('invoice', 'INV', true);
    const ts = nowISO();
    const lines: InvoiceLine[] = newLines.map((nl) => {
      const proc = data.procedures.find((p) => p.id === nl.procedureId) || data.procedures[0];
      const discPaise = rupeesToPaise(nl.discountRupees || 0);
      const calc = calcLineTotalsPaise(nl.qty, proc.pricePaise, discPaise, proc.taxRatePercent);
      return {
        id: generateId(),
        sourceType: 'manual',
        category: proc.category,
        description: proc.name,
        quantity: nl.qty,
        unitPricePaise: proc.pricePaise,
        discountPaise: calc.discountPaise,
        taxRatePercent: proc.taxRatePercent,
        netAmountPaise: calc.netAmountPaise,
        taxPaise: calc.taxPaise,
        totalPaise: calc.totalPaise,
      };
    });
    const invTotals = calculateInvoiceTotals(lines);
    await db.invoices.add({
      id: generateId(),
      referenceNumber: ref,
      branchId: pat.branchId,
      patientId: pat.id,
      dentistId: pat.preferredDentistId,
      invoiceDate: todayISO(),
      dueDate: todayISO(),
      lines,
      ...invTotals,
      paidAmountPaise: 0,
      creditAmountPaise: 0,
      outstandingPaise: invTotals.totalPaise,
      notes: 'Demonstration invoice — not valid for actual tax compliance.',
      status: 'Issued',
      createdAt: ts,
      updatedAt: ts,
    });
    await logActivity('Billing', 'Create Invoice', `Issued invoice for ${pat.fullName}`, ref);
    toast.success(`Issued invoice ${ref}.`);
    setCreateOpen(false);
  };

  const handleRecordPayment = async () => {
    if (!payInvoice) return;
    const res = await recordPaymentSafe({
      branchId: payInvoice.branchId,
      patientId: payInvoice.patientId,
      invoiceId: payInvoice.id,
      amountPaise: rupeesToPaise(Number(payAmt)),
      method: payMethod,
      paymentDate: todayISO(),
      transactionReference: `DEMO-${Date.now().toString().slice(-6)}`,
    });
    if (res.ok) {
      toast.success(`Recorded payment ${res.payment.referenceNumber}.`);
      setPayInvoice(null);
      setPayAmt('');
    } else {
      toast.error(res.error);
    }
  };

  const handlePrintInvoice = async (inv: (typeof rows)[number]) => {
    await generateDocumentPDF(
      {
        title: 'Dental Invoice (Demo)',
        referenceNumber: inv.referenceNumber,
        metaRows: [
          { label: 'Patient', value: inv.patientName },
          { label: 'Invoice Date', value: formatDateDisplay(inv.invoiceDate) },
          { label: 'Due Date', value: formatDateDisplay(inv.dueDate) },
          { label: 'Status', value: inv.status },
        ],
        columns: [
          { header: 'Description', dataKey: 'desc' },
          { header: 'Qty', dataKey: 'qty' },
          { header: 'Unit Price', dataKey: 'unit' },
          { header: 'Discount', dataKey: 'disc' },
          { header: 'Amount', dataKey: 'amt' },
        ],
        rows: inv.lines.map((l) => ({
          desc: l.description,
          qty: l.quantity,
          unit: formatINR(l.unitPricePaise),
          disc: formatINR(l.discountPaise),
          amt: formatINR(l.totalPaise),
        })),
        footerSummary: [
          { label: 'Total Amount:', value: formatINR(inv.totalPaise) },
          { label: 'Amount Paid:', value: formatINR(inv.paidAmountPaise) },
          { label: 'Balance Due:', value: formatINR(inv.outstandingPaise) },
        ],
        watermark: 'DEMONSTRATION INVOICE — NOT FOR TAX OR PAYMENT',
      },
      `invoice-${inv.referenceNumber}`
    );
  };

  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'referenceNumber', header: 'Invoice ID', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary">{row.original.referenceNumber}</span> },
    { accessorKey: 'patientName', header: 'Patient' },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(row.original.invoiceDate)}</span> },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold">{formatINR(row.original.totalPaise)}</span> },
    { accessorKey: 'paidAmountPaise', header: 'Paid', cell: ({ row }) => <span className="tabular-nums text-xs text-success">{formatINR(row.original.paidAmountPaise)}</span> },
    { accessorKey: 'outstandingPaise', header: 'Balance', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold text-warning">{formatINR(row.original.outstandingPaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button size="xs" variant="ghost" title="Print PDF" onClick={() => handlePrintInvoice(row.original)}><Printer className="h-3.5 w-3.5" /></Button>
          {row.original.outstandingPaise > 0 && row.original.status !== 'Cancelled' && (
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                setPayInvoice(row.original);
                setPayAmt(String(row.original.outstandingPaise / 100));
              }}
            >
              <CreditCard className="h-3 w-3" /> Pay
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Billing & Invoices"
        description="Integer-paise arithmetic engine for fictional dental invoices, partial payments, and PDF receipts."
        actions={<Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> New Invoice</Button>}
      />
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard label="Total Billed" value={formatINR(totals.billed, { compact: true })} tone="secondary" />
        <StatCard label="Total Collected" value={formatINR(totals.paid, { compact: true })} tone="success" />
        <StatCard label="Outstanding" value={formatINR(totals.outstanding, { compact: true })} tone="warning" />
        <StatCard label="Overdue Invoices" value={totals.overdueCount} tone="danger" />
      </div>
      <DataTable data={rows as Record<string, unknown>[]} columns={columns as ColumnDef<Record<string, unknown>, unknown>[]} searchPlaceholder="Search invoice ID, patient..." exportTitle="Invoice Register — Demo" exportFilename="poeage-dental-invoices" />

      {/* New Invoice Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent size="lg">
          <DialogHeader><DialogTitle>Create Demonstration Invoice</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div><Label>Patient</Label><NativeSelect value={newPatientId} onChange={(e) => setNewPatientId(e.target.value)}>{(data?.patients || []).slice(0, 100).map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}</NativeSelect></div>
            <div className="flex items-center justify-between"><Label className="mb-0">Invoice Line Items</Label><Button size="xs" variant="outline" onClick={() => setNewLines([...newLines, { procedureId: '', qty: 1, discountRupees: 0 }])}><Plus className="h-3 w-3" /> Add Line</Button></div>
            {newLines.map((ln, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_70px_95px_36px] gap-2 items-center">
                <NativeSelect value={ln.procedureId} onChange={(e) => { const n = [...newLines]; n[idx].procedureId = e.target.value; setNewLines(n); }}>
                  {(data?.procedures || []).map((p) => <option key={p.id} value={p.id}>{p.name} ({formatINR(p.pricePaise)})</option>)}
                </NativeSelect>
                <Input type="number" min={1} value={ln.qty} onChange={(e) => { const n = [...newLines]; n[idx].qty = Number(e.target.value); setNewLines(n); }} />
                <Input type="number" min={0} placeholder="Disc ₹" value={ln.discountRupees} onChange={(e) => { const n = [...newLines]; n[idx].discountRupees = Number(e.target.value); setNewLines(n); }} />
                <Button variant="ghost" size="icon" disabled={newLines.length === 1} onClick={() => setNewLines(newLines.filter((_, i) => i !== idx))}><Trash2 className="h-3.5 w-3.5 text-danger" /></Button>
              </div>
            ))}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateInvoice}>Issue Invoice</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog open={!!payInvoice} onOpenChange={(o) => !o && setPayInvoice(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Record Demo Payment — {payInvoice?.referenceNumber}</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div className="rounded-lg bg-surface-secondary/60 p-3 text-xs flex justify-between">
              <span>Outstanding Balance</span>
              <strong className="text-warning tabular-nums">{formatINR(payInvoice?.outstandingPaise || 0)}</strong>
            </div>
            <div><Label>Payment Amount (₹)</Label><Input type="number" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} /></div>
            <div>
              <Label>Simulated Payment Method</Label>
              <NativeSelect value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
                {['Cash — Demo', 'UPI — Simulated', 'Card — Simulated', 'Bank Transfer — Simulated'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </NativeSelect>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayInvoice(null)}>Cancel</Button>
            <Button onClick={handleRecordPayment}>Record Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// 3. Payments & Receipts
export const PaymentsPage: React.FC = () => {
  const [params] = useSearchParams();
  const [tab, setTab] = useState<'payments' | 'accounts' | 'installments'>(
    params.get('tab') === 'accounts' ? 'accounts' : 'payments'
  );
  const data = useLiveQuery(async () => {
    const [payments, invoices, patients, installments] = await Promise.all([
      db.payments.toArray(),
      db.invoices.toArray(),
      db.patients.toArray(),
      db.installmentPlans.toArray(),
    ]);
    return { payments, invoices, patients, installments };
  }, []);

  const pm = useMemo(() => new Map((data?.patients || []).map((p) => [p.id, p.fullName])), [data]);
  const im = useMemo(() => new Map((data?.invoices || []).map((i) => [i.id, i.referenceNumber])), [data]);

  const payRows = useMemo(() => (data?.payments || []).sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)).map((p) => ({
    ...p,
    patientName: pm.get(p.patientId) || 'Unknown',
    invoiceRef: p.invoiceId ? im.get(p.invoiceId) || '—' : 'Advance (Unallocated)',
  })), [data, pm, im]);

  const columns: ColumnDef<(typeof payRows)[number], unknown>[] = [
    { accessorKey: 'referenceNumber', header: 'Receipt ID', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary">{row.original.referenceNumber}</span> },
    { accessorKey: 'patientName', header: 'Patient' },
    { accessorKey: 'invoiceRef', header: 'Invoice / Allocation', cell: ({ row }) => <span className="text-xs font-mono">{row.original.invoiceRef}</span> },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold text-success">{formatINR(row.original.amountPaise)}</span> },
    { accessorKey: 'method', header: 'Method', cell: ({ row }) => <span className="text-xs">{row.original.method}</span> },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(row.original.paymentDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  const accountRows = useMemo(() => {
    if (!data) return [];
    return data.patients.slice(0, 120).map((p) => {
      const invs = data.invoices.filter((i) => i.patientId === p.id && i.status !== 'Cancelled' && i.status !== 'Draft');
      const billed = invs.reduce((s, i) => s + i.totalPaise, 0);
      const out = invs.reduce((s, i) => s + i.outstandingPaise, 0);
      const adv = data.payments.filter((x) => x.patientId === p.id && !x.invoiceId).reduce((s, x) => s + x.amountPaise, 0);
      return { id: p.id, referenceNumber: p.referenceNumber, fullName: p.fullName, billed, paid: billed - out, outstanding: out, advance: adv };
    }).filter((a) => a.billed > 0 || a.advance > 0);
  }, [data]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payments, Receipts & Accounts"
        description="Simulated payment receipts, unallocated advances, patient account statements, and installment schedules."
        actions={
          <div className="flex rounded-lg border border-border bg-surface p-0.5">
            {(['payments', 'accounts', 'installments'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`rounded-md px-3 py-1 text-xs font-semibold capitalize ${tab === t ? 'bg-primary text-white' : 'text-text-secondary'}`}>{t}</button>
            ))}
          </div>
        }
      />
      {tab === 'payments' && (
        <DataTable data={payRows as Record<string, unknown>[]} columns={columns as ColumnDef<Record<string, unknown>, unknown>[]} searchPlaceholder="Search receipt ID, patient, method..." exportTitle="Payment Receipts — Demo" exportFilename="poeage-dental-payments" />
      )}
      {tab === 'accounts' && (
        <DataTable
          data={accountRows as Record<string, unknown>[]}
          columns={[
            { accessorKey: 'referenceNumber', header: 'Patient ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
            { accessorKey: 'fullName', header: 'Patient' },
            { accessorKey: 'billed', header: 'Total Billed', cell: ({ row }) => <span className="tabular-nums text-xs">{formatINR(Number(row.original.billed))}</span> },
            { accessorKey: 'paid', header: 'Paid', cell: ({ row }) => <span className="tabular-nums text-xs text-success">{formatINR(Number(row.original.paid))}</span> },
            { accessorKey: 'outstanding', header: 'Outstanding', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold text-warning">{formatINR(Number(row.original.outstanding))}</span> },
            { accessorKey: 'advance', header: 'Advance', cell: ({ row }) => <span className="tabular-nums text-xs text-info">{formatINR(Number(row.original.advance))}</span> },
          ]}
          exportTitle="Patient Accounts — Demo"
          exportFilename="poeage-dental-accounts"
        />
      )}
      {tab === 'installments' && (
        <DataTable
          data={(data?.installments || []).map((inst) => ({ ...inst, patientName: pm.get(inst.patientId) || 'Unknown', paidCount: inst.installments.filter((x) => x.status === 'Paid').length })) as Record<string, unknown>[]}
          columns={[
            { accessorKey: 'referenceNumber', header: 'Plan ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
            { accessorKey: 'patientName', header: 'Patient' },
            { accessorKey: 'totalAmountPaise', header: 'Total', cell: ({ row }) => <span className="tabular-nums text-xs">{formatINR(Number(row.original.totalAmountPaise))}</span> },
            { accessorKey: 'paidCount', header: 'Paid / Total', cell: ({ row }) => <span className="tabular-nums text-xs">{String(row.original.paidCount)} / 4</span> },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
          ]}
          exportTitle="Installment Plans — Demo"
          exportFilename="poeage-dental-installments"
        />
      )}
    </div>
  );
};

// 4. Insurance Claims
export const InsurancePage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [claims, patients, invoices] = await Promise.all([db.insuranceClaims.toArray(), db.patients.toArray(), db.invoices.toArray()]);
    const pm = new Map(patients.map((p) => [p.id, p.fullName]));
    const im = new Map(invoices.map((i) => [i.id, i.referenceNumber]));
    return claims.map((c) => ({ ...c, patientName: pm.get(c.patientId) || 'Unknown', invoiceRef: im.get(c.invoiceId) || '—' }));
  }, []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Insurance Claims (Demo)" description="Simulated claim tracking. Claim approval never automatically marks an invoice paid." />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Claim ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'patientName', header: 'Patient' },
          { accessorKey: 'invoiceRef', header: 'Invoice' },
          { accessorKey: 'insurerName', header: 'Insurer (Demo)' },
          { accessorKey: 'claimedAmountPaise', header: 'Claimed', cell: ({ row }) => <span className="tabular-nums text-xs">{formatINR(Number(row.original.claimedAmountPaise))}</span> },
          { accessorKey: 'approvedAmountPaise', header: 'Approved', cell: ({ row }) => <span className="tabular-nums text-xs">{formatINR(Number(row.original.approvedAmountPaise))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Insurance Claims — Demo"
        exportFilename="poeage-dental-insurance"
      />
    </div>
  );
};

// 5. Expenses
export const ExpensesPage: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: 'Office Supplies' as Expense['category'], description: '', amount: '', payee: '' });
  const expenses = useLiveQuery(() => db.expenses.orderBy('date').reverse().toArray(), []) ?? [];

  const handleAdd = async () => {
    const amt = Number(form.amount);
    if (!form.description || amt <= 0) {
      toast.error('Enter description and positive amount.');
      return;
    }
    const ts = nowISO();
    await db.expenses.add({
      id: generateId(),
      referenceNumber: `EXP-${new Date().getFullYear()}-${String(expenses.length + 1).padStart(4, '0')}`,
      branchId: 'br-erode',
      category: form.category,
      description: form.description,
      date: todayISO(),
      amountPaise: rupeesToPaise(amt),
      payee: form.payee || 'Demo Vendor',
      paymentMethod: 'Bank Transfer — Simulated',
      sourceType: 'manual',
      status: 'Paid',
      createdAt: ts,
      updatedAt: ts,
    });
    toast.success('Recorded expense.');
    setOpen(false);
    setForm({ category: 'Office Supplies', description: '', amount: '', payee: '' });
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Expense Management" description="Track clinic overheads, approvals, and cash-outflow records." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Expense</Button>} />
      <DataTable
        data={expenses as unknown as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Expense ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'description', header: 'Description' },
          { accessorKey: 'payee', header: 'Payee' },
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.date))}</span> },
          { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums text-xs font-semibold">{formatINR(Number(row.original.amountPaise))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Expenses — Demo"
        exportFilename="poeage-dental-expenses"
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Record Demo Expense</DialogTitle></DialogHeader>
          <DialogBody className="space-y-3">
            <div><Label>Category</Label><NativeSelect value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Expense['category'] })}>{['Clinic Rent', 'Electricity', 'Water', 'Staff Salaries', 'Dental Materials', 'Laboratory Charges', 'Equipment Maintenance', 'Office Supplies', 'Cleaning', 'Administrative Expenses'].map((c) => <option key={c} value={c}>{c}</option>)}</NativeSelect></div>
            <div><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div><Label>Payee</Label><Input value={form.payee} onChange={(e) => setForm({ ...form, payee: e.target.value })} /></div>
            <div><Label>Amount (₹)</Label><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
          </DialogBody>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleAdd}>Save Expense</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
