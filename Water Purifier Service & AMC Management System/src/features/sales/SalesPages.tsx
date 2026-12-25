import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, ArrowRightCircle, PackagePlus, Receipt } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import type { Quotation, SalesOrder } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/forms/ModalDrawer';
import { Button, Input, Label, Select, PageHeader, StatusBadge, CurrencyDisplay, DateDisplay } from '@/components/ui/primitives';
import { formatINR, nowISO, todayISO, uid } from '@/utils/format';
import { addDays } from 'date-fns';

export function QuotationsPage() {
  const quotations = useLiveQuery(() => db.quotations.reverse().toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ customerId: '', productId: '', type: 'Water Purifier Sale', qty: 1, installCharge: 650 });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cus = customers.find((c) => c.id === form.customerId);
    const prod = products.find((p) => p.id === form.productId);
    if (!cus || !prod) {
      toast.error('Please select customer and product.');
      return;
    }
    const ts = nowISO();
    const code = await nextRef('POEAGE-QTN');
    const sub = prod.sellingPricePaise * form.qty;
    const inst = form.installCharge * 100;
    const tax = Math.round(((sub + inst) * prod.taxPercent) / 100);
    await db.quotations.add({
      id: uid(), quotationNumber: code, type: form.type, customerId: cus.id, branchId: cus.branchId,
      date: todayISO(), validUntil: addDays(new Date(), 15).toISOString().slice(0, 10),
      items: [{ id: uid(), productId: prod.id, description: prod.name, quantity: form.qty, unitPricePaise: prod.sellingPricePaise, discountPaise: 0, taxPercent: prod.taxPercent }],
      installationChargePaise: inst, transportChargePaise: 0, subtotalPaise: sub + inst,
      discountPaise: 0, taxPaise: tax, totalPaise: sub + inst + tax,
      paymentTerms: 'Net 15 Days', warrantyTerms: `${prod.warrantyMonths} months recorded demo warranty.`,
      status: 'Issued', createdAt: ts, updatedAt: ts,
    });
    await logActivity({ module: 'Quotations', action: 'Created', recordRef: code, description: `Created quotation for ${cus.name}` });
    toast.success(`Quotation ${code} created`);
    setOpen(false);
  };

  const convertToOrder = async (q: Quotation) => {
    if (q.status === 'Converted' || q.convertedToId) {
      toast.error('Quotation is already converted.');
      return;
    }
    const ts = nowISO();
    const soCode = await nextRef('POEAGE-SO');
    const soId = uid();
    await db.transaction('rw', db.quotations, db.salesOrders, async () => {
      await db.salesOrders.add({
        id: soId, orderNumber: soCode, customerId: q.customerId, locationId: q.locationId, quotationId: q.id,
        branchId: q.branchId, warehouseId: 'wh-erode', orderDate: todayISO(),
        deliveryDate: addDays(new Date(), 3).toISOString().slice(0, 10), items: q.items,
        installationRequired: true, subtotalPaise: q.subtotalPaise, taxPaise: q.taxPaise,
        totalPaise: q.totalPaise, paymentTerms: q.paymentTerms, status: 'Confirmed', createdAt: ts, updatedAt: ts,
      });
      await db.quotations.update(q.id, { status: 'Converted', convertedToId: soId, updatedAt: ts });
    });
    await logActivity({ module: 'Quotations', action: 'Converted', recordRef: q.quotationNumber, description: `Converted to Sales Order ${soCode}` });
    toast.success(`Converted to Sales Order ${soCode}`);
  };

  const columns: ColumnDef<Quotation>[] = [
    { accessorKey: 'quotationNumber', header: 'Quotation #', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.quotationNumber}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'type', header: 'Type' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.date} /> },
    { accessorKey: 'validUntil', header: 'Valid Until', cell: ({ row }) => <DateDisplay date={row.original.validUntil} /> },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => <CurrencyDisplay paise={row.original.totalPaise} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => row.original.status !== 'Converted' && (
        <Button variant="secondary" size="sm" onClick={() => convertToOrder(row.original)}>
          <ArrowRightCircle className="h-3.5 w-3.5" /> Convert to Order
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Quotations" description="Prepare proposals and convert approved quotations directly into sales orders."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Quotation</Button>}
      />
      <DataTable data={quotations} columns={columns} searchPlaceholder="Search quotations..." exportTitle="Quotations"
        exportColumns={[
          { header: 'Quotation #', accessor: (r) => r.quotationNumber },
          { header: 'Customer', accessor: (r) => cusMap.get(r.customerId) || '' },
          { header: 'Total', accessor: (r) => formatINR(r.totalPaise) },
          { header: 'Status', accessor: (r) => r.status },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Quotation"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Save Quotation</Button></>}
      >
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2"><Label>Customer *</Label><Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} required><option value="">Select customer...</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
          <div className="sm:col-span-2"><Label>Product / Package *</Label><Select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} required><option value="">Select product...</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatINR(p.sellingPricePaise)})</option>)}</Select></div>
          <div><Label>Quantity</Label><Input type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: Number(e.target.value) })} /></div>
          <div><Label>Installation Charge (₹)</Label><Input type="number" min="0" value={form.installCharge} onChange={(e) => setForm({ ...form, installCharge: Number(e.target.value) })} /></div>
        </form>
      </Modal>
    </div>
  );
}

