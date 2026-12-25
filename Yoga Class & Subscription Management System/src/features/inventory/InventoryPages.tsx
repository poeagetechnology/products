import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { formatDate, formatINR } from '@/utils/format'
import { PageHeader, StatusBadge } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { Product, Supplier, PurchaseOrder, GoodsReceipt, StockTransfer } from '@/types/models'

export function ProductsPage({ mode = 'all' }: { mode?: 'all' | 'accessories' | 'consumables' }) {
  const raw = useLiveQuery(() => db.products.toArray(), []) ?? []
  const data =
    mode === 'consumables'
      ? raw.filter((p) => p.isConsumable)
      : mode === 'accessories'
        ? raw.filter((p) => !p.isConsumable)
        : raw

  const title = mode === 'consumables' ? 'Studio Consumables' : mode === 'accessories' ? 'Yoga Accessories' : 'Retail Products Inventory'
  const columns: Column<Product>[] = [
    { key: 'sku', header: 'SKU', accessor: (r) => r.sku, mono: true },
    { key: 'name', header: 'Product', accessor: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'cat', header: 'Category', accessor: (r) => r.category },
    { key: 'stock', header: 'Stock Qty', accessor: (r) => r.stockQty },
    { key: 'min', header: 'Min Stock', accessor: (r) => r.minStock },
    { key: 'cost', header: 'Cost', accessor: (r) => r.purchaseCostPaise, render: (r) => formatINR(r.purchaseCostPaise) },
    { key: 'price', header: 'Retail Price', accessor: (r) => r.retailPricePaise, render: (r) => formatINR(r.retailPricePaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title={title} description="Manage yoga retail items and consumables with non-negative stock rules." />
      <DataTable title={title} data={data} columns={columns} exportFilename={`poeage-yoga-${mode}-products`} />
    </div>
  )
}

export function SuppliersPage() {
  const data = useLiveQuery(() => db.suppliers.toArray(), []) ?? []
  const columns: Column<Supplier>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Supplier Name', accessor: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'contact', header: 'Contact Person', accessor: (r) => r.contactPerson },
    { key: 'phone', header: 'Phone', accessor: (r) => r.phone, mono: true },
    { key: 'city', header: 'City', accessor: (r) => r.city },
    { key: 'terms', header: 'Terms', accessor: (r) => r.paymentTerms },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Suppliers Directory" description="Fictional vendors for yoga mats, props, apparel, and cleaning supplies." />
      <DataTable title="Suppliers" data={data} columns={columns} exportFilename="poeage-yoga-suppliers" />
    </div>
  )
}

export function PurchaseOrdersPage() {
  const data = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? []
  const columns: Column<PurchaseOrder>[] = [
    { key: 'ref', header: 'PO #', accessor: (r) => r.ref, mono: true },
    { key: 'sup', header: 'Supplier', accessor: (r) => r.supplierName },
    { key: 'date', header: 'Order Date', accessor: (r) => r.orderDate, render: (r) => formatDate(r.orderDate) },
    { key: 'exp', header: 'Expected', accessor: (r) => r.expectedDelivery, render: (r) => formatDate(r.expectedDelivery) },
    { key: 'total', header: 'Total', accessor: (r) => r.totalPaise, render: (r) => formatINR(r.totalPaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Purchase Orders" description="Manual procurement workflow connected to goods receipts and supplier bills." />
      <DataTable title="Purchase Orders" data={data} columns={columns} exportFilename="poeage-yoga-pos" />
    </div>
  )
}

export function GoodsReceiptsPage() {
  const data = useLiveQuery(() => db.goodsReceipts.toArray(), []) ?? []
  const columns: Column<GoodsReceipt>[] = [
    { key: 'ref', header: 'GRN #', accessor: (r) => r.ref, mono: true },
    { key: 'po', header: 'PO Ref', accessor: (r) => r.purchaseOrderRef, mono: true },
    { key: 'sup', header: 'Supplier', accessor: (r) => r.supplierName },
    { key: 'date', header: 'Receipt Date', accessor: (r) => r.receiptDate, render: (r) => formatDate(r.receiptDate) },
    { key: 'qty', header: 'Accepted Qty', accessor: (r) => r.acceptedQty },
    { key: 'val', header: 'Value', accessor: (r) => r.totalValuePaise, render: (r) => formatINR(r.totalValuePaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Goods Receipts (GRN)" description="Record accepted deliveries updating studio inventory registers." />
      <DataTable title="Goods Receipts" data={data} columns={columns} exportFilename="poeage-yoga-grn" />
    </div>
  )
}

export function StockTransfersPage() {
  const data = useLiveQuery(() => db.stockTransfers.toArray(), []) ?? []
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? []
  const bName = (id: string) => branches.find((b) => b.id === id)?.city ?? id
  const columns: Column<StockTransfer>[] = [
    { key: 'ref', header: 'Transfer #', accessor: (r) => r.ref, mono: true },
    { key: 'prd', header: 'Product', accessor: (r) => r.productName },
    { key: 'src', header: 'Source', accessor: (r) => bName(r.sourceBranchId) },
    { key: 'dst', header: 'Destination', accessor: (r) => bName(r.destinationBranchId) },
    { key: 'qty', header: 'Qty', accessor: (r) => r.quantity },
    { key: 'date', header: 'Date', accessor: (r) => r.transferDate, render: (r) => formatDate(r.transferDate) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Inter-Branch Stock Transfers" description="Track stock conservation between source, dispatched, and destination studios." />
      <DataTable title="Stock Transfers" data={data} columns={columns} exportFilename="poeage-yoga-transfers" />
    </div>
  )
}
