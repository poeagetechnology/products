import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { FileDown, Moon, Plus, ShieldCheck, AlertTriangle } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceCounter';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { postFolioCharge, recalculateFolio, runNightAuditWorkflow } from '@/domain/services/pmsService';
import { calculateCashierReconciliation } from '@/domain/calculations/hospitality';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, SelectNative, Badge } from '@/components/ui/primitives';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { exportDocumentPDF } from '@/utils/exports';
import { formatDate, formatINR, roundCurrency } from '@/utils/format';
import { generateId } from '@/utils/id';
import type { CashierSession, CorporateAccount, Expense, Folio, Invoice, NightAuditRecord, Payment, PaymentMethod } from '@/types/models';
import { toast } from 'sonner';

export function FoliosPage() {
  const { propertyId, propertyName, businessDate, isAllProperties } = usePropertyScope();
  const [selectedFolio, setSelectedFolio] = useState<Folio | null>(null);
  const [chargeDesc, setChargeDesc] = useState('');
  const [chargeAmt, setChargeAmt] = useState(500);

  const folios = useLiveQuery(async () => {
    const all = isAllProperties ? await db.folios.toArray() : await db.folios.where('propertyId').equals(propertyId).toArray();
    return all.reverse();
  }, [propertyId, isAllProperties]) ?? [];

  const folioCharges = useLiveQuery(async () => {
    if (!selectedFolio) return [];
    return db.folioCharges.where('folioId').equals(selectedFolio.id).toArray();
  }, [selectedFolio]) ?? [];

  const handleAddCharge = async () => {
    if (!selectedFolio || !chargeDesc.trim() || chargeAmt <= 0) return;
    await postFolioCharge({
      folioId: selectedFolio.id,
      propertyId: selectedFolio.propertyId,
      businessDate,
      category: 'other',
      sourceType: 'manual_post',
      sourceId: generateId(),
      description: chargeDesc.trim(),
      quantity: 1,
      unitAmount: chargeAmt,
      taxRate: 12,
    });
    const fresh = await db.folios.get(selectedFolio.id);
    if (fresh) setSelectedFolio(fresh);
    setChargeDesc('');
    setChargeAmt(500);
    toast.success('Charge posted to folio ledger');
  };

  const cols: SimpleColumn<Folio>[] = [
    { key: 'referenceNumber', header: 'Folio Ref', className: 'font-mono text-[12px]' },
    { key: 'roomNumber', header: 'Room', render: (f) => f.roomNumber ?? '—' },
    { key: 'guestName', header: 'Guest', className: 'font-medium' },
    { key: 'totalCharges', header: 'Charges', align: 'right', render: (f) => formatINR(f.totalCharges) },
    { key: 'totalPayments', header: 'Paid', align: 'right', render: (f) => formatINR(f.totalPayments + f.appliedDeposits) },
    { key: 'balance', header: 'Balance', align: 'right', render: (f) => <span className={f.balance > 0 ? 'font-semibold text-warning' : 'text-success'}>{formatINR(f.balance)}</span> },
    { key: 'status', header: 'Status', render: (f) => <StatusBadge status={f.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Guest Folios Ledger" description="Click any folio to inspect itemized postings, add charges, or download PDF statement." />
      <DataTable data={folios} columns={cols} onRowClick={(row) => setSelectedFolio(row)} exportTitle="Guest Folios" exportFilename="poeage-folios" />

      <Dialog open={Boolean(selectedFolio)} onOpenChange={(o) => !o && setSelectedFolio(null)}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>{selectedFolio?.referenceNumber} — {selectedFolio?.guestName}</DialogTitle>
            <DialogDescription>Room {selectedFolio?.roomNumber ?? 'N/A'} • Balance: {formatINR(selectedFolio?.balance ?? 0, true)}</DialogDescription>
          </DialogHeader>
          {selectedFolio && (
            <div className="space-y-4">
              <div className="rounded-lg border border-border overflow-hidden max-h-60 overflow-y-auto">
                <table className="w-full text-[12.5px]">
                  <thead className="bg-surface-secondary border-b border-border">
                    <tr>
                      <th className="px-3 py-2 text-left">Biz Date</th>
                      <th className="px-3 py-2 text-left">Description</th>
                      <th className="px-3 py-2 text-right">Tax</th>
                      <th className="px-3 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {folioCharges.map((c) => (
                      <tr key={c.id}>
                        <td className="px-3 py-2 tabular-nums">{formatDate(c.businessDate)}</td>
                        <td className="px-3 py-2">{c.description}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatINR(c.taxAmount, true)}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">{c.isCredit ? '-' : ''}{formatINR(c.totalAmount, true)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end rounded-lg bg-surface-secondary/50 p-3">
                <div className="space-y-1 sm:col-span-1"><Label>Post Charge Description</Label><Input value={chargeDesc} onChange={(e) => setChargeDesc(e.target.value)} placeholder="e.g., Airport Pickup" /></div>
                <div className="space-y-1"><Label>Amount (INR)</Label><Input type="number" min={1} value={chargeAmt} onChange={(e) => setChargeAmt(Number(e.target.value))} /></div>
                <Button size="sm" onClick={handleAddCharge}><Plus className="h-3.5 w-3.5" /> Post Charge</Button>
              </div>
            </div>
          )}
          <DialogFooter>
            {selectedFolio && (
              <Button variant="outline" size="sm" onClick={async () => {
                await exportDocumentPDF({
                  filename: `Folio-${selectedFolio.referenceNumber}`,
                  docTitle: 'Guest Folio Statement',
                  referenceNumber: selectedFolio.referenceNumber,
                  propertyName,
                  partyLabel: 'Guest',
                  partyName: selectedFolio.guestName,
                  date: businessDate,
                  meta: [{ label: 'Room', value: selectedFolio.roomNumber ?? '—' }],
                  lines: folioCharges.map((c) => ({ description: c.description, qty: c.quantity, unitPrice: c.unitAmount, tax: c.taxAmount, total: c.totalAmount })),
                  summary: [
                    { label: 'Total Charges', value: formatINR(selectedFolio.totalCharges, true) },
                    { label: 'Total Paid', value: formatINR(selectedFolio.totalPayments, true) },
                    { label: 'Balance Due', value: formatINR(selectedFolio.balance, true), bold: true },
                  ],
                });
                toast.success('Folio statement PDF downloaded');
              }}>
                <FileDown className="h-3.5 w-3.5" /> Export PDF
              </Button>
            )}
            <Button size="sm" onClick={() => setSelectedFolio(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function InvoicesPage() {
  const { propertyId, propertyName, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.invoices.toArray() : await db.invoices.where('propertyId').equals(propertyId).toArray();
    return all.reverse();
  }, [propertyId, isAllProperties]) ?? [];

  const cols: SimpleColumn<Invoice>[] = [
    { key: 'referenceNumber', header: 'Invoice No.', className: 'font-mono text-[12px]' },
    { key: 'billedToName', header: 'Billed To', className: 'font-medium' },
    { key: 'invoiceDate', header: 'Date', render: (i) => formatDate(i.invoiceDate) },
    { key: 'subtotal', header: 'Subtotal', align: 'right', render: (i) => formatINR(i.subtotal) },
    { key: 'taxAmount', header: 'Tax', align: 'right', render: (i) => formatINR(i.taxAmount) },
    { key: 'totalAmount', header: 'Total', align: 'right', render: (i) => formatINR(i.totalAmount) },
    { key: 'outstandingAmount', header: 'Balance', align: 'right', render: (i) => formatINR(i.outstandingAmount) },
    { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
    {
      key: 'actions',
      header: 'PDF',
      render: (i) => (
        <Button variant="ghost" size="icon-sm" onClick={async () => {
          await exportDocumentPDF({
            filename: `Invoice-${i.referenceNumber}`,
            docTitle: 'Hotel Invoice (Demo)',
            referenceNumber: i.referenceNumber,
            propertyName,
            partyLabel: 'Billed To',
            partyName: i.billedToName,
            date: i.invoiceDate,
            meta: [{ label: 'Status', value: i.status.toUpperCase() }],
            lines: i.lines.map((l) => ({ description: l.description, qty: l.quantity, unitPrice: l.unitPrice, tax: l.taxAmount, total: l.lineTotal })),
            summary: [
              { label: 'Subtotal', value: formatINR(i.subtotal, true) },
              { label: 'Tax', value: formatINR(i.taxAmount, true) },
              { label: 'Total Invoice', value: formatINR(i.totalAmount, true), bold: true },
              { label: 'Paid', value: formatINR(i.paidAmount, true) },
              { label: 'Balance Due', value: formatINR(i.outstandingAmount, true), bold: true },
            ],
          });
          toast.success(`Invoice ${i.referenceNumber} PDF downloaded`);
        }}>
          <FileDown className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Invoices & Billing" description="Demonstration hotel invoices generated from finalized guest folios." />
      <DataTable data={rows} columns={cols} exportTitle="Invoices Register" exportFilename="poeage-invoices" />
    </div>
  );
}

export function PaymentsPage() {
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const [open, setOpen] = useState(false);
  const [folioId, setFolioId] = useState('');
  const [amount, setAmount] = useState(1000);
  const [method, setMethod] = useState<PaymentMethod>('UPI — Simulated');
  const [type, setType] = useState<'payment' | 'deposit' | 'refund'>('payment');

  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.payments.toArray() : await db.payments.where('propertyId').equals(propertyId).toArray();
    return all.reverse();
  }, [propertyId, isAllProperties]) ?? [];
  const openFolios = useLiveQuery(async () => {
    const all = isAllProperties ? await db.folios.toArray() : await db.folios.where('propertyId').equals(propertyId).toArray();
    return all.filter((f) => f.status === 'open');
  }, [propertyId, isAllProperties]) ?? [];

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = openFolios.find((f) => f.id === (folioId || openFolios[0]?.id));
    if (!target) {
      toast.error('Select an eligible folio.');
      return;
    }
    const prefix = type === 'refund' ? 'REF' : type === 'deposit' ? 'DEP' : 'RCT';
    const ref = await nextReference(prefix, Number(businessDate.slice(0, 4)));
    const now = new Date().toISOString();
    await db.payments.add({
      id: generateId(),
      referenceNumber: ref,
      propertyId: target.propertyId,
      folioId: target.id,
      guestId: target.guestId,
      payerName: target.guestName,
      paymentType: type,
      method,
      amount: roundCurrency(amount),
      paymentDate: businessDate,
      businessDate,
      counterName: 'Front Desk Main',
      receivedBy: 'Demo Cashier',
      allocated: true,
      createdAt: now,
      updatedAt: now,
    });
    await recalculateFolio(target.id);
    toast.success(`${type} ${ref} recorded & folio updated`);
    setOpen(false);
  };

  const cols: SimpleColumn<Payment>[] = [
    { key: 'referenceNumber', header: 'Receipt Ref', className: 'font-mono text-[12px]' },
    { key: 'payerName', header: 'Guest / Account' },
    { key: 'paymentType', header: 'Type', render: (p) => <StatusBadge status={p.paymentType} /> },
    { key: 'method', header: 'Method (Demo)' },
    { key: 'paymentDate', header: 'Date', render: (p) => formatDate(p.paymentDate) },
    { key: 'amount', header: 'Amount', align: 'right', render: (p) => formatINR(p.amount) },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payments, Deposits & Refunds"
        description="Record simulated local receipts and refunds linked to guest folios."
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> Record Demo Payment</Button>}
      />
      <DataTable data={rows} columns={cols} exportTitle="Payments Register" exportFilename="poeage-payments" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Record Demo Transaction</DialogTitle></DialogHeader>
          <form onSubmit={handleRecord} className="space-y-3">
            <div className="space-y-1">
              <Label>Guest Folio</Label>
              <SelectNative value={folioId || openFolios[0]?.id || ''} onChange={(e) => setFolioId(e.target.value)}>
                {openFolios.map((f) => <option key={f.id} value={f.id}>{f.referenceNumber} — {f.guestName} (Bal {formatINR(f.balance)})</option>)}
              </SelectNative>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Type</Label>
                <SelectNative value={type} onChange={(e) => setType(e.target.value as any)}>
                  <option value="payment">Payment</option><option value="deposit">Deposit</option><option value="refund">Refund</option>
                </SelectNative>
              </div>
              <div className="space-y-1"><Label>Amount (INR)</Label><Input type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
            </div>
            <div className="space-y-1">
              <Label>Method (Simulated)</Label>
              <SelectNative value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                <option>UPI — Simulated</option><option>Card — Simulated</option><option>Cash — Demo</option><option>Bank Transfer — Simulated</option><option>Corporate Credit</option>
              </SelectNative>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Save Transaction</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function CorporateAccountsPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.corporateAccounts.toArray() : db.corporateAccounts.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const cols: SimpleColumn<CorporateAccount>[] = [
    { key: 'code', header: 'Code', className: 'font-mono text-[12px]' },
    { key: 'companyName', header: 'Company', className: 'font-medium' },
    { key: 'contactPerson', header: 'Contact' },
    { key: 'creditLimit', header: 'Credit Limit', align: 'right', render: (c) => formatINR(c.creditLimit) },
    { key: 'outstandingBalance', header: 'Outstanding', align: 'right', render: (c) => formatINR(c.outstandingBalance) },
    { key: 'discountPercent', header: 'Discount', align: 'right', render: (c) => `${c.discountPercent}%` },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Corporate Accounts" description="Contracted companies, credit limits, and outstanding receivable balances." />
      <DataTable data={rows} columns={cols} exportTitle="Corporate Accounts" exportFilename="poeage-corporate" />
    </div>
  );
}

export function ExpensesPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.expenses.toArray() : db.expenses.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const cols: SimpleColumn<Expense>[] = [
    { key: 'referenceNumber', header: 'Ref No.', className: 'font-mono text-[12px]' },
    { key: 'category', header: 'Category' },
    { key: 'description', header: 'Description' },
    { key: 'expenseDate', header: 'Date', render: (e) => formatDate(e.expenseDate) },
    { key: 'amount', header: 'Amount', align: 'right', render: (e) => formatINR(e.amount) },
    { key: 'approvalStatus', header: 'Approval', render: (e) => <StatusBadge status={e.approvalStatus} /> },
    { key: 'paymentStatus', header: 'Payment', render: (e) => <StatusBadge status={e.paymentStatus} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Expense Management" description="Track operational expenses separately from cash outflows and procurement bills." />
      <DataTable data={rows} columns={cols} exportTitle="Expenses" exportFilename="poeage-expenses" />
    </div>
  );
}

export function CashierPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const sessions = useLiveQuery(async () => isAllProperties ? db.cashierSessions.toArray() : db.cashierSessions.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const [closingTarget, setClosingTarget] = useState<CashierSession | null>(null);
  const [countedCash, setCountedCash] = useState(0);

  const handleClose = async () => {
    if (!closingTarget) return;
    const calc = calculateCashierReconciliation({
      openingCash: closingTarget.openingCash,
      cashReceipts: closingTarget.cashReceipts,
      cashRefunds: closingTarget.cashRefunds,
      cashExpenses: closingTarget.cashExpenses,
      countedClosingCash: countedCash,
    });
    await db.cashierSessions.update(closingTarget.id, {
      countedClosingCash: countedCash,
      expectedClosingCash: calc.expectedClosingCash,
      variance: calc.variance,
      closedAt: new Date().toISOString(),
      status: 'closed',
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Cashier shift ${closingTarget.referenceNumber} closed (Variance: ${formatINR(calc.variance ?? 0)})`);
    setClosingTarget(null);
  };

  const cols: SimpleColumn<CashierSession>[] = [
    { key: 'referenceNumber', header: 'Shift Ref', className: 'font-mono text-[12px]' },
    { key: 'counterName', header: 'Counter' },
    { key: 'cashierName', header: 'Cashier' },
    { key: 'businessDate', header: 'Biz Date', render: (c) => formatDate(c.businessDate) },
    { key: 'openingCash', header: 'Opening', align: 'right', render: (c) => formatINR(c.openingCash) },
    { key: 'expectedClosingCash', header: 'Expected', align: 'right', render: (c) => formatINR(c.expectedClosingCash) },
    { key: 'variance', header: 'Variance', align: 'right', render: (c) => c.variance !== undefined ? formatINR(c.variance) : '—' },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (c) => c.status === 'open' ? (
        <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => { setClosingTarget(c); setCountedCash(c.expectedClosingCash); }}>
          Close Shift
        </Button>
      ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Cashier Management" description="Open floats, counter cash inflows/outflows, and closing variance reconciliation." />
      <DataTable data={sessions} columns={cols} exportTitle="Cashier Sessions" exportFilename="poeage-cashier" />

      <Dialog open={Boolean(closingTarget)} onOpenChange={(o) => !o && setClosingTarget(null)}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Close Cashier Shift {closingTarget?.referenceNumber}</DialogTitle></DialogHeader>
          {closingTarget && (
            <div className="space-y-3 text-[13px]">
              <div className="rounded-lg bg-surface-secondary p-3 space-y-1">
                <div className="flex justify-between"><span>Expected Closing Cash</span><strong className="tabular-nums">{formatINR(closingTarget.expectedClosingCash)}</strong></div>
              </div>
              <div className="space-y-1">
                <Label>Counted Closing Cash (INR)</Label>
                <Input type="number" value={countedCash} onChange={(e) => setCountedCash(Number(e.target.value))} />
              </div>
              <div className="text-[12px] text-muted-foreground">
                Calculated Variance: <strong className="tabular-nums text-foreground">{formatINR(countedCash - closingTarget.expectedClosingCash)}</strong>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setClosingTarget(null)}>Cancel</Button>
            <Button onClick={handleClose}>Confirm &amp; Close Shift</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function NightAuditPage() {
  const { propertyId, activeProperty, businessDate, isAllProperties } = usePropertyScope();
  const activePropId = isAllProperties ? 'prop-poeage-erode' : propertyId;
  const [running, setRunning] = useState(false);

  const checks = useLiveQuery(async () => {
    const [activeStays, openCashiers, res, audits] = await Promise.all([
      db.stays.where('propertyId').equals(activePropId).filter((s) => s.status === 'active').toArray(),
      db.cashierSessions.where('propertyId').equals(activePropId).filter((c) => c.status === 'open').toArray(),
      db.reservations.where('propertyId').equals(activePropId).toArray(),
      db.nightAudits.where('propertyId').equals(activePropId).toArray(),
    ]);
    return {
      activeStays,
      openCashiers,
      unprocessedArrivals: res.filter((r) => r.checkInDate === businessDate && ['confirmed', 'room_assigned'].includes(r.status)),
      pendingDepartures: activeStays.filter((s) => s.expectedCheckOutDate <= businessDate),
      audits: audits.reverse(),
    };
  }, [activePropId, businessDate]);

  const handleRunAudit = async () => {
    setRunning(true);
    try {
      const rec = await runNightAuditWorkflow(activePropId);
      toast.success(`Night Audit ${rec.referenceNumber} complete! Posted ${rec.chargesPostedCount} charge(s). New Biz Date: ${formatDate(rec.nextBusinessDate)}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Night audit failed.');
    } finally {
      setRunning(false);
    }
  };

  const cols: SimpleColumn<NightAuditRecord>[] = [
    { key: 'referenceNumber', header: 'Audit Ref', className: 'font-mono text-[12px]' },
    { key: 'businessDate', header: 'Closed Date', render: (a) => formatDate(a.businessDate) },
    { key: 'nextBusinessDate', header: 'New Date', render: (a) => formatDate(a.nextBusinessDate) },
    { key: 'chargesPostedCount', header: 'Charges Posted', align: 'right' },
    { key: 'roomRevenuePosted', header: 'Room Rev Posted', align: 'right', render: (a) => formatINR(a.roomRevenuePosted) },
    { key: 'executedBy', header: 'Executed By' },
    { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Night Audit & Business Date Closing"
        description={`Current Hotel Business Date for ${activeProperty?.name ?? 'Property'}: ${formatDate(businessDate)} (Demo Simulation)`}
        badge={<Badge variant="champagne"><Moon className="h-3 w-3" /> {formatDate(businessDate)}</Badge>}
        actions={
          <Button onClick={handleRunAudit} disabled={running}>
            <ShieldCheck className="h-4 w-4" />
            {running ? 'Running Audit…' : 'Execute Night Audit & Advance Date'}
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4"><div className="text-[12px] text-muted-foreground">Eligible Active Stays</div><div className="kpi-figure mt-1">{checks?.activeStays.length ?? 0}</div></Card>
        <Card className="p-4"><div className="text-[12px] text-muted-foreground">Open Cashier Shifts</div><div className="kpi-figure mt-1 text-warning">{checks?.openCashiers.length ?? 0}</div></Card>
        <Card className="p-4"><div className="text-[12px] text-muted-foreground">Unprocessed Arrivals</div><div className="kpi-figure mt-1 text-info">{checks?.unprocessedArrivals.length ?? 0}</div></Card>
        <Card className="p-4"><div className="text-[12px] text-muted-foreground">Pending Departures</div><div className="kpi-figure mt-1 text-warning">{checks?.pendingDepartures.length ?? 0}</div></Card>
      </div>

      <Card className="p-3.5 border-warning/30 bg-warning/8 flex items-start gap-2.5 text-[12.5px]">
        <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
        <span>
          Night Audit posts idempotent room-night charges for every active stay (safe against retries), logs exceptions, and advances the property business date by exactly 1 day.
        </span>
      </Card>

      <DataTable data={checks?.audits ?? []} columns={cols} exportTitle="Night Audit History" exportFilename="poeage-night-audits" />
    </div>
  );
}
