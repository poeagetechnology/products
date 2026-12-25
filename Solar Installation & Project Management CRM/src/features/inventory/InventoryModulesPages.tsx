import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import JsBarcode from 'jsbarcode';
import { Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { calculateAvailableStock } from '@/domain/inventory/calculations';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/common/Modal';
import { formatDate, formatINR } from '@/utils/format';

export function ProductsPage() {
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const cols: ColumnDef<(typeof products)[number], unknown>[] = [
    { accessorKey: 'sku', header: 'SKU', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.sku}</span> },
    { accessorKey: 'name', header: 'Product Name', cell: ({ row }) => <div><div className="font-medium">{row.original.name}</div><div className="text-[11px] text-muted-foreground">{row.original.brand} • {row.original.model}</div></div> },
    { accessorKey: 'category', header: 'Category' },
    { id: 'rating', header: 'Rating', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.ratedWatts ? `${row.original.ratedWatts} W` : row.original.ratedAcKw ? `${row.original.ratedAcKw} kW AC` : row.original.nominalKwh ? `${row.original.nominalKwh} kWh` : '—'}</span> },
    { accessorKey: 'purchasePricePaise', header: 'Purchase (Demo)', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.purchasePricePaise)}</span> },
    { accessorKey: 'sellingPricePaise', header: 'Selling (Demo)', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.sellingPricePaise)}</span> },
    { accessorKey: 'serialTracked', header: 'Serial Tracked', cell: ({ row }) => row.original.serialTracked ? 'Yes' : 'No' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Product Catalogue" description="Solar modules, inverters, batteries, mounting structures, cables, accessories, and services (fictional sample prices)." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Product Catalogue' }]} />
      <DataTable data={products} columns={cols} searchPlaceholder="Search SKU, name, brand, category..." exportFilename="poeage-products" exportHeaders={['SKU', 'Name', 'Category', 'Brand', 'Model', 'Purchase (INR)', 'Selling (INR)', 'Status']} exportRowMapper={(p) => [p.sku, p.name, p.category, p.brand, p.model, p.purchasePricePaise / 100, p.sellingPricePaise / 100, p.status]} />
    </div>
  );
}

export function InventoryPage() {
  const balances = useLiveQuery(() => db.inventoryBalances.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];
  const pMap = new Map(products.map((p) => [p.id, p]));
  const wMap = new Map(warehouses.map((w) => [w.id, w.name]));

  const rows = balances.map((b) => {
    const p = pMap.get(b.productId);
    const available = calculateAvailableStock(b.onHandQty, b.reservedQty);
    const isLow = p && p.minStock > 0 && available < p.minStock;
    return {
      ...b,
      sku: p?.sku || '—',
      productName: p?.name || '—',
      warehouseName: wMap.get(b.warehouseId) || b.warehouseId,
      available,
      stockValuePaise: b.onHandQty * b.avgUnitCostPaise,
      stockStatus: isLow ? 'Low Stock' : 'Active',
    };
  });

  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'sku', header: 'SKU', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.sku}</span> },
    { accessorKey: 'productName', header: 'Product', cell: ({ row }) => <span className="font-medium">{row.original.productName}</span> },
    { accessorKey: 'warehouseName', header: 'Warehouse' },
    { accessorKey: 'onHandQty', header: 'On-Hand', cell: ({ row }) => <span className="tabular-nums">{row.original.onHandQty}</span> },
    { accessorKey: 'reservedQty', header: 'Reserved', cell: ({ row }) => <span className="tabular-nums">{row.original.reservedQty}</span> },
    { accessorKey: 'available', header: 'Available', cell: ({ row }) => <span className={`tabular-nums font-semibold ${row.original.stockStatus === 'Low Stock' ? 'text-[#DC2626]' : 'text-[#15803D]'}`}>{row.original.available}</span> },
    { accessorKey: 'stockValuePaise', header: 'Value (WAC)', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.stockValuePaise)}</span> },
    { accessorKey: 'stockStatus', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.stockStatus === 'Low Stock' ? 'Critical' : 'Active'} /> },
  ];

  return (
    <div>
      <PageHeader title="Inventory" description="Multi-warehouse stock balances with weighted-average costing and reservation tracking." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Inventory' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search SKU, product, warehouse..." exportFilename="poeage-inventory" exportHeaders={['SKU', 'Product', 'Warehouse', 'On-Hand', 'Reserved', 'Available', 'Value (INR)']} exportRowMapper={(r) => [r.sku, r.productName, r.warehouseName, r.onHandQty, r.reservedQty, r.available, r.stockValuePaise / 100]} />
    </div>
  );
}

