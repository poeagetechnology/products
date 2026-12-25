import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { calculateInvoiceLine, calculateInvoiceTotals } from '@/services/calculation.service';
import { exportInvoicePdf } from '@/services/export.service';
import { usePreferenceStore } from '@/stores/preference.store';
import type { Invoice, InvoiceLine } from '@/types/models';
import { addDaysISO, formatDate, formatINR, generateId, todayISO } from '@/utils/format';

export function InvoicesPage() {
  const { financialYear } = usePreferenceStore();
  const [open, setOpen] = useState(false);

  const invoices = useLiveQuery(() => db.invoices.filter((i) => !i.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.filter((c) => !c.isArchived).toArray(), []) ?? [];
  const services = useLiveQuery(() => db.services.filter((s) => !s.isArchived).toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get('default'), []);

  const [form, setForm] = useState({
    clientId: '',
    serviceId: '',
    quantity: 1,
    unitPrice: 15000,
    discount: 0,
    taxRate: 18,
    dueDate: addDaysISO(todayISO(), 21),
  });

  const calc = useMemo(
    () =>
      calculateInvoiceLine({
        quantity: Number(form.quantity) || 1,
        unitPrice: Number(form.unitPrice) || 0,
        discount: Number(form.discount) || 0,
        taxRate: Number(form.taxRate) || 0,
      }),
    [form],
  );

  const handleCreate = async () => {
    const client = clients.find((c) => c.id === form.clientId) || clients[0];
    const svc = services.find((s) => s.id === form.serviceId) || services[0];
    if (!client || !svc) return;

    const line: InvoiceLine = {
      id: generateId(),
      serviceId: svc.id,
      description: svc.name,
      sacCode: svc.sacCode,
      quantity: Number(form.quantity) || 1,
      unitPrice: Number(form.unitPrice) || 0,
      discount: Number(form.discount) || 0,
      taxRate: Number(form.taxRate) || 0,
      taxableAmount: calc.taxableAmount,
      taxAmount: calc.taxAmount,
      lineTotal: calc.lineTotal,
    };
    const totals = calculateInvoiceTotals([line]);
    const now = new Date().toISOString();
    const inv: Invoice = {
      id: generateId(),
      invoiceNo: `${settings?.prefixes.invoice || 'INV'}-${financialYear.slice(2, 4)}-${String(invoices.length + 1).padStart(4, '0')}`,
      clientId: client.id,
      financialYear,
      date: todayISO(),
      dueDate: form.dueDate,
      billingName: client.legalBusinessName,
      billingAddress: `${client.addressLine1}, ${client.city}, ${client.state} - ${client.pincode}`,
      billingGstin: client.gstin,
      placeOfSupply: client.state,
      lines: [line],
      taxableTotal: totals.taxableTotal,
      taxTotal: totals.taxTotal,
      invoiceTotal: totals.invoiceTotal,
      amountPaid: 0,
      creditAdjusted: 0,
      outstandingBalance: totals.invoiceTotal,
      status: 'Issued',
      terms: 'Demo invoice — no official e-invoice or IRN.',
      notes: '',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-0001',
      updatedBy: 'emp-0001',
      isArchived: false,
    };
    await db.invoices.add(inv);
    toast.success(`Invoice ${inv.invoiceNo} issued (${formatINR(inv.invoiceTotal)})`);
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Invoices & Professional Billing"
        description="Decimal-safe GST-configurable invoicing with immutable billing snapshots. Does not claim official e-invoice or IRN generation."
        badge="Demo Invoicing"
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
            <Plus className="h-3.5 w-3.5" /> Create Invoice
          </button>
        }
      />

      <DataTable
        data={invoices}
        exportTitle="Invoices Register"
        exportFilename="poeage-ca-invoices"
        columns={[
          { accessorKey: 'invoiceNo', header: 'Invoice No', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-tealbrand">{row.original.invoiceNo}</span> },
          { accessorKey: 'billingName', header: 'Client (Snapshot)' },
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
          { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
          { accessorKey: 'taxableTotal', header: 'Taxable', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.taxableTotal)}</span> },
          { accessorKey: 'taxTotal', header: 'Tax', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.taxTotal)}</span> },
          { accessorKey: 'invoiceTotal', header: 'Total', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.invoiceTotal)}</span> },
          { accessorKey: 'amountPaid', header: 'Paid', cell: ({ row }) => <span className="tabular-nums text-emerald-700 dark:text-emerald-400">{formatINR(row.original.amountPaid)}</span> },
          { accessorKey: 'outstandingBalance', header: 'Balance', cell: ({ row }) => <span className={`tabular-nums font-semibold ${row.original.outstandingBalance > 0 ? 'text-red-600' : 'text-muted-foreground'}`}>{formatINR(row.original.outstandingBalance)}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          {
            id: 'actions',
            header: 'PDF',
            cell: ({ row }) => (
              <button type="button" onClick={() => exportInvoicePdf(row.original, settings)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-muted">
                <Download className="h-3 w-3" /> PDF
              </button>
            ),
          },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Create Professional Fee Invoice" footer={
        <>
          <button type="button" onClick={() => setOpen(false)} className="rounded border border-border px-3 py-1.5 text-xs">Cancel</button>
          <button type="button" onClick={handleCreate} className="rounded bg-navy px-4 py-1.5 text-xs font-semibold text-white">Issue Invoice</button>
        </>
      }>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div><label className="font-medium">Client</label><select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{clients.map((c) => <option key={c.id} value={c.id}>{c.legalBusinessName}</option>)}</select></div>
          <div><label className="font-medium">Service</label><select value={form.serviceId} onChange={(e) => {
            const s = services.find((sv) => sv.id === e.target.value);
            setForm({ ...form, serviceId: e.target.value, unitPrice: s?.standardFee ?? form.unitPrice, taxRate: s?.taxRate ?? 18 });
          }} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div><label className="font-medium">Quantity</label><input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5 tabular-nums" /></div>
          <div><label className="font-medium">Unit Price (INR)</label><input type="number" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5 tabular-nums" /></div>
          <div><label className="font-medium">Discount (INR)</label><input type="number" value={form.discount} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5 tabular-nums" /></div>
          <div><label className="font-medium">GST Rate (%)</label><input type="number" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5 tabular-nums" /></div>
          <div><label className="font-medium">Due Date</label><input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div className="rounded-md border border-tealbrand/30 bg-tealbrand/5 p-2.5 flex flex-col justify-center">
            <div className="text-[11px] text-muted-foreground">Taxable: {formatINR(calc.taxableAmount, true)} | Tax: {formatINR(calc.taxAmount, true)}</div>
            <div className="font-heading text-base font-bold text-tealbrand tabular-nums">Total: {formatINR(calc.lineTotal, true)}</div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
