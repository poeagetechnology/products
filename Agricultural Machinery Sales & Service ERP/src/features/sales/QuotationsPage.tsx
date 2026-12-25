import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus, CheckCircle2, ArrowRightCircle } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { createId, nextReferenceCode } from '@/database/numbering';
import { logActivity } from '@/database/activity';
import { calculateDocumentTotals, calculateLineTotalPaise } from '@/domain/calculations';
import { useUIStore } from '@/stores/uiStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { formatINR, rupeesToPaise } from '@/utils/currency';
import { daysFromNowISO, formatDate, todayISO } from '@/utils/dates';
import type { Quotation } from '@/types/erp';

export function QuotationsPage() {
  const { activeBranchId, activeUserName, activeRole } = useUIStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    customerId: '',
    productId: '',
    quantity: 1,
    discountRupees: 0,
    transportRupees: 5000,
    exchangeRupees: 0,
    type: 'New Tractor Sale' as Quotation['type'],
  });

  const data = useLiveQuery(async () => {
    const [quotations, customers, products, warehouses] = await Promise.all([
      db.quotations.toArray(),
      db.customers.toArray(),
      db.products.toArray(),
      db.warehouses.toArray(),
    ]);
    return { quotations, customers, products, warehouses };
  }, [], { quotations: [], customers: [], products: [], warehouses: [] });

  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c])), [data.customers]);
  const saleProducts = useMemo(() => data.products.filter((p) => p.type !== 'spare_part'), [data.products]);

  const filtered = useMemo(() => {
    return data.quotations.filter((q) => activeBranchId === 'all' || q.branchId === activeBranchId)
      .sort((a, b) => b.quotationDate.localeCompare(a.quotationDate));
  }, [data.quotations, activeBranchId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const customerId = form.customerId || data.customers[0]?.id;
    const product = data.products.find((p) => p.id === (form.productId || saleProducts[0]?.id));
    if (!customerId || !product) return;
    const cust = custMap.get(customerId);
    const discPaise = rupeesToPaise(Number(form.discountRupees) || 0);
    const transPaise = rupeesToPaise(Number(form.transportRupees) || 0);
    const exPaise = rupeesToPaise(Number(form.exchangeRupees) || 0);
    const line = calculateLineTotalPaise(form.quantity, product.sellingPricePaise, discPaise, product.taxPercent);
    const items = [{
      id: createId(),
      productId: product.id,
      description: `${product.name} (${product.model})`,
      quantity: form.quantity,
      unitPricePaise: product.sellingPricePaise,
      discountPaise: discPaise,
      taxPercent: product.taxPercent,
      totalPaise: line.totalPaise,
    }];
    const totals = calculateDocumentTotals(items, transPaise, 0, exPaise);
    const qCode = await nextReferenceCode('POEAGE-QTN');
    const now = new Date().toISOString();
    await db.quotations.add({
      id: createId(),
      quotationCode: qCode,
      revision: 1,
      type: form.type,
      customerId,
      branchId: cust?.branchId ?? 'br-erode',
      quotationDate: todayISO(),
      validUntil: daysFromNowISO(30),
      items,
      subtotalPaise: totals.subtotalPaise,
      discountPaise: totals.discountPaise,
      taxPaise: totals.taxPaise,
      transportChargePaise: transPaise,
      otherChargePaise: 0,
      exchangeAllowancePaise: exPaise,
      totalPaise: totals.totalPaise,
      paymentTerms: cust?.paymentTerms ?? 'Net 15 Days',
      warrantySummary: `${product.warrantyMonths} months indicative demo warranty`,
      status: 'Issued',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({ user: activeUserName, role: activeRole, module: 'Quotations', action: 'Quotation Created', entityCode: qCode, description: `Issued quotation ${qCode} for ${cust?.name}.`, relatedPath: '/quotations' });
    toast.success(`Quotation ${qCode} created`);
    setOpen(false);
  };

  const handleApprove = async (q: Quotation) => {
    await db.quotations.update(q.id, { status: 'Approved', updatedAt: new Date().toISOString() });
    toast.success(`${q.quotationCode} approved`);
  };

  const handleConvert = async (q: Quotation) => {
    if (q.convertedOrderId) {
      toast.info('This quotation has already been converted.');
      return;
    }
    const orderCode = await nextReferenceCode('POEAGE-SO');
    const wh = data.warehouses.find((w) => w.branchId === q.branchId) ?? data.warehouses[0];
    const now = new Date().toISOString();
    const orderId = createId();
    await db.transaction('rw', db.salesOrders, db.quotations, async () => {
      await db.salesOrders.add({
        id: orderId,
        orderCode,
        customerId: q.customerId,
        farmId: q.farmId,
        quotationId: q.id,
        branchId: q.branchId,
        warehouseId: wh?.id ?? 'wh-erode',
        orderDate: todayISO(),
        expectedDeliveryDate: daysFromNowISO(10),
        assignedExecutiveId: q.assignedExecutiveId,
        items: q.items,
        allocatedUnitIds: [],
        subtotalPaise: q.subtotalPaise,
        discountPaise: q.discountPaise,
        taxPaise: q.taxPaise,
        transportChargePaise: q.transportChargePaise,
        exchangeCreditPaise: 0,
        totalPaise: q.totalPaise,
        paymentTerms: q.paymentTerms,
        status: 'Confirmed',
        createdAt: now,
        updatedAt: now,
      });
      await db.quotations.update(q.id, { status: 'Converted', convertedOrderId: orderId, updatedAt: now });
    });
    toast.success(`Converted ${q.quotationCode} → ${orderCode}`);
  };

  const columns: ColumnDef<Quotation, any>[] = [
    { accessorKey: 'quotationCode', header: 'Quotation #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'type', header: 'Type' },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue()))?.name ?? '—' },
    { accessorKey: 'quotationDate', header: 'Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'validUntil', header: 'Valid Until', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableHiding: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          {['Draft', 'Issued', 'Negotiation'].includes(row.original.status) && (
            <button type="button" title="Approve" onClick={() => handleApprove(row.original)} className="rounded-[6px] p-1.5 text-[#15803D] hover:bg-surface-secondary">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </button>
          )}
          {row.original.status === 'Approved' && (
            <button type="button" title="Convert to Sales Order" onClick={() => handleConvert(row.original)} className="inline-flex items-center gap-1 rounded-[6px] bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20">
              <ArrowRightCircle className="h-3 w-3" /> Convert
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Quotations"
        subtitle="Build machinery quotations with demo tax, transport, and exchange allowances, then convert approved quotes to sales orders."
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground hover:opacity-90">
            <Plus className="h-4 w-4" /> Create Quotation
          </button>
        }
      />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search quotation number, customer…" exportFilename="poeage-agromach-quotations" exportTitle="Quotations" />
      <Modal open={open} onOpenChange={setOpen} title="Create Machinery Quotation" size="md">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Customer</label>
            <select value={form.customerId || data.customers[0]?.id || ''} onChange={(e) => setForm({ ...form, customerId: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {data.customers.map((c) => <option key={c.id} value={c.id}>{c.customerCode} — {c.name}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Machinery / Implement</label>
            <select value={form.productId || saleProducts[0]?.id || ''} onChange={(e) => setForm({ ...form, productId: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {saleProducts.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatINR(p.sellingPricePaise)}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Quantity</label>
            <input type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Discount (₹)</label>
            <input type="number" min={0} value={form.discountRupees} onChange={(e) => setForm({ ...form, discountRupees: Number(e.target.value) })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Transport Charge (₹)</label>
            <input type="number" min={0} value={form.transportRupees} onChange={(e) => setForm({ ...form, transportRupees: Number(e.target.value) })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Exchange Allowance (₹)</label>
            <input type="number" min={0} value={form.exchangeRupees} onChange={(e) => setForm({ ...form, exchangeRupees: Number(e.target.value) })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-[6px] border border-border px-3.5 py-1.5">Cancel</button>
            <button type="submit" className="rounded-[6px] bg-primary px-4 py-1.5 font-semibold text-primary-foreground">Issue Quotation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