function BarcodeLabel({ value }: { value: string }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  useEffect(() => {
    if (svgRef.current) {
      JsBarcode(svgRef.current, value, { format: 'CODE128', height: 48, displayValue: true, fontSize: 13, margin: 6 });
    }
  }, [value]);
  return <svg ref={svgRef} className="mx-auto" />;
}

export function SerialNumbersPage() {
  const serials = useLiveQuery(() => db.serializedEquipment.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];
  const pMap = new Map(products.map((p) => [p.id, p.name]));
  const wMap = new Map(warehouses.map((w) => [w.id, w.name]));
  const [labelSerial, setLabelSerial] = useState<string | null>(null);

  const rows = serials.map((s) => ({ ...s, productName: pMap.get(s.productId) || '—', warehouseName: wMap.get(s.warehouseId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'serialNumber', header: 'Serial Number', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.serialNumber}</span> },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'model', header: 'Model' },
    { accessorKey: 'warehouseName', header: 'Warehouse' },
    { accessorKey: 'warrantyExpiry', header: 'Warranty Expiry', cell: ({ row }) => formatDate(row.original.warrantyExpiry) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'barcode',
      header: 'Label',
      enableSorting: false,
      cell: ({ row }) => (
        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={(e) => { e.stopPropagation(); setLabelSerial(row.original.serialNumber); }}>
          <Printer className="h-3 w-3" /> Barcode
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Serial Number Registry" description="Complete lifecycle traceability for serialized solar modules, inverters, and batteries." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Serial Number Registry' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search serial number, model..." />
      <Modal open={Boolean(labelSerial)} onClose={() => setLabelSerial(null)} title="Demonstration Equipment Label" size="sm">
        {labelSerial && (
          <div className="text-center space-y-4">
            <div className="p-4 border rounded-md bg-white">
              <div className="text-[11px] font-semibold text-[#102E27] mb-1">Poeage SolarFlow • Asset Label (Demo)</div>
              <BarcodeLabel value={labelSerial} />
            </div>
            <Button onClick={() => { window.print(); toast.success('Print dialog opened.'); }}>
              <Printer className="h-4 w-4" /> Print Label
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function MaterialRequestsPage() {
  const reqs = useLiveQuery(() => db.materialRequests.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const pMap = new Map(projects.map((p) => [p.id, p.name]));
  const rows = reqs.map((r) => ({ ...r, projectName: pMap.get(r.projectId) || '—', itemCount: r.items.length }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Request #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'projectName', header: 'Project' },
    { accessorKey: 'requestedBy', header: 'Requested By' },
    { accessorKey: 'requiredDate', header: 'Required Date', cell: ({ row }) => formatDate(row.original.requiredDate) },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Material Requests" description="Project material requisition requests linked to warehouse stock checks." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Material Requests' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search request #, project..." />
    </div>
  );
}

export function MaterialIssuesPage() {
  const movements = useLiveQuery(() => db.stockMovements.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const pMap = new Map(products.map((p) => [p.id, p.name]));
  const rows = movements.map((m) => ({ ...m, productName: pMap.get(m.productId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'type', header: 'Movement Type', cell: ({ row }) => <span className="font-medium">{row.original.type}</span> },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'qtyDelta', header: 'Qty Delta', cell: ({ row }) => <span className="tabular-nums font-mono-tech">{row.original.qtyDelta > 0 ? `+${row.original.qtyDelta}` : row.original.qtyDelta}</span> },
    { accessorKey: 'unitCostPaise', header: 'Unit Cost', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.unitCostPaise)}</span> },
    { accessorKey: 'referenceNumber', header: 'Reference', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.referenceNumber || '—'}</span> },
    { accessorKey: 'notes', header: 'Notes' },
  ];
  return (
    <div>
      <PageHeader title="Material Issues & Stock Ledger" description="Immutable transactional stock movement ledger capturing opening stock, receipts, issues, and returns." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Material Issues & Returns' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search movements..." />
    </div>
  );
}

export function StockTransfersPage() {
  const transfers = useLiveQuery(() => db.stockTransfers.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];
  const pMap = new Map(products.map((p) => [p.id, p.name]));
  const wMap = new Map(warehouses.map((w) => [w.id, w.name]));
  const rows = transfers.map((t) => ({ ...t, productName: pMap.get(t.productId) || '—', fromWh: wMap.get(t.sourceWarehouseId) || '—', toWh: wMap.get(t.destinationWarehouseId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Transfer #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'fromWh', header: 'Source' },
    { accessorKey: 'toWh', header: 'Destination' },
    { accessorKey: 'qty', header: 'Qty', cell: ({ row }) => <span className="tabular-nums font-medium">{row.original.qty}</span> },
    { accessorKey: 'requestedDate', header: 'Date', cell: ({ row }) => formatDate(row.original.requestedDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Stock Transfers" description="Inter-warehouse transfers with in-transit tracking." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Stock Transfers' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search transfers..." />
    </div>
  );
}

export function StockAdjustmentsPage() {
  const adjs = useLiveQuery(() => db.stockAdjustments.toArray(), []) ?? [];
  const cols: ColumnDef<(typeof adjs)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Adjustment #' },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'qtyDelta', header: 'Qty Delta' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Stock Adjustments" description="Approved physical discrepancies, damage adjustments, and write-offs." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Stock Adjustments' }]} />
      <DataTable data={adjs} columns={cols} emptyMessage="No stock adjustments posted yet. All warehouse counts match ledger." />
    </div>
  );
}

export function SuppliersPage() {
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const cols: ColumnDef<(typeof suppliers)[number], unknown>[] = [
    { accessorKey: 'name', header: 'Supplier Name', cell: ({ row }) => <div><div className="font-medium">{row.original.name}</div><div className="text-[11px] text-muted-foreground">{row.original.contactPerson}</div></div> },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'phoneMasked', header: 'Phone', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.phoneMasked}</span> },
    { accessorKey: 'paymentTermsDays', header: 'Terms', cell: ({ row }) => `${row.original.paymentTermsDays} days` },
    { accessorKey: 'leadTimeDays', header: 'Lead Time', cell: ({ row }) => `${row.original.leadTimeDays} days` },
    { accessorKey: 'isPreferred', header: 'Preferred', cell: ({ row }) => row.original.isPreferred ? <StatusBadge status="Active" /> : '—' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Suppliers" description="Directory of solar module, inverter, battery, mounting, and accessory suppliers." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Suppliers' }]} />
      <DataTable data={suppliers} columns={cols} searchPlaceholder="Search supplier name, city..." />
    </div>
  );
}

export function PurchaseOrdersPage() {
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const sMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const rows = pos.map((p) => ({ ...p, supplierName: sMap.get(p.supplierId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'PO #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'orderDate', header: 'Order Date', cell: ({ row }) => formatDate(row.original.orderDate) },
    { accessorKey: 'expectedDeliveryDate', header: 'Expected', cell: ({ row }) => formatDate(row.original.expectedDeliveryDate) },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.totalPaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Purchase Orders" description="Manage supplier purchase orders. Stock increases only when Goods Receipts are posted." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Purchase Orders' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search PO #, supplier..." />
    </div>
  );
}

export function GoodsReceiptsPage() {
  const grns = useLiveQuery(() => db.goodsReceipts.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const sMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const rows = grns.map((g) => ({ ...g, supplierName: sMap.get(g.supplierId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'GRN #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'supplierInvoiceRef', header: 'Supplier Inv', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.supplierInvoiceRef}</span> },
    { accessorKey: 'receiptDate', header: 'Date', cell: ({ row }) => formatDate(row.original.receiptDate) },
    { accessorKey: 'totalValuePaise', header: 'Value', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.totalValuePaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Goods Receipts" description="Goods inward records updating warehouse inventory, weighted-average cost, and payables." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Goods Receipts' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search GRN #, supplier..." />
    </div>
  );
}

export function PurchaseReturnsPage() {
  const rets = useLiveQuery(() => db.purchaseReturns.toArray(), []) ?? [];
  const cols: ColumnDef<(typeof rets)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Return #' },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'qty', header: 'Qty' },
    { accessorKey: 'creditAmountPaise', header: 'Credit', cell: ({ row }) => formatINR(row.original.creditAmountPaise) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Purchase Returns" description="Returns to suppliers linked to goods receipts." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Purchase Returns' }]} />
      <DataTable data={rets} columns={cols} emptyMessage="No purchase returns recorded." />
    </div>
  );
}

export function SupplierPaymentsPage() {
  const pays = useLiveQuery(() => db.supplierPayments.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const sMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const rows = pays.map((p) => ({ ...p, supplierName: sMap.get(p.supplierId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Payment #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'supplierName', header: 'Supplier' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => formatDate(row.original.paymentDate) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.amountPaise)}</span> },
    { accessorKey: 'referencePlaceholder', header: 'Ref (Demo)', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.referencePlaceholder || '—'}</span> },
  ];
  return (
    <div>
      <PageHeader title="Supplier Payments" description="Simulated local records of outgoing supplier payments." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Supplier Payments' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search payment #, supplier..." />
    </div>
  );
}
