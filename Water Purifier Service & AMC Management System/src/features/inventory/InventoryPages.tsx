import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Warehouse as WhIcon, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import type { InventoryBalance, MaterialIssueReturn, Product, StockAdjustment, StockTransfer, TechnicianStock } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/forms/ModalDrawer';
import { Button, Card, Input, Label, Select, PageHeader, StatusBadge, CurrencyDisplay, DateDisplay } from '@/components/ui/primitives';
import { nowISO, todayISO, uid } from '@/utils/format';

export function ProductsPage() {
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const [catFilter, setCatFilter] = useState('all');
  const categories = Array.from(new Set(products.map((p) => p.category)));
  const filtered = catFilter === 'all' ? products : products.filter((p) => p.category === catFilter);

  const columns: ColumnDef<Product>[] = [
    { accessorKey: 'sku', header: 'SKU', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.sku}</span> },
    { accessorKey: 'name', header: 'Product Name', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'brand', header: 'Brand' },
    { accessorKey: 'purchasePricePaise', header: 'Cost (Demo)', cell: ({ row }) => <CurrencyDisplay paise={row.original.purchasePricePaise} /> },
    { accessorKey: 'sellingPricePaise', header: 'Price (Demo)', cell: ({ row }) => <CurrencyDisplay paise={row.original.sellingPricePaise} /> },
    { accessorKey: 'minStock', header: 'Min Stock' },
    { accessorKey: 'serialTracked', header: 'Serialized', cell: ({ row }) => (row.original.serialTracked ? 'Yes' : 'No') },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Product Catalogue" description="Multi-brand water purifier units, filters, membranes, spare parts and service packages (illustrative demo prices)." />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search SKU, model, category..." exportTitle="Product Catalogue"
        filters={
          <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="w-52">
            <option value="all">All Categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        }
      />
    </div>
  );
}

