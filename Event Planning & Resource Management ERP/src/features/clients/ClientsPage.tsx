import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { PageHeader } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal, FormField, inputCls, btnPrimary, btnSecondary } from '@/components/ui/Modal';
import { getInvoiceOutstandingPaise } from '@/domain/calculations/finance';
import { generateBrandedPdf } from '@/utils/export';
import { formatINR, formatPdfINR, uuid } from '@/utils/format';
import type { Client, ClientCategory } from '@/types/erp';

const CATEGORIES: ClientCategory[] = [
  'Corporate Client', 'Individual Client', 'Educational Institution',
  'Government or Public Organization', 'Exhibition Organizer', 'Association',
  'Entertainment Agency', 'Event Partner',
];

export function ClientsPage() {
  const { activeUserId, activeUserName, activeBranchId } = useAppStore();
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.clientPayments.toArray(), []) ?? [];

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    companyName: '',
    category: 'Corporate Client' as ClientCategory,
    contactPerson: '',
    phone: '+91 98420-XX000',
    email: 'client@example.com',
    city: 'Coimbatore',
    billingAddress: '',
    paymentTerms: 'Net 15 Days',
    gstin: '',
  });

  const enriched = useMemo(() => {
    return clients.map((c) => {
      const cliEvents = events.filter((e) => e.clientId === c.id && e.status !== 'Archived');
      const cliInvoices = invoices.filter((i) => i.clientId === c.id && !['Void', 'Draft'].includes(i.status));
      const totalInvoicedPaise = cliInvoices.reduce((s, i) => s + i.grandTotalPaise, 0);
      const outstandingPaise = cliInvoices.reduce((s, i) => s + getInvoiceOutstandingPaise(i, payments), 0);
      return { ...c, totalEvents: cliEvents.length, totalInvoicedPaise, outstandingPaise };
    });
  }, [clients, events, invoices, payments]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim()) {
      toast.error('Company/client name is required');
      return;
    }
    const refNumber = await nextRef('CLI', false);
    const now = new Date().toISOString();
    await db.clients.add({
      id: uuid(),
      refNumber,
      name: form.companyName,
      companyName: form.companyName,
      category: form.category,
      contactPerson: form.contactPerson || form.companyName,
      phone: form.phone,
      email: form.email,
      billingAddress: form.billingAddress || form.city,
      city: form.city,
      state: 'Tamil Nadu',
      postalCode: '641001',
      gstin: form.gstin || undefined,
      paymentTerms: form.paymentTerms,
      accountManagerId: activeUserId,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
      branchId: activeBranchId === 'ALL' ? 'br-cbe' : activeBranchId,
    });
    await logActivity({ userId: activeUserId, userName: activeUserName, module: 'Clients', recordRef: refNumber, actionType: 'Create', summary: `Added client ${form.companyName}` });
    toast.success(`Client ${refNumber} added`);
    setOpen(false);
    setForm((f) => ({ ...f, companyName: '', contactPerson: '', billingAddress: '', gstin: '' }));
  };

  const downloadStatement = async (cli: (typeof enriched)[number]) => {
    const cliInvs = invoices.filter((i) => i.clientId === cli.id && i.status !== 'Void');
    await generateBrandedPdf({
      title: 'Client Account Statement',
      subtitle: cli.companyName,
      refNumber: cli.refNumber,
      metaPairs: [
        { label: 'Contact', value: cli.contactPerson },
        { label: 'City', value: cli.city },
        { label: 'Payment Terms', value: cli.paymentTerms },
        { label: 'Total Events', value: String(cli.totalEvents) },
      ],
      headers: ['Invoice #', 'Type', 'Issue Date', 'Due Date', 'Total', 'Outstanding', 'Status'],
      rows: cliInvs.map((i) => [
        i.refNumber,
        i.invoiceType,
        i.issueDate,
        i.dueDate,
        formatPdfINR(i.grandTotalPaise),
        formatPdfINR(getInvoiceOutstandingPaise(i, payments)),
        i.status,
      ]),
      totals: [
        { label: 'Total Invoiced:', value: formatPdfINR(cli.totalInvoicedPaise) },
        { label: 'Outstanding:', value: formatPdfINR(cli.outstandingPaise) },
      ],
      filename: `statement-${cli.refNumber.toLowerCase()}.pdf`,
    });
    toast.success('Client statement PDF downloaded');
  };

  const columns = useMemo<ColumnDef<(typeof enriched)[number], any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Client ID', cell: ({ row }) => <span className="font-mono text-xs text-primary font-medium">{row.original.refNumber}</span> },
      { accessorKey: 'companyName', header: 'Client Name', cell: ({ row }) => <div><div className="font-medium text-foreground">{row.original.companyName}</div><div className="text-[11px] text-muted-foreground">{row.original.contactPerson}</div></div> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'totalEvents', header: 'Events', cell: ({ row }) => <span className="tabular-nums font-medium">{row.original.totalEvents}</span> },
      { accessorKey: 'totalInvoicedPaise', header: 'Total Invoiced', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.totalInvoicedPaise)}</span> },
      { accessorKey: 'outstandingPaise', header: 'Outstanding', cell: ({ row }) => <span className={`tabular-nums font-semibold ${row.original.outstandingPaise > 0 ? 'text-status-warning' : 'text-status-success'}`}>{formatINR(row.original.outstandingPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'statement',
        header: 'Statement',
        enableSorting: false,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              downloadStatement(row.original);
            }}
            className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-medium hover:bg-secondary"
          >
            <FileText className="h-3 w-3" /> PDF
          </button>
        ),
      },
    ],
    [invoices, payments],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Clients"
        description="Customer relationship directory with dynamically calculated event counts, invoiced totals and statements."
        actions={
          <button type="button" onClick={() => setOpen(true)} className={btnPrimary}>
            <Plus className="h-4 w-4" /> New Client
          </button>
        }
      />

      <DataTable
        data={enriched}
        columns={columns}
        searchPlaceholder="Search client ID, name, city…"
        exportTitle="Clients Directory"
        exportHeaders={['ID', 'Client', 'Category', 'City', 'Events', 'Invoiced', 'Outstanding', 'Status']}
        exportRow={(c) => [c.refNumber, c.companyName, c.category, c.city, c.totalEvents, c.totalInvoicedPaise / 100, c.outstandingPaise / 100, c.status]}
        filters={[{ key: 'category', label: 'Category', options: CATEGORIES.map((c) => ({ label: c, value: c })) }]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add New Client"
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnSecondary}>Cancel</button>
            <button type="submit" form="client-form" className={btnPrimary}>Save Client</button>
          </>
        }
      >
        <form id="client-form" onSubmit={handleCreate} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField label="Company / Client Name" required className="sm:col-span-2">
            <input className={inputCls} value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required />
          </FormField>
          <FormField label="Category">
            <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ClientCategory })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </FormField>
          <FormField label="Contact Person">
            <input className={inputCls} value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
          </FormField>
          <FormField label="City">
            <input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </FormField>
          <FormField label="Payment Terms">
            <input className={inputCls} value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} />
          </FormField>
          <FormField label="Phone (Masked Demo)">
            <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </FormField>
          <FormField label="Email (Example)">
            <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}
