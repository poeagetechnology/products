import { type ColumnDef } from '@tanstack/react-table';
import { useLiveQuery } from 'dexie-react-hooks';
import { CrudModulePage } from '../../components/common/CrudModulePage';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { db } from '../../database/db';
import type {
  DailyProgressReport,
  GoodsReceiptNote,
  Material,
  MaterialConsumption,
  MaterialRequest,
  PurchaseOrder,
  PurchaseRequisition,
  SiteDiaryEntry,
  SiteInstruction,
  SiteIssue,
  StockReconciliation,
  StockTransfer,
  Supplier,
} from '../../types/models';
import { formatDate, formatINR } from '../../utils/format';

export function MaterialMasterPage() {
  const data = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const columns: ColumnDef<Material, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Material', cell: ({ row }) => <div><p className="font-semibold text-text">{row.original.name}</p><p className="text-[11px] text-text-secondary">{row.original.brand} · {row.original.grade}</p></div> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'baseUnit', header: 'Unit' },
    { accessorKey: 'standardRate', header: 'Std Rate', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'reorderLevel', header: 'ROL', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<Material>
      title="Construction Material Master"
      description="Centralized material catalogue with grades, base units, reorder levels, and standard rates."
      entityName="Material"
      refPrefix="MAT"
      table={db.materials}
      data={data}
      columns={columns}
      hasSiteFilter={false}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Material', key: 'name' }, { header: 'Category', key: 'cat' }, { header: 'Unit', key: 'unit' }, { header: 'Std Rate', key: 'rate' }, { header: 'ROL', key: 'rol' }]}
      getExportRow={(r) => ({ code: r.code, name: r.name, cat: r.category, unit: r.baseUnit, rate: r.standardRate, rol: r.reorderLevel })}
      fields={[
        { name: 'name', label: 'Material Name', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'select', required: true, options: ['Cement', 'Reinforcement steel', 'Sand', 'Aggregates', 'Bricks', 'Concrete blocks', 'Ready-mix concrete', 'Plumbing materials', 'Electrical materials', 'Flooring materials', 'Paint', 'Safety equipment'].map((v) => ({ value: v, label: v })) },
        { name: 'brand', label: 'Brand', type: 'text', required: true },
        { name: 'grade', label: 'Grade / Spec', type: 'text', required: true },
        { name: 'baseUnit', label: 'Base Unit', type: 'select', defaultValue: 'Bags', options: ['Bags', 'MT', 'Kg', 'Cu.ft', 'm³', 'Nos', 'Boxes', 'Litres', 'Sheets'].map((v) => ({ value: v, label: v })) },
        { name: 'standardRate', label: 'Standard Rate (INR)', type: 'number', required: true, defaultValue: 350 },
        { name: 'reorderLevel', label: 'Reorder Level', type: 'number', required: true, defaultValue: 100 },
      ]}
      beforeSave={(v) => ({ ...v, specification: `${v.brand} ${v.grade}`, purchaseUnit: v.baseUnit, conversionFactor: 1, minStock: Math.round(Number(v.reorderLevel || 0) * 0.6), maxStock: Number(v.reorderLevel || 100) * 5, status: 'active' })}
    />
  );
}