export function InventoryPage() {
  const balances = useLiveQuery(() => db.inventoryBalances.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];
  const prodMap = new Map(products.map((p) => [p.id, p]));
  const whMap = new Map(warehouses.map((w) => [w.id, w.name]));

  const columns: ColumnDef<InventoryBalance>[] = [
    { id: 'sku', header: 'SKU', cell: ({ row }) => <span className="font-mono text-xs text-primary">{prodMap.get(row.original.productId)?.sku}</span> },
    { id: 'name', header: 'Spare Part / Product', cell: ({ row }) => <span className="font-medium">{prodMap.get(row.original.productId)?.name}</span> },
    { id: 'wh', header: 'Warehouse', cell: ({ row }) => whMap.get(row.original.warehouseId) || '—' },
    { accessorKey: 'onHandQty', header: 'On Hand', cell: ({ row }) => <span className="tabular-nums font-medium">{row.original.onHandQty}</span> },
    { accessorKey: 'reservedQty', header: 'Reserved', cell: ({ row }) => <span className="tabular-nums">{row.original.reservedQty}</span> },
    { id: 'avail', header: 'Available', cell: ({ row }) => <span className="tabular-nums font-semibold">{row.original.onHandQty - row.original.reservedQty}</span> },
    { id: 'val', header: 'Stock Value', cell: ({ row }) => <CurrencyDisplay paise={row.original.onHandQty * row.original.avgCostPaise} /> },
    {
      id: 'status', header: 'Status',
      cell: ({ row }) => {
        const avail = row.original.onHandQty - row.original.reservedQty;
        const min = prodMap.get(row.original.productId)?.minStock ?? 5;
        return <StatusBadge status={avail <= 0 ? 'Out of Stock' : avail <= min ? 'Low Stock' : 'Active'} />;
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Spare Parts Inventory" description="Weighted-average inventory balances across warehouses with reorder alerts." />
      <DataTable data={balances} columns={columns} searchPlaceholder="Search inventory..." exportTitle="Spare Parts Inventory" />
    </div>
  );
}

export function WarehousesPage() {
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];
  const balances = useLiveQuery(() => db.inventoryBalances.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Warehouse Stock" description="Stock location summaries across regional distribution and service centres." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {warehouses.map((wh) => {
          const rows = balances.filter((b) => b.warehouseId === wh.id);
          const onHand = rows.reduce((s, r) => s + r.onHandQty, 0);
          const reserved = rows.reduce((s, r) => s + r.reservedQty, 0);
          const value = rows.reduce((s, r) => s + r.onHandQty * r.avgCostPaise, 0);
          return (
            <Card key={wh.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-[8px] bg-secondary flex items-center justify-center text-primary"><WhIcon className="h-5 w-5" /></div>
                  <div>
                    <div className="font-semibold text-sm">{wh.name}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">{wh.code} • {wh.city}</div>
                  </div>
                </div>
                <StatusBadge status={wh.active ? 'Active' : 'Inactive'} />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border text-xs">
                <div><span className="text-muted-foreground block">SKUs Stocked</span><span className="text-base font-semibold tabular-nums">{rows.length}</span></div>
                <div><span className="text-muted-foreground block">On Hand Units</span><span className="text-base font-semibold tabular-nums">{onHand}</span></div>
                <div><span className="text-muted-foreground block">Reserved Units</span><span className="text-base font-semibold tabular-nums">{reserved}</span></div>
                <div><span className="text-muted-foreground block">Inventory Value</span><span className="text-base font-semibold"><CurrencyDisplay paise={value} /></span></div>
              </div>
              <div className="text-xs text-muted-foreground">Manager: {wh.managerName}</div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function TechnicianStockPage() {
  const stock = useLiveQuery(() => db.technicianStock.toArray(), []) ?? [];
  const techs = useLiveQuery(() => db.staff.filter((s) => s.isTechnician).toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const techMap = new Map(techs.map((t) => [t.id, t.name]));
  const prodMap = new Map(products.map((p) => [p.id, p.name]));

  const columns: ColumnDef<TechnicianStock>[] = [
    { id: 'tech', header: 'Technician', cell: ({ row }) => <span className="font-medium">{techMap.get(row.original.technicianId) || '—'}</span> },
    { id: 'prod', header: 'Spare Part', cell: ({ row }) => prodMap.get(row.original.productId) || '—' },
    { accessorKey: 'assignedQty', header: 'Assigned' },
    { accessorKey: 'reservedQty', header: 'Reserved' },
    { accessorKey: 'consumedQty', header: 'Consumed' },
    { accessorKey: 'returnedQty', header: 'Returned' },
    { id: 'avail', header: 'Available Held', cell: ({ row }) => <span className="font-semibold tabular-nums">{Math.max(0, row.original.assignedQty - row.original.reservedQty - row.original.consumedQty - row.original.returnedQty - row.original.damagedQty)}</span> },
    { accessorKey: 'lastReplenishmentDate', header: 'Last Replenished', cell: ({ row }) => <DateDisplay date={row.original.lastReplenishmentDate} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Technician Stock" description="Mobile spare parts held by field technicians. Warehouse transfers are not recorded as consumption until used on a work order." />
      <DataTable data={stock} columns={columns} searchPlaceholder="Search technician stock..." exportTitle="Technician Stock" />
    </div>
  );
}

export function MaterialIssuesPage() {
  const items = useLiveQuery(() => db.materialIssues.reverse().toArray(), []) ?? [];
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];
  const techs = useLiveQuery(() => db.staff.filter((s) => s.isTechnician).toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.filter((p) => !p.isService).toArray(), []) ?? [];
  const whMap = new Map(warehouses.map((w) => [w.id, w.name]));
  const techMap = new Map(techs.map((t) => [t.id, t.name]));
  const prodMap = new Map(products.map((p) => [p.id, p.name]));

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ kind: 'Issue' as 'Issue' | 'Return', warehouseId: 'wh-erode', technicianId: '', productId: '', qty: 2 });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.technicianId || !form.productId || form.qty <= 0) {
      toast.error('Select technician, product and valid quantity.');
      return;
    }
    const ts = nowISO();
    const code = await nextRef(form.kind === 'Issue' ? 'POEAGE-MI' : 'POEAGE-MR');
    await db.materialIssues.add({
      id: uid(), referenceCode: code, kind: form.kind, warehouseId: form.warehouseId,
      technicianId: form.technicianId, productId: form.productId, quantity: form.qty,
      condition: 'Usable', date: todayISO(), issuedBy: 'Demo Administrator', status: 'Posted',
      createdAt: ts, updatedAt: ts,
    });
    await logActivity({ module: 'Material Issues', action: form.kind, recordRef: code, description: `${form.kind} ${form.qty} unit(s)` });
    toast.success(`${form.kind} ${code} posted`);
    setOpen(false);
  };

  const columns: ColumnDef<MaterialIssueReturn>[] = [
    { accessorKey: 'referenceCode', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.referenceCode}</span> },
    { accessorKey: 'kind', header: 'Type', cell: ({ row }) => <StatusBadge status={row.original.kind} /> },
    { id: 'wh', header: 'Warehouse', cell: ({ row }) => whMap.get(row.original.warehouseId) || '—' },
    { id: 'tech', header: 'Technician', cell: ({ row }) => techMap.get(row.original.technicianId) || '—' },
    { id: 'prod', header: 'Product', cell: ({ row }) => prodMap.get(row.original.productId) || '—' },
    { accessorKey: 'quantity', header: 'Qty' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.date} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Material Issues & Returns" description="Record spare parts issued to field technicians and unused parts returned to warehouses."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Issue / Return</Button>}
      />
      <DataTable data={items} columns={columns} searchPlaceholder="Search issues & returns..." exportTitle="Material Issues" />
      <Modal open={open} onClose={() => setOpen(false)} title="Record Material Issue / Return"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave}>Post Entry</Button></>}
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div><Label>Type</Label><Select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as 'Issue' | 'Return' })}><option value="Issue">Issue to Technician</option><option value="Return">Return to Warehouse</option></Select></div>
          <div><Label>Warehouse</Label><Select value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</Select></div>
          <div><Label>Technician *</Label><Select value={form.technicianId} onChange={(e) => setForm({ ...form, technicianId: e.target.value })} required><option value="">Select technician...</option>{techs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>
          <div><Label>Product *</Label><Select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} required><option value="">Select product...</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
          <div><Label>Quantity</Label><Input type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: Number(e.target.value) })} /></div>
        </form>
      </Modal>
    </div>
  );
}

