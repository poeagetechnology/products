import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, logActivity } from '@/database/db';
import { nextReference } from '@/domain/services/referenceService';
import { calculateArtistFeeNetPayable, calculateBudgetSummary, calculateInvoiceTotals, calculatePettyCashBalance } from '@/domain/calculations/finance';
import { formatCompactCurrency, formatDate, generateId } from '@/lib/utils';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select } from '@/components/ui/primitives';
import { KpiCard, PageHeader, SimpleDataTable, StatusBadge } from '@/components/shared/Common';
import { generateBrandedPdf } from '@/lib/exporters';
import { toast } from 'sonner';
import { FileDown, Plus } from 'lucide-react';

export function BudgetsPage() {
  const items = useLiveQuery(() => db.budgetItems.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const [projFilter, setProjFilter] = useState('all');
  const filtered = items.filter((i) => projFilter === 'all' || i.projectId === projFilter);
  const sum = calculateBudgetSummary(filtered);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Production Budgets"
        subtitle="Department-wise approved estimates, commitments, actual costs, paid amounts, and budget variance."
        actions={
          <Select className="w-56 h-8 text-xs" value={projFilter} onChange={(e) => setProjFilter(e.target.value)}>
            <option value="all">All Productions</option>
            {projects.slice(0, 10).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </Select>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <KpiCard label="Approved Budget" value={formatCompactCurrency(sum.approved)} tone="info" />
        <KpiCard label="Committed" value={formatCompactCurrency(sum.committed)} tone="warning" />
        <KpiCard label="Actual Recorded" value={formatCompactCurrency(sum.actual)} tone="gold" />
        <KpiCard label="Paid Amount" value={formatCompactCurrency(sum.paid)} tone="success" />
        <KpiCard label="Variance" value={formatCompactCurrency(sum.variance)} hint={`${sum.utilizationPct}% utilized`} tone={sum.variance > 0 ? 'danger' : 'success'} />
      </div>

      <SimpleDataTable
        rows={filtered}
        exportTitle="Production Budget Summary"
        exportFilename="poeage-production-budgets"
        columns={[
          { key: 'proj', label: 'Project', render: (b) => projects.find((p) => p.id === b.projectId)?.title || '—', exportValue: (b) => projects.find((p) => p.id === b.projectId)?.title || '' },
          { key: 'dept', label: 'Department', render: (b) => b.department, exportValue: (b) => b.department },
          { key: 'cat', label: 'Category', render: (b) => b.category, exportValue: (b) => b.category },
          { key: 'app', label: 'Approved', render: (b) => formatCompactCurrency(b.approvedAmount), exportValue: (b) => b.approvedAmount },
          { key: 'com', label: 'Committed', render: (b) => formatCompactCurrency(b.committedAmount), exportValue: (b) => b.committedAmount },
          { key: 'act', label: 'Actual', render: (b) => formatCompactCurrency(b.actualAmount), exportValue: (b) => b.actualAmount },
          { key: 'paid', label: 'Paid', render: (b) => formatCompactCurrency(b.paidAmount), exportValue: (b) => b.paidAmount },
        ]}
      />
    </div>
  );
}

export function ArtistPaymentsPage() {
  const fees = useLiveQuery(() => db.artistFees.toArray(), []) || [];
  const artists = useLiveQuery(() => db.artists.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];

  const markPaid = async (id: string) => {
    const f = await db.artistFees.get(id);
    if (!f) return;
    await db.artistFees.update(id, { paidAmount: f.agreedFee, status: 'Recorded Paid — Demo' });
    await logActivity('Artist Payments', 'Recorded Paid', f.ref, `Simulated payment recorded for ${f.ref}`);
    toast.success(`Recorded demo payment for ${f.ref}.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Artist Fees & Payments" subtitle="Eligible engagement fees, advances, partial payments, and printable payment statements." />
      <SimpleDataTable
        rows={fees}
        exportTitle="Artist Fee Register"
        exportFilename="poeage-artist-fees"
        columns={[
          { key: 'ref', label: 'Ref', render: (f) => <span className="font-mono text-gold">{f.ref}</span>, exportValue: (f) => f.ref },
          { key: 'artist', label: 'Artist', render: (f) => artists.find((a) => a.id === f.artistId)?.name || '—', exportValue: (f) => artists.find((a) => a.id === f.artistId)?.name || '' },
          { key: 'proj', label: 'Project', render: (f) => projects.find((p) => p.id === f.projectId)?.title || '—', exportValue: (f) => projects.find((p) => p.id === f.projectId)?.title || '' },
          { key: 'agreed', label: 'Agreed Fee', render: (f) => formatCompactCurrency(f.agreedFee), exportValue: (f) => f.agreedFee },
          { key: 'net', label: 'Net Payable', render: (f) => formatCompactCurrency(calculateArtistFeeNetPayable(f)), exportValue: (f) => calculateArtistFeeNetPayable(f) },
          { key: 'paid', label: 'Paid', render: (f) => formatCompactCurrency(f.paidAmount), exportValue: (f) => f.paidAmount },
          { key: 'status', label: 'Status', render: (f) => <StatusBadge status={f.status} />, exportValue: (f) => f.status },
          {
            key: 'act',
            label: 'Action',
            render: (f) =>
              f.status !== 'Recorded Paid — Demo' ? (
                <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => markPaid(f.id)}>
                  Record Paid
                </Button>
              ) : (
                <span className="text-[11px] text-success">Settled</span>
              ),
          },
        ]}
      />
    </div>
  );
}

export function CrewPaymentsPage() {
  const payments = useLiveQuery(() => db.crewPayments.toArray(), []) || [];
  const crew = useLiveQuery(() => db.crew.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Crew Payments & Freelance Settlements" subtitle="Separate from salaried employee payroll to prevent double-counting." />
      <SimpleDataTable
        rows={payments}
        exportTitle="Crew Payment Register"
        exportFilename="poeage-crew-payments"
        columns={[
          { key: 'ref', label: 'Ref', render: (c) => <span className="font-mono text-gold">{c.ref}</span>, exportValue: (c) => c.ref },
          { key: 'name', label: 'Crew Member', render: (c) => crew.find((m) => m.id === c.crewMemberId)?.name || '—', exportValue: (c) => crew.find((m) => m.id === c.crewMemberId)?.name || '' },
          { key: 'dept', label: 'Department', render: (c) => c.department, exportValue: (c) => c.department },
          { key: 'rate', label: 'Agreed', render: (c) => formatCompactCurrency(c.rate), exportValue: (c) => c.rate },
          { key: 'paid', label: 'Paid', render: (c) => formatCompactCurrency(c.paidAmount), exportValue: (c) => c.paidAmount },
          { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} />, exportValue: (c) => c.status },
        ]}
      />
    </div>
  );
}

export function VendorsPage() {
  const vendors = useLiveQuery(() => db.vendors.toArray(), []) || [];
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) || [];
  return (
    <div className="space-y-6">
      <PageHeader title="Vendors & Purchase Orders" subtitle="Production suppliers, work orders, billed amounts, and settlement tracking." />
      <SimpleDataTable
        rows={pos}
        exportTitle="Purchase Orders & Payables"
        exportFilename="poeage-purchase-orders"
        columns={[
          { key: 'ref', label: 'PO Ref', render: (p) => <span className="font-mono text-gold">{p.ref}</span>, exportValue: (p) => p.ref },
          { key: 'vendor', label: 'Vendor', render: (p) => vendors.find((v) => v.id === p.vendorId)?.name || '—', exportValue: (p) => vendors.find((v) => v.id === p.vendorId)?.name || '' },
          { key: 'desc', label: 'Description', render: (p) => p.description, exportValue: (p) => p.description },
          { key: 'tot', label: 'Total', render: (p) => formatCompactCurrency(p.totalAmount), exportValue: (p) => p.totalAmount },
          { key: 'paid', label: 'Paid', render: (p) => formatCompactCurrency(p.paidAmount), exportValue: (p) => p.paidAmount },
          { key: 'due', label: 'Due Date', render: (p) => formatDate(p.dueDate), exportValue: (p) => p.dueDate },
          { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status} />, exportValue: (p) => p.status },
        ]}
      />
      <SimpleDataTable
        rows={vendors}
        exportTitle="Vendor Directory"
        exportFilename="poeage-vendors"
        columns={[
          { key: 'code', label: 'Code', render: (v) => <span className="font-mono text-gold">{v.code}</span>, exportValue: (v) => v.code },
          { key: 'name', label: 'Vendor Name', render: (v) => v.name, exportValue: (v) => v.name },
          { key: 'cat', label: 'Category', render: (v) => v.category, exportValue: (v) => v.category },
          { key: 'city', label: 'City', render: (v) => v.city, exportValue: (v) => v.city },
          { key: 'terms', label: 'Terms', render: (v) => v.paymentTerms, exportValue: (v) => v.paymentTerms },
          { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v.status} />, exportValue: (v) => v.status },
        ]}
      />
    </div>
  );
}

export function ExpensesPage() {
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [cat, setCat] = useState('Catering');

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim() || !Number(amount)) return;
    const ref = await nextReference('expense');
    await db.expenses.put({
      id: generateId(),
      ref,
      projectId: projects[0]?.id || 'proj-1',
      department: 'Production',
      category: cat,
      description: desc.trim(),
      amount: Math.max(0, Number(amount)),
      date: new Date().toISOString().slice(0, 10),
      payee: 'Demo Vendor',
      receiptRef: `RCPT-${ref}`,
      status: 'Approved',
      paymentMode: 'Bank Transfer — Demo',
    });
    await logActivity('Expenses', 'Recorded', ref, `Added expense "${desc.trim()}"`);
    setDesc('');
    setAmount('');
    toast.success(`Expense ${ref} recorded.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Production Expenses" subtitle="Track shoot-day and departmental expenses linked to demonstration budgets." />
      <Card>
        <CardHeader><CardTitle>Quick Record Expense</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={addExpense} className="flex flex-col sm:flex-row gap-2.5 items-end">
            <div className="flex-1 w-full"><Label>Description</Label><Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="e.g., Extra lighting gel & tape" required /></div>
            <div className="w-full sm:w-44"><Label>Category</Label><Select value={cat} onChange={(e) => setCat(e.target.value)}><option>Catering</option><option>Production Travel</option><option>Equipment Rental</option><option>Props</option><option>Location Expenses</option></Select></div>
            <div className="w-full sm:w-36"><Label>Amount (INR)</Label><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="15000" required /></div>
            <Button type="submit" size="sm"><Plus className="h-3.5 w-3.5" /> Record</Button>
          </form>
        </CardContent>
      </Card>
      <SimpleDataTable
        rows={expenses}
        exportTitle="Production Expenses"
        exportFilename="poeage-expenses"
        columns={[
          { key: 'ref', label: 'Ref', render: (e) => <span className="font-mono text-gold">{e.ref}</span>, exportValue: (e) => e.ref },
          { key: 'desc', label: 'Description', render: (e) => e.description, exportValue: (e) => e.description },
          { key: 'cat', label: 'Category', render: (e) => e.category, exportValue: (e) => e.category },
          { key: 'date', label: 'Date', render: (e) => formatDate(e.date), exportValue: (e) => e.date },
          { key: 'amt', label: 'Amount', render: (e) => formatCompactCurrency(e.amount), exportValue: (e) => e.amount },
          { key: 'status', label: 'Status', render: (e) => <StatusBadge status={e.status} />, exportValue: (e) => e.status },
        ]}
      />
    </div>
  );
}

export function PettyCashPage() {
  const entries = useLiveQuery(() => db.pettyCash.toArray(), []) || [];
  const bal = calculatePettyCashBalance(entries);
  return (
    <div className="space-y-5">
      <PageHeader title="Petty Cash Reconciliation" subtitle="Expected Closing Balance = Opening + Inflows − Outflows + Returns." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Opening Float" value={formatCompactCurrency(bal.opening)} tone="info" />
        <KpiCard label="Inflows & Returns" value={formatCompactCurrency(bal.inflows + bal.returns)} tone="success" />
        <KpiCard label="Outflows" value={formatCompactCurrency(bal.outflows)} tone="danger" />
        <KpiCard label="Expected Balance" value={formatCompactCurrency(bal.balance)} tone="gold" />
      </div>
      <SimpleDataTable
        rows={entries}
        columns={[
          { key: 'ref', label: 'Ref', render: (e) => <span className="font-mono text-gold">{e.reference}</span> },
          { key: 'date', label: 'Date', render: (e) => formatDate(e.date) },
          { key: 'type', label: 'Type', render: (e) => <StatusBadge status={e.type} /> },
          { key: 'desc', label: 'Description', render: (e) => e.description },
          { key: 'amt', label: 'Amount', render: (e) => formatCompactCurrency(e.amount) },
        ]}
      />
    </div>
  );
}

export function InvoicesPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const exportInvPdf = (inv: (typeof invoices)[number]) => {
    const totals = calculateInvoiceTotals(inv);
    generateBrandedPdf({
      title: `Demonstration Invoice — ${inv.clientName}`,
      reference: inv.ref,
      subtitle: `Milestone: ${inv.milestone} • Due: ${formatDate(inv.dueDate)}`,
      headers: ['Line Description', 'Qty', 'Unit Price', 'Discount'],
      rows: inv.lines.map((l) => [l.description, l.quantity, formatCompactCurrency(l.unitPrice), formatCompactCurrency(l.discount)]),
      summaryPairs: [
        { label: 'Subtotal', value: formatCompactCurrency(totals.subtotal) },
        { label: `Tax (${inv.taxPercent}%)`, value: formatCompactCurrency(totals.tax) },
        { label: 'Invoice Total', value: formatCompactCurrency(totals.total) },
        { label: 'Paid', value: formatCompactCurrency(inv.paidAmount) },
        { label: 'Outstanding', value: formatCompactCurrency(totals.outstanding) },
      ],
      filename: inv.ref,
    });
  };
  return (
    <div className="space-y-5">
      <PageHeader title="Client Invoices & Profitability" subtitle="Commissioned fictional commercial & corporate film billing with integer-paise safe arithmetic." />
      <SimpleDataTable
        rows={invoices}
        exportTitle="Client Invoice Register"
        exportFilename="poeage-invoices"
        columns={[
          { key: 'ref', label: 'Invoice Ref', render: (i) => <span className="font-mono text-gold">{i.ref}</span>, exportValue: (i) => i.ref },
          { key: 'client', label: 'Fictional Client', render: (i) => i.clientName, exportValue: (i) => i.clientName },
          { key: 'total', label: 'Total', render: (i) => formatCompactCurrency(calculateInvoiceTotals(i).total), exportValue: (i) => calculateInvoiceTotals(i).total },
          { key: 'out', label: 'Outstanding', render: (i) => formatCompactCurrency(calculateInvoiceTotals(i).outstanding), exportValue: (i) => calculateInvoiceTotals(i).outstanding },
          { key: 'status', label: 'Status', render: (i) => <StatusBadge status={i.status} />, exportValue: (i) => i.status },
          { key: 'pdf', label: 'Document', render: (i) => <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => exportInvPdf(i)}><FileDown className="h-3 w-3" /> PDF</Button> },
        ]}
      />
    </div>
  );
}
