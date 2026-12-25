import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { formatINR, formatDate, formatGrams } from '@/utils/format';
import { createId } from '@/utils/id';
import type { Supplier, PurchaseOrder, GoodsReceipt, PurchaseInvoice, PurchaseReturn, PaymentRecord } from '@/types';
import { PageHeader, Badge, Button, statusToBadgeTone, Modal, Label, Input, Select } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { toast } from 'sonner';

export const SuppliersPage: React.FC = () => {
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), [], []);
  const purchaseInvoices = useLiveQuery(() => db.purchaseInvoices.toArray(), [], []);
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [city, setCity] = useState('Erode');
  const [phone, setPhone] = useState('+91 90001 99999');

  const payableBySupplier = useMemo(() => {
    const m = new Map<string, number>();
    purchaseInvoices.forEach((p) => m.set(p.supplierId, (m.get(p.supplierId) ?? 0) + p.outstandingPaise));
    return m;
  }, [purchaseInvoices]);

  const columns = useMemo<ColumnDef<Supplier>[]>(
    () => [
      { header: 'Code', accessorKey: 'supplierCode', cell: ({ getValue }) => <span className="font-mono font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Supplier Name', accessorKey: 'name' },
      { header: 'Type', accessorKey: 'supplierType', cell: ({ getValue }) => getValue<string>().replace('_', ' ') },
      { header: 'Contact', accessorKey: 'contactPerson' },
      { header: 'City', accessorKey: 'city' },
      { header: 'Terms', cell: ({ row }) => `${row.original.paymentTermsDays} days` },
      { header: 'Payable', id: 'payable', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(payableBySupplier.get(row.original.id) ?? 0)}</span> },
      { header: 'Status', accessorKey: 'active', cell: ({ getValue }) => getValue<boolean>() ? <Badge tone="success">ACTIVE</Badge> : <Badge tone="archived">ARCHIVED</Badge> },
    ],
    [payableBySupplier]
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    await db.suppliers.add({
      id: createId(),
      supplierCode: `SUP-${String(suppliers.length + 1).padStart(3, '0')}`,
      name,
      contactPerson: contact,
      supplierType: 'WHOLESALER',
      city,
      phone,
      supportedMetals: ['GOLD', 'SILVER'],
      paymentTermsDays: 30,
      creditLimitPaise: 250000000,
      openingBalancePaise: 0,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    setAddOpen(false);
    setName('');
    setContact('');
    toast.success('Supplier added.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Suppliers"
        subtitle="Manufacturers, wholesalers, bullion dealers, and gemstone merchants."
        actions={<Button size="sm" onClick={() => setAddOpen(true)}><Plus className="h-3.5 w-3.5" /> Add Supplier</Button>}
      />
      <DataTable
        data={suppliers}
        columns={columns}
        searchPlaceholder="Search supplier…"
        exportTitle="Suppliers Directory"
        exportHeaders={['Code', 'Name', 'Type', 'City', 'Phone', 'Payable (₹)']}
        exportRowMapper={(s) => [s.supplierCode, s.name, s.supplierType, s.city, s.phone, ((payableBySupplier.get(s.id) ?? 0) / 100).toFixed(2)]}
      />
      <Modal open={addOpen} onOpenChange={setAddOpen} title="Add New Supplier">
        <form onSubmit={handleAdd} className="space-y-3">
          <div><Label required>Supplier Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label required>Contact Person</Label><Input value={contact} onChange={(e) => setContact(e.target.value)} required /></div>
            <div><Label required>City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} required /></div>
          </div>
          <div><Label>Demo Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button><Button type="submit">Save Supplier</Button></div>
        </form>
      </Modal>
    </div>
  );
};

export const PurchaseOrdersPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), [], []);
  const scoped = useMemo(() => pos.filter((p) => branchId === 'ALL' || p.branchId === branchId), [pos, branchId]);
  const columns = useMemo<ColumnDef<PurchaseOrder>[]>(
    () => [
      { header: 'PO #', accessorKey: 'poNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Supplier', accessorKey: 'supplierName' },
      { header: 'Order Date', accessorKey: 'orderDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Expected', accessorKey: 'expectedDeliveryDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Est. Net Wt', cell: ({ row }) => <span className="tabular-nums">{formatGrams(row.original.lines.reduce((s, l) => s + l.estimatedNetWeightMg, 0))}</span> },
      { header: 'Total Est.', accessorKey: 'totalAmountPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Purchase Orders" subtitle="Procurement orders — stock is only registered upon accepted Goods Receipt." />
      <DataTable data={scoped} columns={columns} searchPlaceholder="Search PO # or supplier…" exportTitle="Purchase Orders" exportHeaders={['PO #', 'Supplier', 'Date', 'Total (₹)', 'Status']} exportRowMapper={(p) => [p.poNumber, p.supplierName, formatDate(p.orderDate), (p.totalAmountPaise / 100).toFixed(2), p.status]} />
    </div>
  );
};

export const GoodsReceiptsPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const grns = useLiveQuery(() => db.goodsReceipts.toArray(), [], []);
  const scoped = useMemo(() => grns.filter((g) => branchId === 'ALL' || g.branchId === branchId), [grns, branchId]);
  const columns = useMemo<ColumnDef<GoodsReceipt>[]>(
    () => [
      { header: 'GRN #', accessorKey: 'grnNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'PO #', accessorKey: 'poNumber', cell: ({ getValue }) => getValue<string>() ?? '—' },
      { header: 'Supplier', accessorKey: 'supplierName' },
      { header: 'Delivery Ref', accessorKey: 'supplierDeliveryRef' },
      { header: 'Receipt Date', accessorKey: 'receiptDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Inspection', accessorKey: 'inspectionResult', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>()}</Badge> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Goods Receipt Notes (GRN)" subtitle="Register inspected jewellery deliveries into inventory exactly once." />
      <DataTable data={scoped} columns={columns} searchPlaceholder="Search GRN # or supplier…" />
    </div>
  );
};

export const PurchaseInvoicesPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const invoices = useLiveQuery(() => db.purchaseInvoices.toArray(), [], []);
  const scoped = useMemo(() => invoices.filter((p) => branchId === 'ALL' || p.branchId === branchId), [invoices, branchId]);
  const columns = useMemo<ColumnDef<PurchaseInvoice>[]>(
    () => [
      { header: 'Purchase #', accessorKey: 'purchaseNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Supplier Ref', accessorKey: 'supplierInvoiceRef' },
      { header: 'Supplier', accessorKey: 'supplierName' },
      { header: 'Date', accessorKey: 'invoiceDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Total', accessorKey: 'totalAmountPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Paid', accessorKey: 'paidAmountPaise', cell: ({ getValue }) => <span className="tabular-nums text-[var(--poeage-success)]">{formatINR(getValue<number>())}</span> },
      { header: 'Outstanding', accessorKey: 'outstandingPaise', cell: ({ getValue }) => <span className="tabular-nums text-[var(--poeage-danger)]">{formatINR(getValue<number>())}</span> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Purchase Invoices" subtitle="Accounts-payable recognition separated from physical goods receipt." />
      <DataTable data={scoped} columns={columns} searchPlaceholder="Search purchase # or supplier…" exportTitle="Purchase Invoices" exportHeaders={['Purchase #', 'Supplier', 'Date', 'Total (₹)', 'Outstanding (₹)', 'Status']} exportRowMapper={(p) => [p.purchaseNumber, p.supplierName, formatDate(p.invoiceDate), (p.totalAmountPaise / 100).toFixed(2), (p.outstandingPaise / 100).toFixed(2), p.status]} />
    </div>
  );
};

export const PurchaseReturnsPage: React.FC = () => {
  const returns = useLiveQuery(() => db.purchaseReturns.toArray(), [], []);
  const columns = useMemo<ColumnDef<PurchaseReturn>[]>(
    () => [
      { header: 'Return #', accessorKey: 'returnNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Purchase #', accessorKey: 'purchaseNumber' },
      { header: 'Supplier', accessorKey: 'supplierName' },
      { header: 'Date', accessorKey: 'returnDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Weight', accessorKey: 'weightMg', cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>())}</span> },
      { header: 'Amount', accessorKey: 'amountPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>()}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Purchase Returns" subtitle="Supplier credit and return adjustments linked to original purchase invoices." />
      <DataTable data={returns} columns={columns} searchPlaceholder="Search return # or supplier…" />
    </div>
  );
};

export const SupplierPaymentsPage: React.FC = () => {
  const payments = useLiveQuery(() => db.payments.filter((p) => p.partyType === 'SUPPLIER').toArray(), [], []);
  const columns = useMemo<ColumnDef<PaymentRecord>[]>(
    () => [
      { header: 'Voucher #', accessorKey: 'receiptNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Date', accessorKey: 'paymentDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Supplier', accessorKey: 'partyName' },
      { header: 'Reference', accessorKey: 'referenceDocNumber' },
      { header: 'Method', accessorKey: 'method' },
      { header: 'Amount', accessorKey: 'amountPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Supplier Payments" subtitle="Outward payment vouchers allocated against supplier purchase invoices." />
      <DataTable data={payments} columns={columns} searchPlaceholder="Search voucher # or supplier…" emptyTitle="No supplier payment vouchers yet" emptyDescription="Outward payments recorded against supplier invoices will appear here." />
    </div>
  );
};
