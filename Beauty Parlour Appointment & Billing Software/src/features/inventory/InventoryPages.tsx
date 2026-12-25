import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { formatDate, formatINR, generateId, rupeesToPaise } from '@/utils/format';
import type { GoodsReceipt, Product, ProductBatch, PurchaseOrder, StockConsumptionRecord, StockMovement, StockTransfer, Supplier, SupplierBill, SupplierPayment } from '@/types/models';

export const ProductsPage: React.FC<{ filterType?: 'All' | 'Retail' | 'Professional' | 'LowStock' }> = ({
  filterType = 'All',
}) => {
  const { selectedBranchId, activeUserName } = useAppStore();
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const categories = useLiveQuery(() => db.productCategories.toArray(), []) ?? [];
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('POEAGE-9001');
  const [retail, setRetail] = useState('699');
  const [cost, setCost] = useState('400');

  const data = useMemo(() => {
    return products
      .filter((p) => (selectedBranchId === 'all' ? true : p.branchId === selectedBranchId))
      .filter((p) => {
        if (filterType === 'Retail') return p.productType === 'Retail' || p.productType === 'Dual-Use';
        if (filterType === 'Professional') return p.productType === 'Professional' || p.productType === 'Consumable';
        if (filterType === 'LowStock') return p.status === 'Low Stock' || p.status === 'Out of Stock';
        return true;
      });
  }, [products, selectedBranchId, filterType]);

  const handleAdd = async () => {
    if (!name.trim()) return toast.error('Product name required.');
    const ref = await nextRef('PRD', false);
    const now = new Date().toISOString();
    await db.products.add({
      id: generateId(),
      ref,
      sku,
      branchId: selectedBranchId === 'all' ? 'br-erode' : selectedBranchId,
      name: name.trim(),
      categoryId: 'pcat-1',
      productType: 'Dual-Use',
      brand: 'Poeage Studio Care',
      description: 'Added locally in demonstration.',
      purchaseUnit: 'Bottle',
      baseUnit: 'ml',
      conversionFactor: 250,
      currentStock: 500,
      reorderLevel: 250,
      purchaseCostPaise: rupeesToPaise(Number(cost || 0)),
      retailPricePaise: rupeesToPaise(Number(retail || 0)),
      taxRatePct: 18,
      batchTracking: true,
      expiryTracking: true,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success(`Product ${ref} created.`);
    setName('');
    setOpen(false);
  };

  const titles = {
    All: 'Product Catalogue',
    Retail: 'Retail Beauty Products',
    Professional: 'Professional Service Products',
    LowStock: 'Stock Management & Low-Stock Alerts',
  };

  const columns: ColumnDef<Product>[] = [
    { key: 'sku', header: 'SKU', exportValue: (p) => p.sku, render: (p) => <span className="font-mono text-xs font-semibold text-primary">{p.sku}</span> },
    { key: 'name', header: 'Product', sortValue: (p) => p.name, exportValue: (p) => p.name, render: (p) => <div><p className="font-semibold">{p.name}</p><p className="text-[11px] text-text-muted">{p.brand} • {catMap.get(p.categoryId)?.name ?? ''}</p></div> },
    { key: 'type', header: 'Type', render: (p) => <Badge tone="lavender">{p.productType}</Badge> },
    { key: 'stock', header: 'Stock', sortValue: (p) => p.currentStock, render: (p) => <span className={`font-semibold tabular-nums ${p.currentStock <= p.reorderLevel ? 'text-error' : ''}`}>{p.currentStock} {p.baseUnit}</span> },
    { key: 'cost', header: 'Cost', render: (p) => <span className="tabular-nums">{formatINR(p.purchaseCostPaise)}</span> },
    { key: 'retail', header: 'Retail Price', render: (p) => <span className="font-bold tabular-nums">{p.retailPricePaise > 0 ? formatINR(p.retailPricePaise) : 'Internal'}</span> },
    { key: 'exp', header: 'Earliest Exp.', render: (p) => formatDate(p.earliestExpiry) },
    { key: 'status', header: 'Status', render: (p) => <Badge>{p.status}</Badge> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title={titles[filterType]} description="Fictional inventory with unit conversions, reorder levels, and batch tracking." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Product</Button>} />
      <DataTable data={data} columns={columns} statusOptions={['Active', 'Low Stock', 'Out of Stock']} getStatus={(p) => p.status} exportFilename="poeage-products" />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Beauty Product">
        <div className="space-y-4">
          <div><Label>Product Name *</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>SKU</Label><Input value={sku} onChange={(e) => setSku(e.target.value)} /></div>
            <div><Label>Cost (₹)</Label><Input type="number" value={cost} onChange={(e) => setCost(e.target.value)} /></div>
            <div><Label>Retail (₹)</Label><Input type="number" value={retail} onChange={(e) => setRetail(e.target.value)} /></div>
          </div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleAdd}>Save Product</Button></div>
        </div>
      </Modal>
    </div>
  );
};

export const BatchesPage: React.FC = () => {
  const batches = useLiveQuery(() => db.productBatches.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const prodMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const columns: ColumnDef<ProductBatch>[] = [
    { key: 'ref', header: 'Batch #', render: (b) => <span className="font-mono text-xs font-semibold text-primary">{b.ref}</span> },
    { key: 'prod', header: 'Product', render: (b) => prodMap.get(b.productId)?.name ?? 'Product' },
    { key: 'exp', header: 'Expiry Date', sortValue: (b) => b.expiryDate ?? '9999', render: (b) => formatDate(b.expiryDate) },
    { key: 'qty', header: 'Available Qty', render: (b) => <span className="tabular-nums font-semibold">{b.availableQty}</span> },
    { key: 'cost', header: 'Unit Cost', render: (b) => formatINR(b.unitCostPaise) },
    { key: 'status', header: 'Status', render: (b) => <Badge>{b.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Batch & Expiry Tracking" description="Expired or quarantined batches are blocked from normal POS sale and service usage." />
      <DataTable data={batches} columns={columns} statusOptions={['Available', 'Near Expiry', 'Expired', 'Quarantined', 'Depleted']} getStatus={(b) => b.status} exportFilename="poeage-batches" />
    </div>
  );
};

export const StockConsumptionPage: React.FC = () => {
  const records = useLiveQuery(() => db.stockConsumption.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const prodMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const columns: ColumnDef<StockConsumptionRecord>[] = [
    { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
    { key: 'prod', header: 'Product', render: (r) => prodMap.get(r.productId)?.name ?? 'Product' },
    { key: 'qty', header: 'Consumed', render: (r) => `${r.quantity} ${r.unit}` },
    { key: 'cost', header: 'Cost Snapshot', render: (r) => formatINR(r.costPaise) },
    { key: 'status', header: 'Status', render: (r) => <Badge>{r.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Service Product Consumption" description="Track professional consumables used during completed beauty services." />
      <DataTable data={records} columns={columns} />
    </div>
  );
};

export const StockTransfersPage: React.FC = () => {
  const transfers = useLiveQuery(() => db.stockTransfers.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const brMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);
  const columns: ColumnDef<StockTransfer>[] = [
    { key: 'ref', header: 'Transfer #', render: (t) => <span className="font-mono text-xs font-semibold text-primary">{t.ref}</span> },
    { key: 'route', header: 'Route', render: (t) => `${brMap.get(t.sourceBranchId)?.city ?? ''} → ${brMap.get(t.destinationBranchId)?.city ?? ''}` },
    { key: 'date', header: 'Dispatch Date', render: (t) => formatDate(t.dispatchDate) },
    { key: 'items', header: 'Items', render: (t) => t.items.map((i) => `${i.requestedQty} ${i.unit} ${i.productName}`).join(', ') },
    { key: 'status', header: 'Status', render: (t) => <Badge>{t.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Multi-Branch Stock Transfers" description="In-transit tracking between Erode, Coimbatore, Salem, Tiruppur, and Chennai studios." />
      <DataTable data={transfers} columns={columns} />
    </div>
  );
};

export const SuppliersPage: React.FC = () => {
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const columns: ColumnDef<Supplier>[] = [
    { key: 'ref', header: 'ID', render: (s) => <span className="font-mono text-xs font-semibold text-primary">{s.ref}</span> },
    { key: 'name', header: 'Supplier', render: (s) => <div><p className="font-semibold">{s.name}</p><p className="text-[11px] text-text-muted">{s.companyName}</p></div> },
    { key: 'cat', header: 'Category', render: (s) => s.category },
    { key: 'city', header: 'City', render: (s) => s.city },
    { key: 'terms', header: 'Terms', render: (s) => s.paymentTerms },
    { key: 'status', header: 'Status', render: (s) => <Badge>{s.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Suppliers" description="Cosmetic vendors, hair care distributors, and consumable partners (fictional)." />
      <DataTable data={suppliers} columns={columns} exportFilename="poeage-suppliers" />
    </div>
  );
};

export const PurchaseOrdersPage: React.FC = () => {
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const supMap = useMemo(() => new Map(suppliers.map((s) => [s.id, s])), [suppliers]);
  const columns: ColumnDef<PurchaseOrder>[] = [
    { key: 'ref', header: 'PO #', render: (p) => <span className="font-mono text-xs font-semibold text-primary">{p.ref}</span> },
    { key: 'sup', header: 'Supplier', render: (p) => supMap.get(p.supplierId)?.name ?? 'Supplier' },
    { key: 'date', header: 'Order Date', render: (p) => formatDate(p.orderDate) },
    { key: 'exp', header: 'Expected', render: (p) => formatDate(p.expectedDeliveryDate) },
    { key: 'total', header: 'Total', render: (p) => <span className="font-bold tabular-nums">{formatINR(p.totalPaise)}</span> },
    { key: 'status', header: 'Status', render: (p) => <Badge>{p.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Purchase Orders" description="Procurement commitments (not recognized as expenses until sold/consumed)." />
      <DataTable data={pos} columns={columns} statusOptions={['Pending Approval', 'Approved', 'Ordered Manually', 'Partially Received', 'Received']} getStatus={(p) => p.status} exportFilename="poeage-purchase-orders" />
    </div>
  );
};

export const GoodsReceiptsPage: React.FC = () => {
  const grns = useLiveQuery(() => db.goodsReceipts.toArray(), []) ?? [];
  const columns: ColumnDef<GoodsReceipt>[] = [
    { key: 'ref', header: 'GRN #', render: (g) => <span className="font-mono text-xs font-semibold text-primary">{g.ref}</span> },
    { key: 'date', header: 'Receipt Date', render: (g) => formatDate(g.receiptDate) },
    { key: 'items', header: 'Accepted Items', render: (g) => g.items.map((i) => `${i.acceptedQty}× ${i.productName}`).join(', ') },
    { key: 'status', header: 'Status', render: (g) => <Badge>{g.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Goods Receipts (GRN)" description="Batch-level stock receiving linked to purchase orders." />
      <DataTable data={grns} columns={columns} />
    </div>
  );
};

export const SupplierBillsPage: React.FC = () => {
  const bills = useLiveQuery(() => db.supplierBills.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const supMap = useMemo(() => new Map(suppliers.map((s) => [s.id, s])), [suppliers]);
  const columns: ColumnDef<SupplierBill>[] = [
    { key: 'ref', header: 'Bill #', render: (b) => <span className="font-mono text-xs font-semibold text-primary">{b.ref}</span> },
    { key: 'sup', header: 'Supplier', render: (b) => supMap.get(b.supplierId)?.name ?? 'Supplier' },
    { key: 'due', header: 'Due Date', render: (b) => formatDate(b.dueDate) },
    { key: 'total', header: 'Total', render: (b) => formatINR(b.totalPaise) },
    { key: 'bal', header: 'Payable', render: (b) => <span className="font-bold tabular-nums text-warning">{formatINR(Math.max(0, b.totalPaise - b.paidPaise))}</span> },
    { key: 'status', header: 'Status', render: (b) => <Badge>{b.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Supplier Bills (Accounts Payable)" description="Track vendor payables and overdue bills." />
      <DataTable data={bills} columns={columns} statusOptions={['Approved', 'Partially Paid', 'Paid', 'Overdue']} getStatus={(b) => b.status} />
    </div>
  );
};

export const SupplierPaymentsPage: React.FC = () => {
  const payments = useLiveQuery(() => db.supplierPayments.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const supMap = useMemo(() => new Map(suppliers.map((s) => [s.id, s])), [suppliers]);
  const columns: ColumnDef<SupplierPayment>[] = [
    { key: 'ref', header: 'Ref', render: (p) => <span className="font-mono text-xs font-semibold text-primary">{p.ref}</span> },
    { key: 'sup', header: 'Supplier', render: (p) => supMap.get(p.supplierId)?.name ?? 'Supplier' },
    { key: 'date', header: 'Date', render: (p) => formatDate(p.date) },
    { key: 'method', header: 'Method', render: (p) => p.method },
    { key: 'amt', header: 'Amount', render: (p) => <span className="font-bold tabular-nums">{formatINR(p.amountPaise)}</span> },
    { key: 'status', header: 'Status', render: (p) => <Badge>{p.status}</Badge> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Supplier Payments" description="Recorded vendor settlements (local demonstration only)." />
      <DataTable data={payments} columns={columns} />
    </div>
  );
};

export const StockAdjustmentsPage: React.FC = () => {
  const movements = useLiveQuery(() => db.stockMovements.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const prodMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const columns: ColumnDef<StockMovement>[] = [
    { key: 'date', header: 'Date', render: (m) => formatDate(m.date) },
    { key: 'prod', header: 'Product', render: (m) => prodMap.get(m.productId)?.name ?? 'Product' },
    { key: 'type', header: 'Movement Type', render: (m) => <Badge tone={m.quantity >= 0 ? 'success' : 'warning'}>{m.movementType}</Badge> },
    { key: 'qty', header: 'Qty Delta', render: (m) => <span className={`font-bold tabular-nums ${m.quantity >= 0 ? 'text-success' : 'text-error'}`}>{m.quantity >= 0 ? '+' : ''}{m.quantity} {m.unit}</span> },
    { key: 'src', header: 'Source Ref', render: (m) => <span className="font-mono text-xs">{m.sourceRef}</span> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Stock Adjustments & Movement Ledger" description="Complete immutable audit trail of inventory inflows, sales, consumption, and adjustments." />
      <DataTable data={movements} columns={columns} exportFilename="poeage-stock-ledger" />
    </div>
  );
};