export function MaterialRequestsPage() {
  const data = useLiveQuery(() => db.materialRequests.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.workActivities.toArray(), []) ?? [];
  const mName = (id: string) => materials.find((m) => m.id === id)?.name ?? '—';
  const sName = (id: string) => sites.find((s) => s.id === id)?.name ?? '—';

  const columns: ColumnDef<MaterialRequest, unknown>[] = [
    { accessorKey: 'code', header: 'Req No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'requestDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'siteId', header: 'Site', cell: ({ row }) => sName(row.original.siteId) },
    { accessorKey: 'materialId', header: 'Material', cell: ({ row }) => mName(row.original.materialId) },
    { id: 'qty', header: 'Requested / Fulfilled', cell: ({ row }) => <span className="font-mono-tech">{row.original.requestedQty} / {row.original.fulfilledQty} {row.original.unit}</span> },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<MaterialRequest>
      title="Site Material Requests"
      description="Site-to-store material requisition workflow feeding issues and purchase requisitions."
      entityName="Material Request"
      refPrefix="MREQ"
      table={db.materialRequests}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      statusOptions={['submitted', 'approved', 'partially_fulfilled', 'fully_fulfilled', 'purchase_required']}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Site', key: 'site' }, { header: 'Material', key: 'mat' }, { header: 'Qty', key: 'qty' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, site: sName(r.siteId), mat: mName(r.materialId), qty: `${r.requestedQty} ${r.unit}`, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'activityId', label: 'Work Activity', type: 'select', required: true, options: activities.map((a) => ({ value: a.id, label: a.name })) },
        { name: 'materialId', label: 'Material', type: 'select', required: true, options: materials.map((m) => ({ value: m.id, label: `${m.name} (${m.baseUnit})` })) },
        { name: 'requestedQty', label: 'Requested Qty', type: 'number', required: true, min: 1 },
        { name: 'requiredDate', label: 'Required Date', type: 'date', required: true },
        { name: 'priority', label: 'Priority', type: 'select', defaultValue: 'high', options: ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v })) },
        { name: 'purpose', label: 'Purpose', type: 'text', required: true },
      ]}
      beforeSave={(v) => {
        const mat = materials.find((m) => m.id === v.materialId);
        return { ...v, requestDate: new Date().toISOString().slice(0, 10), fulfilledQty: 0, unit: mat?.baseUnit ?? 'Nos', requestedBy: 'Site Engineer', status: 'submitted' };
      }}
    />
  );
}

export function MaterialConsumptionPage({ onlyWastage = false }: { onlyWastage?: boolean }) {
  const data = useLiveQuery(() => db.materialConsumptions.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const mName = (id: string) => materials.find((m) => m.id === id)?.name ?? '—';

  const columns: ColumnDef<MaterialConsumption, unknown>[] = [
    { accessorKey: 'code', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'consumptionDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'materialId', header: 'Material', cell: ({ row }) => mName(row.original.materialId) },
    { accessorKey: 'issuedQty', header: 'Issued', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}</span> },
    { accessorKey: 'plannedConsumption', header: 'Planned', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}</span> },
    { accessorKey: 'actualConsumption', header: 'Actual', cell: ({ getValue }) => <span className="font-mono-tech font-semibold">{String(getValue())}</span> },
    { accessorKey: 'wastageQty', header: 'Wastage', cell: ({ getValue }) => <span className="font-mono-tech text-red-600">{String(getValue())}</span> },
    { accessorKey: 'returnedQty', header: 'Returned', cell: ({ getValue }) => <span className="font-mono-tech text-emerald-700">{String(getValue())}</span> },
    { accessorKey: 'totalCost', header: 'Cost', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
  ];
  return (
    <CrudModulePage<MaterialConsumption>
      title={onlyWastage ? 'Material Wastage Register' : 'Material Consumption & Reconciliation'}
      description="Reconciles Issued = Consumed + Returned + Wastage + Remaining without double-deducting store stock."
      entityName="Consumption"
      refPrefix="MC"
      table={db.materialConsumptions}
      data={data}
      columns={columns}
      sites={sites}
      filterFn={(r) => (onlyWastage ? r.wastageQty > 0 : true)}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Material', key: 'mat' }, { header: 'Issued', key: 'iss' }, { header: 'Actual', key: 'act' }, { header: 'Wastage', key: 'wst' }, { header: 'Returned', key: 'ret' }, { header: 'Cost', key: 'cost' }]}
      getExportRow={(r) => ({ code: r.code, mat: mName(r.materialId), iss: r.issuedQty, act: r.actualConsumption, wst: r.wastageQty, ret: r.returnedQty, cost: r.totalCost })}
      disableCreate
    />
  );
}

export function StockTransfersPage() {
  const data = useLiveQuery(() => db.stockTransfers.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const sName = (id: string) => sites.find((s) => s.id === id)?.name ?? '—';
  const mName = (id: string) => materials.find((m) => m.id === id)?.name ?? '—';
  const columns: ColumnDef<StockTransfer, unknown>[] = [
    { accessorKey: 'code', header: 'Transfer No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'transferDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'sourceSiteId', header: 'Source Site', cell: ({ row }) => sName(row.original.sourceSiteId) },
    { accessorKey: 'destinationSiteId', header: 'Dest. Site', cell: ({ row }) => sName(row.original.destinationSiteId) },
    { accessorKey: 'materialId', header: 'Material', cell: ({ row }) => mName(row.original.materialId) },
    { id: 'qty', header: 'Qty', cell: ({ row }) => <span className="font-mono-tech">{row.original.qty} {row.original.unit}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<StockTransfer>
      title="Inter-Site Stock Transfers"
      description="Track material dispatch, in-transit stock, and authorized receipt between construction sites."
      entityName="Transfer"
      refPrefix="ST"
      table={db.stockTransfers}
      data={data}
      columns={columns}
      hasSiteFilter={false}
      canApprove
      approveStatus="received"
      statusOptions={['pending_approval', 'approved', 'in_transit', 'received']}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'From', key: 'from' }, { header: 'To', key: 'to' }, { header: 'Material', key: 'mat' }, { header: 'Qty', key: 'qty' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, from: sName(r.sourceSiteId), to: sName(r.destinationSiteId), mat: mName(r.materialId), qty: `${r.qty} ${r.unit}`, status: r.status })}
      disableCreate
    />
  );
}

