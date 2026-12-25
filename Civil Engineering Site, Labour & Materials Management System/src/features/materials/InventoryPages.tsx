import { type ColumnDef } from '@tanstack/react-table';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DataTable } from '../../components/tables/DataTable';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getRole } from '../../config/permissions';
import { db, logActivity, nextRefNumber } from '../../database/db';
import { computeInventoryBalances, type SiteMaterialStock } from '../../services/business/calculations';
import { useAppStore } from '../../stores/appStore';
import { formatINR, formatINRCompact, generateId, todayISO } from '../../utils/format';

interface InventoryRow extends SiteMaterialStock {
  materialCode: string;
  materialName: string;
  category: string;
  unit: string;
  siteName: string;
  reorderLevel: number;
  reorderStatus: 'ok' | 'low_stock' | 'out_of_stock';
}

export function SiteInventoryPage({ onlyLowStock = false }: { onlyLowStock?: boolean }) {
  const activeSiteId = useAppStore((s) => s.activeSiteId);
  const activeRole = useAppStore((s) => s.activeRole);
  const role = getRole(activeRole);

  const stockTx = useLiveQuery(() => db.stockTransactions.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];

  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [issueForm, setIssueForm] = useState({
    siteId: activeSiteId !== 'all' ? activeSiteId : 'site-1',
    materialId: 'mat-1',
    qty: 10,
    remarks: 'Issued for active site work',
  });

  const rows = useMemo<InventoryRow[]>(() => {
    const map = computeInventoryBalances(stockTx);
    const list: InventoryRow[] = [];
    for (const row of map.values()) {
      if (activeSiteId !== 'all' && row.siteId !== activeSiteId) continue;
      const mat = materials.find((m) => m.id === row.materialId);
      const site = sites.find((s) => s.id === row.siteId);
      if (!mat) continue;
      const reorderStatus: InventoryRow['reorderStatus'] =
        row.closingQty <= 0 ? 'out_of_stock' : row.closingQty <= mat.reorderLevel ? 'low_stock' : 'ok';
      if (onlyLowStock && reorderStatus === 'ok') continue;
      list.push({
        ...row,
        materialCode: mat.code,
        materialName: mat.name,
        category: mat.category,
        unit: mat.baseUnit,
        siteName: site?.name ?? row.siteId,
        reorderLevel: mat.reorderLevel,
        reorderStatus,
      });
    }
    return list;
  }, [stockTx, materials, sites, activeSiteId, onlyLowStock]);

  const totalValue = rows.reduce((s, r) => s + r.stockValue, 0);

  const handleIssuePost = async (e: React.FormEvent) => {
    e.preventDefault();
    const map = computeInventoryBalances(stockTx);
    const bal = map.get(`${issueForm.siteId}::${issueForm.materialId}`);
    const available = bal?.closingQty ?? 0;
    if (issueForm.qty <= 0) {
      toast.error('Quantity must be positive');
      return;
    }
    if (issueForm.qty > available) {
      toast.error(`Cannot issue ${issueForm.qty}. Only ${available} available in site store (negative stock protected).`);
      return;
    }
    const mat = materials.find((m) => m.id === issueForm.materialId);
    const code = await nextRefNumber('MI');
    const now = new Date().toISOString();
    const unitCost = bal?.avgUnitCost ?? mat?.standardRate ?? 0;
    await db.stockTransactions.add({
      id: generateId(),
      code,
      txDate: todayISO(),
      txType: 'issue',
      siteId: issueForm.siteId,
      materialId: issueForm.materialId,
      referenceDocCode: code,
      qtyDelta: -Math.abs(issueForm.qty),
      unitCost,
      totalValue: issueForm.qty * unitCost,
      remarks: issueForm.remarks,
      status: 'posted',
      createdAt: now,
      updatedAt: now,
      createdBy: role.userName,
      updatedBy: role.userName,
    });
    await logActivity({
      userName: role.userName,
      userRole: role.label,
      action: 'Posted Material Issue',
      entityType: 'StockTransaction',
      referenceNumber: code,
      siteId: issueForm.siteId,
      description: `Issued ${issueForm.qty} ${mat?.baseUnit ?? ''} of ${mat?.name ?? 'material'}`,
    });
    toast.success(`Material issue ${code} posted`);
    setIssueModalOpen(false);
  };

  const columns: ColumnDef<InventoryRow, unknown>[] = [
    { accessorKey: 'materialCode', header: 'Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'materialName', header: 'Material', cell: ({ row }) => <div><p className="font-semibold text-text">{row.original.materialName}</p><p className="text-[11px] text-text-secondary">{row.original.category}</p></div> },
    { accessorKey: 'siteName', header: 'Site' },
    { accessorKey: 'openingQty', header: 'Open', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}</span> },
    { accessorKey: 'receivedQty', header: 'Recv', cell: ({ getValue }) => <span className="font-mono-tech text-emerald-700 dark:text-emerald-400">+{String(getValue())}</span> },
    { accessorKey: 'issuedQty', header: 'Issued', cell: ({ getValue }) => <span className="font-mono-tech text-orange-600">-{String(getValue())}</span> },
    { accessorKey: 'closingQty', header: 'Available', cell: ({ row }) => <span className="font-mono-tech font-bold text-text">{row.original.closingQty} {row.original.unit}</span> },
    { accessorKey: 'avgUnitCost', header: 'Avg Cost', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'stockValue', header: 'Stock Value', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'reorderStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue()) === 'ok' ? 'available' : String(getValue())} label={String(getValue()) === 'ok' ? 'In Stock' : undefined} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={onlyLowStock ? 'Low Stock & Material Alerts' : 'Site Inventory Ledger'}
        description="Derived strictly from posted stock transactions using weighted-average valuation. Direct stock editing is disabled."
        badge={`${rows.length} items · Value: ${formatINRCompact(totalValue)}`}
        actions={
          !onlyLowStock && (
            <button
              type="button"
              onClick={() => setIssueModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark dark:text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" /> Post Material Issue
            </button>
          )
        }
      />

      {onlyLowStock && rows.length > 0 && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{rows.length} site-material records are at or below reorder level and need procurement or stock transfer.</span>
        </div>
      )}

      <DataTable
        data={rows}
        columns={columns}
        title={onlyLowStock ? 'Low Stock Alerts' : 'Site Inventory'}
        exportColumns={[
          { header: 'Code', key: 'code' },
          { header: 'Material', key: 'material' },
          { header: 'Site', key: 'site' },
          { header: 'Opening', key: 'open' },
          { header: 'Received', key: 'recv' },
          { header: 'Issued', key: 'iss' },
          { header: 'Closing', key: 'close' },
          { header: 'Unit', key: 'unit' },
          { header: 'Avg Cost', key: 'avg' },
          { header: 'Value', key: 'val' },
        ]}
        getExportRow={(r) => ({
          code: r.materialCode,
          material: r.materialName,
          site: r.siteName,
          open: r.openingQty,
          recv: r.receivedQty,
          iss: r.issuedQty,
          close: r.closingQty,
          unit: r.unit,
          avg: r.avgUnitCost,
          val: r.stockValue,
        })}
      />

      <Modal
        open={issueModalOpen}
        onClose={() => setIssueModalOpen(false)}
        title="Post Material Issue"
        subtitle="Deducts directly from site store stock ledger with negative-stock protection."
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setIssueModalOpen(false)} className="rounded-md border border-border px-3 py-1.5 text-xs">Cancel</button>
            <button type="submit" form="post-issue-form" className="rounded-md bg-primary px-3.5 py-1.5 text-xs font-semibold text-white dark:text-slate-950">Post Issue</button>
          </>
        }
      >
        <form id="post-issue-form" onSubmit={handleIssuePost} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Site</label>
            <select value={issueForm.siteId} onChange={(e) => setIssueForm((s) => ({ ...s, siteId: e.target.value }))} className="w-full rounded border border-border bg-surface px-2.5 py-2">
              {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Material</label>
            <select value={issueForm.materialId} onChange={(e) => setIssueForm((s) => ({ ...s, materialId: e.target.value }))} className="w-full rounded border border-border bg-surface px-2.5 py-2">
              {materials.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.baseUnit})</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Issue Quantity</label>
            <input type="number" min={0.1} step="0.1" value={issueForm.qty} onChange={(e) => setIssueForm((s) => ({ ...s, qty: Number(e.target.value) }))} className="w-full rounded border border-border bg-surface px-2.5 py-2" />
          </div>
          <div>
            <label className="block font-medium mb-1">Purpose / Remarks</label>
            <textarea rows={2} value={issueForm.remarks} onChange={(e) => setIssueForm((s) => ({ ...s, remarks: e.target.value }))} className="w-full rounded border border-border bg-surface px-2.5 py-2" />
          </div>
        </form>
      </Modal>
    </div>
  );
}
