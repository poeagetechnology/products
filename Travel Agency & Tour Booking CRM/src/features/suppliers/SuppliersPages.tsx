import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { SUPPLIER_CATEGORIES } from '@/config/constants';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatDate, formatINR, roundMoney, toISODate } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { Supplier, SupplierBill, SupplierServiceOrder } from '@/types/models';
import { toast } from 'sonner';

export const SuppliersPage: React.FC<{ categoryFilter?: string; title?: string }> = ({
  categoryFilter,
  title = 'Supplier Directory',
}) => {
  const [open, setOpen] = useState(false);
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const [form, setForm] = useState({ name: '', category: categoryFilter || SUPPLIER_CATEGORIES[0], contactPerson: '', phone: '+91 98XXX XX888', paymentTermsDays: 15 });

  const filtered = useMemo(
    () => (categoryFilter ? suppliers.filter((s) => s.category.toLowerCase().includes(categoryFilter.toLowerCase())) : suppliers),
    [suppliers, categoryFilter],
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('supplier');
    const now = new Date().toISOString();
    await db.suppliers.add({
      id: uid('sup'),
      referenceNumber: ref,
      branchId: 'br-erode',
      name: form.name,
      category: form.category,
      destinations: ['Ooty'],
      contactPerson: form.contactPerson,
      phone: form.phone,
      email: 'partner@example.com',
      address: 'Fictional demo address',
      paymentTermsDays: form.paymentTermsDays,
      currency: 'INR',
      rating: 4.5,
      notes: 'Fictional supplier.',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Supplier ${ref} added.`);
    setOpen(false);
  };

  const cols: ColumnDef<Supplier>[] = [
    { accessorKey: 'referenceNumber', header: 'Code', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Supplier (Fictional)', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'contactPerson', header: 'Contact' },
    { accessorKey: 'paymentTermsDays', header: 'Terms', cell: ({ getValue }) => `${getValue()} days` },
    { accessorKey: 'currency', header: 'Currency' },
    { accessorKey: 'rating', header: 'Demo Rating', cell: ({ getValue }) => <span className="tabular-nums font-semibold">★ {String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title={title} subtitle="Manage fictional hotel, transport, DMC, and service suppliers." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Supplier</Button>} />
      <DataTable data={filtered} columns={cols} searchPlaceholder="Search suppliers..." />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Fictional Supplier">
        <form onSubmit={handleSave} className="space-y-3">
          <div><Label>Supplier Name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{SUPPLIER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Contact Person</Label><Input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></div>
            <div><Label>Terms (Days)</Label><Input type="number" value={form.paymentTermsDays} onChange={(e) => setForm({ ...form, paymentTermsDays: Number(e.target.value) })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Save Supplier</Button></div>
        </form>
      </Modal>
    </div>
  );
};

export const SupplierOrdersPage: React.FC = () => {
  const orders = useLiveQuery(() => db.supplierOrders.toArray(), []) || [];
  const cols: ColumnDef<SupplierServiceOrder>[] = [
    { accessorKey: 'referenceNumber', header: 'Order #', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'bookingRef', header: 'Booking' },
    { accessorKey: 'supplierName', header: 'Supplier', cell: ({ getValue }) => <div className="max-w-[180px] truncate font-medium">{String(getValue())}</div> },
    { accessorKey: 'serviceCategory', header: 'Category' },
    { accessorKey: 'startDate', header: 'Start', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'totalAgreedCost', header: 'Agreed Cost', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'paymentDueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Supplier Service Orders" subtitle="Track contracted supplier service orders linked to customer bookings." />
      <DataTable data={orders} columns={cols} searchPlaceholder="Search service orders..." />
    </div>
  );
};

export const SupplierSettlementsPage: React.FC = () => {
  const bills = useLiveQuery(() => db.supplierBills.toArray(), []) || [];
  const [paying, setPaying] = useState<SupplierBill | null>(null);
  const [amount, setAmount] = useState(0);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paying || amount <= 0 || amount > paying.outstandingAmount + 0.01) {
      return toast.error('Invalid settlement amount.');
    }
    const ref = await nextReference('supplierPayment');
    const now = new Date().toISOString();
    await db.supplierPayments.add({
      id: uid('spm'),
      referenceNumber: ref,
      branchId: paying.branchId,
      supplierId: paying.supplierId,
      supplierName: paying.supplierName,
      billId: paying.id,
      billRef: paying.referenceNumber,
      amount: roundMoney(amount),
      paymentDate: toISODate(),
      paymentMethod: 'Bank Transfer — Simulated',
      transactionRef: `SUP-DEMO-${Date.now().toString().slice(-5)}`,
      notes: 'Simulated supplier payment.',
      status: 'Recorded — Demo',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    const newPaid = roundMoney(paying.amountPaid + amount);
    const newOut = roundMoney(Math.max(0, paying.totalAmount - newPaid));
    await db.supplierBills.update(paying.id, {
      amountPaid: newPaid,
      outstandingAmount: newOut,
      status: newOut <= 0 ? 'Paid' : 'Partially Paid',
      updatedAt: now,
    });
    toast.success(`Simulated settlement ${ref} recorded.`);
    setPaying(null);
  };

  const cols: ColumnDef<SupplierBill>[] = [
    { accessorKey: 'referenceNumber', header: 'Bill #', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'supplierName', header: 'Supplier', cell: ({ getValue }) => <div className="max-w-[180px] truncate font-medium">{String(getValue())}</div> },
    { accessorKey: 'bookingRef', header: 'Booking' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'amountPaid', header: 'Paid', cell: ({ getValue }) => <span className="tabular-nums text-success">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'outstandingAmount', header: 'Balance', cell: ({ getValue }) => <span className="tabular-nums text-danger font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'act',
      header: 'Settle',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.outstandingAmount > 0 ? (
          <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setPaying(row.original); setAmount(row.original.outstandingAmount); }}>
            Pay
          </Button>
        ) : <span className="text-xs text-subtle-foreground">Settled</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Supplier Bills & Settlements" subtitle="Track supplier payables and record simulated local settlements." />
      <DataTable data={bills} columns={cols} searchPlaceholder="Search supplier bills..." />
      <Modal open={Boolean(paying)} onClose={() => setPaying(null)} title={`Record Supplier Settlement — ${paying?.referenceNumber || ''}`} size="sm">
        <form onSubmit={handlePay} className="space-y-3">
          <div className="text-xs text-muted-foreground">Outstanding Balance: <strong className="text-foreground">{formatINR(paying?.outstandingAmount || 0)}</strong></div>
          <div><Label>Settlement Amount (INR)</Label><Input type="number" step="0.01" min={1} max={paying?.outstandingAmount || 0} value={amount} onChange={(e) => setAmount(Number(e.target.value))} required /></div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setPaying(null)}>Cancel</Button><Button type="submit">Record Payment</Button></div>
        </form>
      </Modal>
    </div>
  );
};