export function StockReconciliationPage() {
  const data = useLiveQuery(() => db.stockReconciliations.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const mName = (id: string) => materials.find((m) => m.id === id)?.name ?? '—';
  const columns: ColumnDef<StockReconciliation, unknown>[] = [
    { accessorKey: 'code', header: 'Rec No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'countDate', header: 'Count Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'materialId', header: 'Material', cell: ({ row }) => mName(row.original.materialId) },
    { accessorKey: 'systemQty', header: 'System', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}</span> },
    { accessorKey: 'physicalQty', header: 'Physical', cell: ({ getValue }) => <span className="font-mono-tech font-semibold">{String(getValue())}</span> },
    { accessorKey: 'varianceQty', header: 'Variance', cell: ({ getValue }) => <span className={`font-mono-tech font-semibold ${Number(getValue()) < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<StockReconciliation>
      title="Physical Stock Reconciliation"
      description="Compare physical yard counts against ledger stock with approval-gated adjustments."
      entityName="Reconciliation"
      refPrefix="REC"
      table={db.stockReconciliations}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Material', key: 'mat' }, { header: 'System', key: 'sys' }, { header: 'Physical', key: 'phy' }, { header: 'Variance', key: 'var' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, mat: mName(r.materialId), sys: r.systemQty, phy: r.physicalQty, var: r.varianceQty, status: r.status })}
      disableCreate
    />
  );
}

export function SuppliersPage() {
  const data = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const columns: ColumnDef<Supplier, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Supplier Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'onTimeDeliveryPct', header: 'On-Time %', cell: ({ getValue }) => <span className="font-mono-tech text-emerald-700 dark:text-emerald-400">{String(getValue())}%</span> },
    { accessorKey: 'outstandingPayable', header: 'Payable', cell: ({ getValue }) => <span className="tabular-nums font-semibold text-amber-600">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<Supplier>
      title="Construction Material Suppliers"
      description="Approved vendor directory with delivery reliability, quality acceptance, and payable balances."
      entityName="Supplier"
      refPrefix="SUPP"
      table={db.suppliers}
      data={data}
      columns={columns}
      hasSiteFilter={false}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Supplier', key: 'name' }, { header: 'Category', key: 'cat' }, { header: 'City', key: 'city' }, { header: 'Payable', key: 'pay' }]}
      getExportRow={(r) => ({ code: r.code, name: r.name, cat: r.category, city: r.city, pay: r.outstandingPayable })}
      fields={[
        { name: 'name', label: 'Supplier Name', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'text', required: true },
        { name: 'contactPerson', label: 'Contact Person', type: 'text', required: true },
        { name: 'mobile', label: 'Mobile', type: 'text', required: true },
        { name: 'city', label: 'City', type: 'text', required: true },
        { name: 'paymentTerms', label: 'Payment Terms', type: 'text', defaultValue: 'Net 30 Days' },
      ]}
      beforeSave={(v) => ({ ...v, email: 'vendor@demo.example', gstin: '33AAACD0000A1Z0', creditDays: 30, leadTimeDays: 3, onTimeDeliveryPct: 92, qualityAcceptancePct: 96, outstandingPayable: 0, status: 'active' })}
    />
  );
}

export function PurchaseRequisitionsPage() {
  const data = useLiveQuery(() => db.purchaseRequisitions.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const mName = (id: string) => materials.find((m) => m.id === id)?.name ?? '—';
  const columns: ColumnDef<PurchaseRequisition, unknown>[] = [
    { accessorKey: 'code', header: 'PR No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'requestDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'materialId', header: 'Material', cell: ({ row }) => mName(row.original.materialId) },
    { id: 'qty', header: 'Qty', cell: ({ row }) => <span className="font-mono-tech">{row.original.qty} {row.original.unit}</span> },
    { accessorKey: 'estimatedAmount', header: 'Est. Cost', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<PurchaseRequisition>
      title="Purchase Requisitions"
      description="Approved requisitions flow directly into quotation comparison and purchase order creation."
      entityName="Requisition"
      refPrefix="PR"
      table={db.purchaseRequisitions}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Material', key: 'mat' }, { header: 'Qty', key: 'qty' }, { header: 'Est Cost', key: 'amt' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, mat: mName(r.materialId), qty: `${r.qty} ${r.unit}`, amt: r.estimatedAmount, status: r.status })}
      disableCreate
    />
  );
}

export function QuotationComparisonPage() {
  const quotes = useLiveQuery(() => db.supplierQuotations.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Supplier Quotations & Comparison" description="Compare landed cost (including discount, tax & freight), lead time, and payment terms." badge={`${quotes.length} quotations`} />
      <div className="rounded-lg border border-border bg-surface overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-surface-muted/80 border-b border-border text-[11px] uppercase text-text-secondary">
            <tr>
              <th className="px-3.5 py-2.5">Quote</th>
              <th className="px-3 py-2.5">Supplier</th>
              <th className="px-3 py-2.5">Material</th>
              <th className="px-3 py-2.5">Qty</th>
              <th className="px-3 py-2.5">Unit Price</th>
              <th className="px-3 py-2.5">Freight</th>
              <th className="px-3 py-2.5">Total Landed</th>
              <th className="px-3 py-2.5">Lead Time</th>
              <th className="px-3.5 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {quotes.map((q) => (
              <tr key={q.id} className={q.selected ? 'bg-emerald-500/5' : 'hover:bg-surface-muted/40'}>
                <td className="px-3.5 py-2.5 font-mono-tech text-primary font-semibold">{q.code}</td>
                <td className="px-3 py-2.5 font-medium text-text">{suppliers.find((s) => s.id === q.supplierId)?.name ?? '—'}</td>
                <td className="px-3 py-2.5 text-text-secondary">{materials.find((m) => m.id === q.materialId)?.name ?? '—'}</td>
                <td className="px-3 py-2.5 font-mono-tech">{q.qty}</td>
                <td className="px-3 py-2.5 tabular-nums">{formatINR(q.unitPrice)}</td>
                <td className="px-3 py-2.5 tabular-nums">{formatINR(q.freight)}</td>
                <td className="px-3 py-2.5 tabular-nums font-bold text-text">{formatINR(q.totalLandedCost)}</td>
                <td className="px-3 py-2.5">{q.leadTimeDays} days</td>
                <td className="px-3.5 py-2.5">{q.selected ? <StatusBadge status="approved" label="Selected" /> : <StatusBadge status="pending" label="Compare" />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PurchaseOrdersPage({ onlyPending = false }: { onlyPending?: boolean }) {
  const data = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const supName = (id: string) => suppliers.find((s) => s.id === id)?.name ?? '—';
  const mName = (id: string) => materials.find((m) => m.id === id)?.name ?? '—';

  const columns: ColumnDef<PurchaseOrder, unknown>[] = [
    { accessorKey: 'code', header: 'PO No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'supplierId', header: 'Supplier', cell: ({ row }) => supName(row.original.supplierId) },
    { accessorKey: 'materialId', header: 'Material', cell: ({ row }) => mName(row.original.materialId) },
    { id: 'recv', header: 'Recv / Ord', cell: ({ row }) => <span className="font-mono-tech">{row.original.receivedQty}/{row.original.orderedQty} {row.original.unit}</span> },
    { accessorKey: 'expectedDeliveryDate', header: 'Exp. Delivery', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'totalAmount', header: 'PO Value', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<PurchaseOrder>
      title={onlyPending ? 'Pending Material Deliveries' : 'Purchase Orders'}
      description="Approved POs create procurement commitments only; stock increases when GRN is posted."
      entityName="Purchase Order"
      refPrefix="PO"
      table={db.purchaseOrders}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      filterFn={(r) => (onlyPending ? r.status === 'issued' || r.status === 'partially_received' : true)}
      statusOptions={['draft', 'pending_approval', 'approved', 'issued', 'partially_received', 'fully_received']}
      exportColumns={[{ header: 'PO No', key: 'code' }, { header: 'Supplier', key: 'sup' }, { header: 'Material', key: 'mat' }, { header: 'Value', key: 'val' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, sup: supName(r.supplierId), mat: mName(r.materialId), val: r.totalAmount, status: r.status })}
      disableCreate
    />
  );
}

export function GoodsReceiptsPage() {
  const data = useLiveQuery(() => db.goodsReceipts.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const mName = (id: string) => materials.find((m) => m.id === id)?.name ?? '—';
  const columns: ColumnDef<GoodsReceiptNote, unknown>[] = [
    { accessorKey: 'code', header: 'GRN No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'receiptDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'challanNumber', header: 'DC No.' },
    { accessorKey: 'materialId', header: 'Material', cell: ({ row }) => mName(row.original.materialId) },
    { id: 'acc', header: 'Accepted / Rej', cell: ({ row }) => <span className="font-mono-tech"><span className="text-emerald-700 font-semibold">{row.original.acceptedQty}</span> / <span className="text-red-600">{row.original.rejectedQty}</span></span> },
    { accessorKey: 'totalAcceptedValue', header: 'Value', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<GoodsReceiptNote>
      title="Goods Receipt Notes (GRN)"
      description="Inspect deliveries and post accepted quantities into usable site inventory."
      entityName="GRN"
      refPrefix="GRN"
      table={db.goodsReceipts}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="posted"
      exportColumns={[{ header: 'GRN No', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'DC No', key: 'dc' }, { header: 'Accepted', key: 'acc' }, { header: 'Value', key: 'val' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, date: r.receiptDate, dc: r.challanNumber, acc: r.acceptedQty, val: r.totalAcceptedValue, status: r.status })}
      disableCreate
    />
  );
}

export function DprPage() {
  const data = useLiveQuery(() => db.dailyProgressReports.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const sName = (id: string) => sites.find((s) => s.id === id)?.name ?? '—';
  const columns: ColumnDef<DailyProgressReport, unknown>[] = [
    { accessorKey: 'code', header: 'DPR No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'reportDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'siteId', header: 'Site', cell: ({ row }) => sName(row.original.siteId) },
    { accessorKey: 'labourStrength', header: 'Labour', cell: ({ getValue }) => <span className="font-mono-tech font-semibold">{String(getValue())}</span> },
    { accessorKey: 'weather', header: 'Weather' },
    { accessorKey: 'dailyExpenditure', header: 'Daily Exp.', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<DailyProgressReport>
      title="Daily Progress Reports (DPR)"
      description="Formal daily site reporting with weather, labour strength, execution summary, and approval workflow."
      entityName="DPR"
      refPrefix="DPR"
      table={db.dailyProgressReports}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      statusOptions={['draft', 'submitted', 'under_review', 'approved', 'returned']}
      exportColumns={[{ header: 'DPR No', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Site', key: 'site' }, { header: 'Labour', key: 'lab' }, { header: 'Exp', key: 'exp' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, date: r.reportDate, site: sName(r.siteId), lab: r.labourStrength, exp: r.dailyExpenditure, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'reportDate', label: 'Report Date', type: 'date', required: true },
        { name: 'weather', label: 'Weather (Manual)', type: 'text', defaultValue: 'Sunny · 32°C' },
        { name: 'labourStrength', label: 'Labour Strength', type: 'number', required: true, defaultValue: 20 },
        { name: 'dailyExpenditure', label: 'Daily Expenditure (INR)', type: 'number', defaultValue: 45000 },
        { name: 'activitiesSummary', label: 'Activities Summary', type: 'textarea', required: true },
        { name: 'tomorrowsPlan', label: "Tomorrow's Plan", type: 'textarea' },
      ]}
      beforeSave={(v) => ({ ...v, engineerId: 'eng-1', workingHours: 8, completedQtyNote: 'Verified on site', materialSummary: 'Issued from store', equipmentSummary: 'Mixer & vibrator active', status: 'submitted' })}
    />
  );
}

export function SiteDiaryPage() {
  const data = useLiveQuery(() => db.siteDiary.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<SiteDiaryEntry, unknown>[] = [
    { accessorKey: 'code', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'diaryDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'weather', header: 'Weather' },
    { accessorKey: 'visitors', header: 'Visitors' },
    { accessorKey: 'observations', header: 'Observations' },
  ];
  return (
    <CrudModulePage<SiteDiaryEntry>
      title="Digital Site Diary"
      description="Chronological log of visitors, meetings, instructions, weather, and site observations."
      entityName="Diary Entry"
      refPrefix="DIARY"
      table={db.siteDiary}
      data={data}
      columns={columns}
      sites={sites}
      exportColumns={[{ header: 'Ref', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Weather', key: 'weather' }, { header: 'Observations', key: 'obs' }]}
      getExportRow={(r) => ({ code: r.code, date: r.diaryDate, weather: r.weather, obs: r.observations })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'diaryDate', label: 'Date', type: 'date', required: true },
        { name: 'weather', label: 'Weather', type: 'text', defaultValue: 'Clear · 31°C' },
        { name: 'visitors', label: 'Site Visitors', type: 'text' },
        { name: 'instructionsReceived', label: 'Instructions Received', type: 'text' },
        { name: 'observations', label: 'Observations', type: 'textarea', required: true },
      ]}
      beforeSave={(v) => ({ ...v, engineerId: 'eng-1' })}
    />
  );
}

export function SiteInstructionsPage() {
  const data = useLiveQuery(() => db.siteInstructions.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<SiteInstruction, unknown>[] = [
    { accessorKey: 'code', header: 'SI No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'subject', header: 'Subject' },
    { accessorKey: 'assignedTo', header: 'Assigned To' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<SiteInstruction>
      title="Site Instructions"
      description="Formal site directions issued by engineers with acknowledgement and completion tracking."
      entityName="Instruction"
      refPrefix="SI"
      table={db.siteInstructions}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="completed"
      exportColumns={[{ header: 'SI No', key: 'code' }, { header: 'Subject', key: 'subj' }, { header: 'Assigned', key: 'asgn' }, { header: 'Due', key: 'due' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, subj: r.subject, asgn: r.assignedTo, due: r.dueDate, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'subject', label: 'Subject', type: 'text', required: true },
        { name: 'assignedTo', label: 'Assigned To', type: 'text', required: true },
        { name: 'dueDate', label: 'Required Completion', type: 'date', required: true },
        { name: 'priority', label: 'Priority', type: 'select', defaultValue: 'medium', options: ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v })) },
        { name: 'description', label: 'Instruction Details', type: 'textarea', required: true },
      ]}
      beforeSave={(v) => ({ ...v, instructionDate: new Date().toISOString().slice(0, 10), issuedBy: 'Karthik Subramanian', status: 'issued' })}
    />
  );
}

export function SiteIssuesPage() {
  const data = useLiveQuery(() => db.siteIssues.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<SiteIssue, unknown>[] = [
    { accessorKey: 'code', header: 'Issue No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'assignedTo', header: 'Owner' },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<SiteIssue>
      title="Site Issues & Escalations"
      description="Track site blockers, cost & schedule impacts, and resolution accountability."
      entityName="Site Issue"
      refPrefix="ISSUE"
      table={db.siteIssues}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="closed"
      statusOptions={['open', 'assigned', 'in_progress', 'resolved', 'closed']}
      exportColumns={[{ header: 'Issue No', key: 'code' }, { header: 'Category', key: 'cat' }, { header: 'Description', key: 'desc' }, { header: 'Priority', key: 'prio' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, cat: r.category, desc: r.description, prio: r.priority, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'category', label: 'Category', type: 'select', required: true, options: ['Material shortage', 'Labour shortage', 'Equipment breakdown', 'Drawing clarification', 'Quality issue', 'Safety observation', 'Site access issue'].map((v) => ({ value: v, label: v })) },
        { name: 'assignedTo', label: 'Assigned To', type: 'text', required: true },
        { name: 'expectedResolutionDate', label: 'Expected Resolution', type: 'date', required: true },
        { name: 'priority', label: 'Priority', type: 'select', defaultValue: 'high', options: ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v })) },
        { name: 'description', label: 'Description', type: 'textarea', required: true },
      ]}
      beforeSave={(v) => ({ ...v, reportedDate: new Date().toISOString().slice(0, 10), reportedBy: 'Site Engineer', costImpact: 0, scheduleImpactDays: 0, status: 'open' })}
    />
  );
}
