import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowLeft, ChevronRight, Copy, GitBranch, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import type { BOMHeader, EngineeringChangeRequest, EngineeringDocument, Material, Product, RoutingHeader } from '@/types/entities';
import { calculateBOMMaterialCostPaise, explodeBOM, type BOMExplosionNode } from '@/domain/bom/bomEngine';
import { detectRoutingCycle } from '@/domain/production/productionEngine';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Modal } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/input';
import { formatDate, formatINR, nowISO, rupeesToPaise, todayISO } from '@/utils/format';
import { createId } from '@/utils/ids';

/* ===================== PRODUCT MASTER ===================== */
export function ProductsPage() {
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState<Product['category']>('Machined Components');
  const [priceRupees, setPriceRupees] = useState(1800);
  const [costRupees, setCostRupees] = useState(1100);

  const handleCreate = async () => {
    if (!name.trim() || !code.trim()) {
      toast.error('Product code and name are required.');
      return;
    }
    const ts = nowISO();
    await db.products.add({
      id: createId(),
      productCode: code.trim().toUpperCase(),
      name: name.trim(),
      category,
      description: 'Fictional demonstration product.',
      revision: 'Rev A',
      drawingRef: `DWG-DEMO-${code.trim().toUpperCase()}`,
      uom: 'Nos',
      makePolicy: 'make_to_order',
      leadTimeDays: 7,
      trackingType: 'lot',
      standardCostPaise: rupeesToPaise(costRupees),
      sellingPricePaise: rupeesToPaise(priceRupees),
      qualityDocRequired: true,
      isSubassembly: false,
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });
    await logActivity('Products', 'create', code.toUpperCase(), `Created product ${name}.`);
    toast.success(`Product ${code.toUpperCase()} created.`);
    setOpen(false);
    setName('');
    setCode('');
  };

  const columns: ColumnDef<Product, unknown>[] = [
    { accessorKey: 'productCode', header: 'Product Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Product Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'revision', header: 'Rev', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'makePolicy', header: 'Policy', cell: ({ getValue }) => <span className="text-[11px] uppercase">{String(getValue()).replace(/_/g, ' ')}</span> },
    { accessorKey: 'standardCostPaise', header: 'Std. Cost', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'sellingPricePaise', header: 'Selling Price', cell: ({ getValue }) => <span className="font-tabular font-medium">{formatINR(getValue() as number, true)}</span> },
    { id: 'status', header: 'Status', accessorFn: (r) => (r.active ? 'Active' : 'Inactive'), cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Product Master"
        subtitle="Manufactured products, subassemblies, make policies, tracking settings, and illustrative pricing."
        actions={<Button variant="accent" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> Add Product</Button>}
      />
      <DataTable
        data={products as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-products"
        exportTitle="Product Master"
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Manufactured Product">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><Label>Product Code *</Label><Input className="mt-1 font-mono" value={code} onChange={(e) => setCode(e.target.value)} placeholder="FG-NEW-016" /></div>
          <div><Label>Product Name *</Label><Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="sm:col-span-2"><Label>Category</Label><Select className="mt-1" value={category} onChange={(e) => setCategory(e.target.value as Product['category'])}>{['Machined Components', 'Fabricated Assemblies', 'Industrial Equipment', 'Shafts', 'Housings', 'Mounting Brackets', 'Industrial Frames', 'Flanges', 'Mechanical Subassemblies', 'Electrical Enclosures', 'Pump Components', 'Industrial Accessories'].map((c) => <option key={c}>{c}</option>)}</Select></div>
          <div><Label>Standard Cost (₹)</Label><Input className="mt-1" type="number" min={0} value={costRupees} onChange={(e) => setCostRupees(Number(e.target.value))} /></div>
          <div><Label>Selling Price (₹)</Label><Input className="mt-1" type="number" min={0} value={priceRupees} onChange={(e) => setPriceRupees(Number(e.target.value))} /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Save Product</Button></div>
      </Modal>
    </div>
  );
}

/* ===================== MATERIAL MASTER ===================== */
export function MaterialsPage() {
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const columns: ColumnDef<Material, unknown>[] = [
    { accessorKey: 'materialCode', header: 'Material Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Material Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'uom', header: 'UOM' },
    { accessorKey: 'unitCostPaise', header: 'Unit Cost', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number)}</span> },
    { accessorKey: 'reorderLevel', header: 'Reorder Lvl', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'safetyStock', header: 'Safety Stock', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'leadTimeDays', header: 'Lead (d)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Material Master"
        subtitle="Raw materials, purchased components, fasteners, safety stock, reorder thresholds, and lead times."
      />
      <DataTable
        data={materials as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-materials"
        exportTitle="Material Master"
      />
    </div>
  );
}

/* ===================== BILL OF MATERIALS ===================== */
export function BOMListPage() {
  const navigate = useNavigate();
  const boms = useLiveQuery(() => db.boms.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const prodMap = new Map(products.map((p) => [p.id, p]));

  const columns: ColumnDef<BOMHeader, unknown>[] = [
    { accessorKey: 'bomNumber', header: 'BOM #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'product', header: 'Finished Product', accessorFn: (r) => prodMap.get(r.productId)?.name ?? '—' },
    { id: 'code', header: 'Product Code', accessorFn: (r) => prodMap.get(r.productId)?.productCode ?? '—', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'revision', header: 'Revision', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
    { id: 'lineCount', header: 'Lines', accessorFn: (r) => r.lines.length, cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'materialCostPaise', header: 'Material Cost', cell: ({ getValue }) => <span className="font-tabular font-medium">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'effectiveFrom', header: 'Effective From', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'approvalStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Bill of Materials (BOM)"
        subtitle="Hierarchical multi-level BOMs with cycle detection, quantity scaling, cost rollups, and immutable revision snapshots. Click any BOM to explore its multi-level tree."
      />
      <DataTable
        data={boms as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-boms"
        exportTitle="Bill of Materials"
        statusFilterKey="approvalStatus"
        statusOptions={['Draft', 'Under Review', 'Approved', 'Effective', 'Superseded', 'Archived']}
        onRowClick={(r) => navigate(`/bom/${String(r.id)}`)}
      />
    </div>
  );
}

function BOMTreeRow({ node }: { node: BOMExplosionNode }) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;
  return (
    <>
      <tr className="border-b border-border/60 hover:bg-secondary/40 text-xs">
        <td className="px-3 py-2" style={{ paddingLeft: `${12 + (node.level - 1) * 24}px` }}>
          <div className="flex items-center gap-1.5">
            {hasChildren ? (
              <button type="button" onClick={() => setExpanded((v) => !v)} className="rounded p-0.5 hover:bg-secondary">
                <ChevronRight className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-90' : ''}`} />
              </button>
            ) : (
              <span className="w-4 inline-block" />
            )}
            <span className="font-mono text-[11px] text-muted-foreground">L{node.level}</span>
            <span className="font-medium text-foreground">{node.componentName}</span>
            {node.componentType === 'product' && (
              <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                Subassembly
              </span>
            )}
          </div>
        </td>
        <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground">{node.componentCode}</td>
        <td className="px-3 py-2 text-right font-tabular">{node.requiredQty} {node.uom}</td>
        <td className="px-3 py-2 text-right font-tabular">{node.allowancePercent}%</td>
        <td className="px-3 py-2 text-right font-tabular">{formatINR(node.unitCostPaise)}</td>
        <td className="px-3 py-2 text-right font-tabular font-semibold">{formatINR(node.extendedCostPaise)}</td>
      </tr>
      {expanded && node.children.map((child, idx) => <BOMTreeRow key={`${child.componentId}-${idx}`} node={child} />)}
    </>
  );
}

export function BOMDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [scaleQty, setScaleQty] = useState(1);

  const boms = useLiveQuery(() => db.boms.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];

  const bom = boms.find((b) => b.id === id);
  const product = products.find((p) => p.id === bom?.productId);

  const exploded = useMemo(() => {
    if (!bom) return [];
    const matMap = new Map(materials.map((m) => [m.id, m]));
    const prodMap = new Map(products.map((p) => [p.id, p]));
    return explodeBOM(bom, Math.max(1, scaleQty), boms, matMap, prodMap);
  }, [bom, scaleQty, boms, materials, products]);

  const handleDuplicate = async () => {
    if (!bom) return;
    const newNum = await nextRef('POEAGE-BOM');
    const ts = nowISO();
    const newId = createId();
    await db.boms.add({
      ...bom,
      id: newId,
      bomNumber: newNum,
      revision: `${bom.revision}.draft`,
      approvalStatus: 'Draft',
      revisionReason: `Duplicated from ${bom.bomNumber} (${bom.revision})`,
      materialCostPaise: calculateBOMMaterialCostPaise(bom.lines, bom.baseQuantity),
      createdAt: ts,
      updatedAt: ts,
    });
    await logActivity('BOM', 'create', newNum, `Duplicated draft revision from ${bom.bomNumber}.`);
    toast.success(`Created draft revision ${newNum}. Released orders remain unchanged.`);
    navigate(`/bom/${newId}`);
  };

  if (!bom) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/bom')}><ArrowLeft className="h-3.5 w-3.5" /> Back to BOMs</Button>
        <p className="text-sm text-muted-foreground">BOM record not found.</p>
      </div>
    );
  }

  const totalCost = exploded.reduce((s, n) => s + n.extendedCostPaise, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => navigate('/bom')}><ArrowLeft className="h-3.5 w-3.5" /> All BOMs</Button>
      </div>
      <PageHeader
        title={`${product?.name ?? 'Product'} — ${bom.revision}`}
        subtitle={`BOM ${bom.bomNumber} • Effective ${formatDate(bom.effectiveFrom)} • Prepared by ${bom.preparedBy}`}
        badge={bom.bomNumber}
        actions={
          <>
            <StatusBadge status={bom.approvalStatus} />
            <Button variant="outline" size="sm" onClick={handleDuplicate}>
              <Copy className="h-3.5 w-3.5" /> Duplicate Revision
            </Button>
          </>
        }
      />

      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-1.5"><GitBranch className="h-4 w-4 text-primary" /> Multi-Level BOM Explosion Tree</CardTitle>
            <CardDescription>Scale quantity to simulate material requirements and rolled-up costs</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Label className="whitespace-nowrap">Scale Qty:</Label>
            <Input type="number" min={1} max={10000} value={scaleQty} onChange={(e) => setScaleQty(Math.max(1, Number(e.target.value)))} className="w-24 font-tabular" />
            <div className="rounded border border-border bg-secondary px-2.5 py-1 text-xs font-semibold font-tabular">
              Total: {formatINR(totalCost)}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-y border-border bg-secondary/60 text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Level & Component</th>
                <th className="px-3 py-2">Code</th>
                <th className="px-3 py-2 text-right">Scaled Qty</th>
                <th className="px-3 py-2 text-right">Allowance</th>
                <th className="px-3 py-2 text-right">Unit Cost</th>
                <th className="px-3 py-2 text-right">Extended Cost</th>
              </tr>
            </thead>
            <tbody>
              {exploded.map((node, idx) => (
                <BOMTreeRow key={`${node.componentId}-${idx}`} node={node} />
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

export function BOMRevisionsPage() {
  return <BOMListPage />;
}

/* ===================== PROCESS ROUTING ===================== */
export function RoutingPage() {
  const routings = useLiveQuery(() => db.routings.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const prodMap = new Map(products.map((p) => [p.id, p.name]));

  const columns: ColumnDef<RoutingHeader, unknown>[] = [
    { accessorKey: 'routingNumber', header: 'Routing #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'product', header: 'Product', accessorFn: (r) => prodMap.get(r.productId) ?? '—' },
    { accessorKey: 'revision', header: 'Revision', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
    { id: 'ops', header: 'Operations', accessorFn: (r) => r.operations.length, cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { id: 'cycleCheck', header: 'Dependencies', accessorFn: (r) => (detectRoutingCycle(r.operations) ? 'Cycle Detected' : 'Valid') },
    { accessorKey: 'effectiveFrom', header: 'Effective From', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'approvalStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Process Routing"
        subtitle="Configurable manufacturing operation sequences with dependency cycle validation and planned setup/processing durations."
      />
      <DataTable
        data={routings as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-routings"
        exportTitle="Process Routings"
        statusFilterKey="approvalStatus"
        statusOptions={['Draft', 'Under Review', 'Approved', 'Effective', 'Superseded', 'Archived']}
      />
    </div>
  );
}

/* ===================== ENGINEERING DOCUMENTS ===================== */
export function EngineeringDocsPage() {
  const docs = useLiveQuery(() => db.engineeringDocs.toArray(), []) ?? [];
  const columns: ColumnDef<EngineeringDocument, unknown>[] = [
    { accessorKey: 'docNumber', header: 'Doc #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'title', header: 'Title' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'revision', header: 'Rev', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
    { accessorKey: 'preparedBy', header: 'Prepared By' },
    { accessorKey: 'effectiveDate', header: 'Effective Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader
        title="Engineering Documents"
        subtitle="Fictional drawing references, inspection plans, and assembly documents. Not production-ready engineering designs."
      />
      <DataTable
        data={docs as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-eng-docs"
        exportTitle="Engineering Documents"
        statusFilterKey="status"
        statusOptions={['Draft', 'Submitted', 'Review Required', 'Reviewed', 'Approved Record', 'Superseded', 'Archived']}
      />
    </div>
  );
}

/* ===================== ENGINEERING CHANGE REQUESTS ===================== */
export function EngineeringChangesPage() {
  const ecrs = useLiveQuery(() => db.engineeringChanges.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const prodMap = new Map(products.map((p) => [p.id, p.name]));

  const columns: ColumnDef<EngineeringChangeRequest, unknown>[] = [
    { accessorKey: 'ecrNumber', header: 'ECR #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'product', header: 'Product', accessorFn: (r) => prodMap.get(r.productId) ?? '—' },
    { accessorKey: 'currentRevision', header: 'Current Rev', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
    { accessorKey: 'proposedRevision', header: 'Proposed Rev', cell: ({ getValue }) => <span className="font-mono font-semibold">{String(getValue())}</span> },
    { accessorKey: 'changeReason', header: 'Change Reason' },
    { accessorKey: 'effectiveDate', header: 'Effective Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader
        title="Engineering Change Requests"
        subtitle="Controlled revision workflow. Approved changes apply only to newly released orders without silently altering historical records."
      />
      <DataTable
        data={ecrs as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-ecr"
        exportTitle="Engineering Change Requests"
        statusFilterKey="status"
        statusOptions={['Draft', 'Submitted', 'Impact Review', 'Approval Pending', 'Approved', 'Rejected', 'Implemented', 'Closed']}
      />
    </div>
  );
}