export function StockTransfersPage() {
  const transfers = useLiveQuery(() => db.stockTransfers.toArray(), []) ?? [];
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const whMap = new Map(warehouses.map((w) => [w.id, w.name]));
  const prodMap = new Map(products.map((p) => [p.id, p.name]));

  const markReceived = async (tr: StockTransfer) => {
    await db.stockTransfers.update(tr.id, { status: 'Received', updatedAt: nowISO() });
    toast.success(`${tr.transferNumber} marked Received`);
  };

  const columns: ColumnDef<StockTransfer>[] = [
    { accessorKey: 'transferNumber', header: 'Transfer #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.transferNumber}</span> },
    { id: 'from', header: 'From', cell: ({ row }) => whMap.get(row.original.fromWarehouseId) || '—' },
    { id: 'to', header: 'To', cell: ({ row }) => whMap.get(row.original.toWarehouseId) || '—' },
    { id: 'prod', header: 'Product', cell: ({ row }) => prodMap.get(row.original.productId) || '—' },
    { accessorKey: 'quantity', header: 'Qty' },
    { accessorKey: 'expectedDate', header: 'Expected', cell: ({ row }) => <DateDisplay date={row.original.expectedDate} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: 'actions', header: 'Action', enableSorting: false, cell: ({ row }) => row.original.status === 'In Transit' && <Button variant="secondary" size="sm" onClick={() => markReceived(row.original)}><CheckCircle2 className="h-3.5 w-3.5" /> Receive</Button> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Stock Transfers" description="Inter-warehouse stock movements with approval and receipt tracking." />
      <DataTable data={transfers} columns={columns} searchPlaceholder="Search transfers..." exportTitle="Stock Transfers" />
    </div>
  );
}

export function StockAdjustmentsPage() {
  const adjustments = useLiveQuery(() => db.stockAdjustments.toArray(), []) ?? [];
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const whMap = new Map(warehouses.map((w) => [w.id, w.name]));
  const prodMap = new Map(products.map((p) => [p.id, p.name]));

  const columns: ColumnDef<StockAdjustment>[] = [
    { accessorKey: 'adjustmentCode', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.adjustmentCode}</span> },
    { id: 'wh', header: 'Warehouse', cell: ({ row }) => whMap.get(row.original.warehouseId) || '—' },
    { id: 'prod', header: 'Product', cell: ({ row }) => prodMap.get(row.original.productId) || '—' },
    { accessorKey: 'quantityChange', header: 'Change' },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.date} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Stock Adjustments" description="Approved inventory corrections and write-off records." />
      <DataTable data={adjustments} columns={columns} searchPlaceholder="Search adjustments..." exportTitle="Stock Adjustments" />
    </div>
  );
}