export function SalesOrdersPage() {
  const orders = useLiveQuery(() => db.salesOrders.reverse().toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const locations = useLiveQuery(() => db.locations.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const createInstallation = async (so: SalesOrder) => {
    if (so.installationRequestId) {
      toast.info('Installation request already linked to this order.');
      return;
    }
    const loc = locations.find((l) => l.customerId === so.customerId);
    const prod = products.find((p) => p.id === so.items[0]?.productId) || products[0];
    const ts = nowISO();
    const code = await nextRef('POEAGE-INS');
    const insId = uid();
    await db.transaction('rw', db.installations, db.salesOrders, async () => {
      await db.installations.add({
        id: insId, installCode: code, customerId: so.customerId, locationId: loc?.id || '',
        salesOrderId: so.id, productId: prod.id, brand: prod.brand, model: prod.model,
        serialNumber: `PENDING-${code}`, branchId: so.branchId,
        scheduledDate: addDays(new Date(), 2).toISOString().slice(0, 10),
        appointmentWindow: '10:00 AM - 01:00 PM', chargePaise: 65000, status: 'Awaiting Assignment',
        createdAt: ts, updatedAt: ts,
      });
      await db.salesOrders.update(so.id, { installationRequestId: insId, status: 'Installation Pending', updatedAt: ts });
    });
    await logActivity({ module: 'Sales Orders', action: 'Linked Installation', recordRef: so.orderNumber, description: `Generated installation request ${code}` });
    toast.success(`Installation ${code} created`);
  };

  const generateInvoice = async (so: SalesOrder) => {
    if (so.invoiced) {
      toast.error('Invoice already generated for this sales order.');
      return;
    }
    const ts = nowISO();
    const invNo = await nextRef('POEAGE-INV');
    await db.transaction('rw', db.invoices, db.salesOrders, async () => {
      await db.invoices.add({
        id: uid(), invoiceNumber: invNo, sourceCategory: 'Purifier Sale', sourceId: so.id,
        customerId: so.customerId, locationId: so.locationId, branchId: so.branchId,
        invoiceDate: todayISO(), dueDate: addDays(new Date(), 15).toISOString().slice(0, 10),
        items: so.items, subtotalPaise: so.subtotalPaise, discountPaise: 0, coveredDiscountPaise: 0,
        taxPaise: so.taxPaise, roundOffPaise: 0, totalPaise: so.totalPaise, paidPaise: 0, creditPaise: 0,
        paymentTerms: so.paymentTerms, status: 'Unpaid', notes: `Generated from ${so.orderNumber}`,
        createdAt: ts, updatedAt: ts,
      });
      await db.salesOrders.update(so.id, { invoiced: true, updatedAt: ts });
    });
    await logActivity({ module: 'Invoices', action: 'Generated', recordRef: invNo, description: `Invoiced sales order ${so.orderNumber}` });
    toast.success(`Invoice ${invNo} generated`);
  };

  const columns: ColumnDef<SalesOrder>[] = [
    { accessorKey: 'orderNumber', header: 'Order #', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.orderNumber}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'orderDate', header: 'Order Date', cell: ({ row }) => <DateDisplay date={row.original.orderDate} /> },
    { accessorKey: 'deliveryDate', header: 'Delivery', cell: ({ row }) => <DateDisplay date={row.original.deliveryDate} /> },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => <CurrencyDisplay paise={row.original.totalPaise} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions', header: 'Actions', enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          {!row.original.installationRequestId && row.original.status !== 'Cancelled' && (
            <Button variant="secondary" size="sm" onClick={() => createInstallation(row.original)}><PackagePlus className="h-3.5 w-3.5" /> Install</Button>
          )}
          {!row.original.invoiced && row.original.status !== 'Cancelled' && (
            <Button variant="outline" size="sm" onClick={() => generateInvoice(row.original)}><Receipt className="h-3.5 w-3.5" /> Invoice</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Sales Orders" description="Manage confirmed purifier orders, generate linked installation requests and issue invoices." />
      <DataTable data={orders} columns={columns} searchPlaceholder="Search sales orders..." exportTitle="Sales Orders"
        exportColumns={[
          { header: 'Order #', accessor: (r) => r.orderNumber },
          { header: 'Customer', accessor: (r) => cusMap.get(r.customerId) || '' },
          { header: 'Total', accessor: (r) => formatINR(r.totalPaise) },
          { header: 'Status', accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}
