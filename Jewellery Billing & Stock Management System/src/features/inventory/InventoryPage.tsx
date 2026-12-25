import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Barcode, Gem } from 'lucide-react';
import { db, nextDocNumber, logActivity } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { calculateNetWeightMg, calculateFineWeightMg, gramsToMg } from '@/domain/weights';
import { rupeesToPaise } from '@/domain/pricing';
import { formatINR, formatGrams } from '@/utils/format';
import { createId } from '@/utils/id';
import type { JewelleryItem, MetalType } from '@/types';
import {
  PageHeader,
  Button,
  Badge,
  Modal,
  Label,
  Input,
  Select,
  statusToBadgeTone,
  StatCard,
} from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { BarcodeView } from '@/components/printing/BarcodeView';
import { toast } from 'sonner';

export const InventoryPage: React.FC<{ onlyDamaged?: boolean }> = ({ onlyDamaged = false }) => {
  const { selectedBranchId, activeUserName, activeRoleId } = useUIStore();
  const [metalFilter, setMetalFilter] = useState<'ALL' | MetalType>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [addOpen, setAddOpen] = useState(false);
  const [tagItem, setTagItem] = useState<JewelleryItem | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('cat-gn');
  const [grossG, setGrossG] = useState('15.500');
  const [stoneG, setStoneG] = useState('0.500');
  const [otherG, setOtherG] = useState('0.100');
  const [acqRupees, setAcqRupees] = useState('108000');
  const [tray, setTray] = useState('Tray A-1');

  const items = useLiveQuery(() => db.jewelleryItems.toArray(), [], []);
  const categories = useLiveQuery(() => db.categories.toArray(), [], []);
  const purities = useLiveQuery(() => db.metalPurities.toArray(), [], []);
  const branches = useLiveQuery(() => db.branches.toArray(), [], []);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.shortName])), [branches]);

  const scoped = useMemo(() => {
    return items.filter((i) => {
      if (onlyDamaged && !['DAMAGED', 'QUARANTINED', 'UNDER_REPAIR'].includes(i.status)) return false;
      if (selectedBranchId !== 'ALL' && i.branchId !== selectedBranchId) return false;
      if (metalFilter !== 'ALL' && i.metal !== metalFilter) return false;
      if (!onlyDamaged && statusFilter !== 'ALL' && i.status !== statusFilter) return false;
      return true;
    });
  }, [items, selectedBranchId, metalFilter, statusFilter, onlyDamaged]);

  const goldAvailMg = scoped
    .filter((i) => i.metal === 'GOLD' && i.status === 'AVAILABLE')
    .reduce((s, i) => s + i.netWeightMg, 0);
  const totalAcq = scoped
    .filter((i) => i.status !== 'SOLD' && i.status !== 'ARCHIVED')
    .reduce((s, i) => s + i.acquisitionCostPaise, 0);

  const weightPreview = calculateNetWeightMg(
    gramsToMg(Number(grossG) || 0),
    gramsToMg(Number(stoneG) || 0),
    gramsToMg(Number(otherG) || 0)
  );

  const columns = useMemo<ColumnDef<JewelleryItem>[]>(
    () => [
      {
        header: 'SKU',
        accessorKey: 'sku',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded bg-champagne border border-border flex items-center justify-center shrink-0">
              <Gem className="h-3.5 w-3.5 text-gold" />
            </div>
            <div>
              <div className="font-mono text-xs font-semibold text-primary">{row.original.sku}</div>
              <div className="text-[10px] text-muted-foreground font-mono">{row.original.barcode}</div>
            </div>
          </div>
        ),
      },
      { header: 'Jewellery Name', accessorKey: 'name' },
      {
        header: 'Category',
        id: 'cat',
        cell: ({ row }) => catMap.get(row.original.categoryId)?.name ?? '—',
      },
      { header: 'Purity', accessorKey: 'purityLabel' },
      {
        header: 'Gross (g)',
        accessorKey: 'grossWeightMg',
        cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>(), false)}</span>,
      },
      {
        header: 'Net (g)',
        accessorKey: 'netWeightMg',
        cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatGrams(getValue<number>(), false)}</span>,
      },
      {
        header: 'Acq. Cost',
        accessorKey: 'acquisitionCostPaise',
        cell: ({ getValue }) => <span className="tabular-nums text-muted-foreground">{formatINR(getValue<number>(), false)}</span>,
      },
      {
        header: 'Branch',
        id: 'branch',
        cell: ({ row }) => branchMap.get(row.original.branchId) ?? row.original.branchId,
      },
      {
        header: 'Status',
        accessorKey: 'status',
        cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge>,
      },
      {
        header: 'Tag',
        id: 'tag',
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={(e) => {
              e.stopPropagation();
              setTagItem(row.original);
            }}
            title="Preview Barcode Tag"
          >
            <Barcode className="h-3.5 w-3.5" />
          </Button>
        ),
      },
    ],
    [catMap, branchMap]
  );

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weightPreview.valid) {
      toast.error(weightPreview.error ?? 'Invalid weights.');
      return;
    }
    const cat = categories.find((c) => c.id === categoryId) ?? categories[0];
    const pur = purities.find((p) => p.id === cat.defaultPurityId) ?? purities[1];
    const sku = await nextDocNumber('ITEM', `Poeage-${cat.code}`, 4);
    const barcode = await nextDocNumber('BARCODE', '890', 7);
    const now = new Date().toISOString();
    const targetBranch = selectedBranchId === 'ALL' ? 'br-erode' : selectedBranchId;

    const newItem: JewelleryItem = {
      id: createId(),
      sku,
      barcode: barcode.replace('-', ''),
      name: name.trim(),
      categoryId: cat.id,
      metal: cat.defaultMetal,
      purityId: pur.id,
      purityLabel: `${pur.code} / ${pur.fineness}`,
      fineness: pur.fineness,
      grossWeightMg: gramsToMg(Number(grossG)),
      stoneWeightMg: gramsToMg(Number(stoneG) || 0),
      otherWeightMg: gramsToMg(Number(otherG) || 0),
      netWeightMg: weightPreview.netWeightMg,
      fineWeightMg: calculateFineWeightMg(weightPreview.netWeightMg, pur.fineness),
      isBulk: false,
      quantity: 1,
      stones: [],
      acquisitionCostPaise: rupeesToPaise(Number(acqRupees) || 0),
      pricingMethod: cat.defaultPricingMethod,
      makingChargeMethod: cat.defaultMakingChargeMethod,
      makingChargeValue: cat.defaultMakingChargeValue,
      wastageMethod: cat.defaultWastageMethod,
      wastageValue: cat.defaultWastageValue,
      discountEligible: true,
      taxRatePercent: 3,
      branchId: targetBranch,
      trayLocation: tray,
      stockEntryDate: now,
      status: 'AVAILABLE',
      condition: 'EXCELLENT',
      createdAt: now,
      updatedAt: now,
    };

    await db.transaction('rw', [db.jewelleryItems, db.stockMovements, db.sequences, db.activityLogs], async () => {
      await db.jewelleryItems.add(newItem);
      const movNum = await nextDocNumber('MOVEMENT', 'MOV', 6);
      await db.stockMovements.add({
        id: createId(),
        movementNumber: movNum,
        timestamp: now,
        itemId: newItem.id,
        itemSku: newItem.sku,
        itemName: newItem.name,
        metal: newItem.metal,
        purityLabel: newItem.purityLabel,
        weightMg: newItem.netWeightMg,
        quantity: 1,
        originLocation: 'Manual Stock Entry',
        destinationLocation: tray,
        movementType: 'OPENING_STOCK',
        referenceDoc: sku,
        branchId: targetBranch,
        performedBy: activeUserName,
      });
      await logActivity({
        userName: activeUserName,
        roleId: activeRoleId,
        action: 'CREATE_ITEM',
        module: 'Inventory',
        entityRef: sku,
        branchId: targetBranch,
        updatedSummary: `Added ${newItem.name} (${formatGrams(newItem.netWeightMg)})`,
      });
    });

    setName('');
    setAddOpen(false);
    toast.success(`Item ${sku} registered with barcode.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={onlyDamaged ? 'Damaged & Repair Stock' : 'Jewellery Inventory'}
        subtitle={
          onlyDamaged
            ? 'Business-owned items quarantined, damaged, or under workshop repair.'
            : 'Individually barcoded jewellery articles & bulk silver lots with integer milligram precision.'
        }
        actions={
          !onlyDamaged && (
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add Jewellery Item
            </Button>
          )
        }
      />

      {!onlyDamaged && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <StatCard label="Matching Records" value={String(scoped.length)} tone="primary" />
          <StatCard label="Gold Available (Net Wt)" value={formatGrams(goldAvailMg)} tone="gold" />
          <StatCard label="Active Acquisition Cost" value={formatINR(totalAcq, false)} tone="default" />
        </div>
      )}

      <DataTable
        data={scoped}
        columns={columns}
        searchPlaceholder="Search SKU, barcode or name…"
        exportTitle={onlyDamaged ? 'Damaged & Repair Stock' : 'Jewellery Inventory'}
        exportHeaders={['SKU', 'Barcode', 'Name', 'Metal', 'Purity', 'Gross (g)', 'Net (g)', 'Status']}
        exportRowMapper={(i) => [
          i.sku,
          i.barcode,
          i.name,
          i.metal,
          i.purityLabel,
          formatGrams(i.grossWeightMg, false),
          formatGrams(i.netWeightMg, false),
          i.status,
        ]}
        toolbarExtra={
          <div className="flex items-center gap-2">
            <Select value={metalFilter} onChange={(e) => setMetalFilter(e.target.value as any)} className="h-8 w-28 text-xs">
              <option value="ALL">All Metals</option>
              <option value="GOLD">Gold</option>
              <option value="SILVER">Silver</option>
              <option value="PLATINUM">Platinum</option>
            </Select>
            {!onlyDamaged && (
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 w-32 text-xs">
                <option value="ALL">All Statuses</option>
                <option value="AVAILABLE">Available</option>
                <option value="RESERVED">Reserved</option>
                <option value="SOLD">Sold</option>
                <option value="IN_TRANSIT">In Transit</option>
              </Select>
            )}
          </div>
        }
      />

      {/* Add Jewellery Item Modal */}
      <Modal open={addOpen} onOpenChange={setAddOpen} title="Register New Jewellery Item" size="md">
        <form onSubmit={handleAddItem} className="space-y-3.5">
          <div>
            <Label required>Item Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Traditional Gold Kasumalai" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label required>Category</Label>
              <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Storage / Tray</Label>
              <Input value={tray} onChange={(e) => setTray(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label required>Gross Wt (g)</Label><Input type="number" step="0.001" value={grossG} onChange={(e) => setGrossG(e.target.value)} /></div>
            <div><Label>Stone Wt (g)</Label><Input type="number" step="0.001" value={stoneG} onChange={(e) => setStoneG(e.target.value)} /></div>
            <div><Label>Other Wt (g)</Label><Input type="number" step="0.001" value={otherG} onChange={(e) => setOtherG(e.target.value)} /></div>
          </div>
          <div className="rounded-lg bg-champagne px-3 py-2 text-xs flex justify-between border border-border">
            <span className="text-muted-foreground">Calculated Net Metal Weight</span>
            <span className={weightPreview.valid ? 'font-bold text-primary tabular-nums' : 'text-[var(--poeage-danger)] font-semibold'}>
              {weightPreview.valid ? formatGrams(weightPreview.netWeightMg) : weightPreview.error}
            </span>
          </div>
          <div>
            <Label required>Acquisition Cost (₹)</Label>
            <Input type="number" min="0" value={acqRupees} onChange={(e) => setAcqRupees(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={!weightPreview.valid}>Register &amp; Generate Barcode</Button>
          </div>
        </form>
      </Modal>

      {/* Barcode Tag Preview Modal */}
      <Modal
        open={Boolean(tagItem)}
        onOpenChange={(open) => !open && setTagItem(null)}
        title={`Jewellery Tag Preview — ${tagItem?.sku ?? ''}`}
        description="Internal acquisition cost is never shown on customer-visible jewellery tags."
        size="sm"
      >
        {tagItem && (
          <div className="space-y-4">
            <div className="rounded-lg border-2 border-dashed border-border bg-white text-[#1a1a1a] p-4 text-center space-y-1">
              <div className="font-heading font-bold text-xs tracking-wider uppercase text-[#651D32]">Poeage Jewellery</div>
              <div className="text-[11px] font-semibold truncate">{tagItem.name}</div>
              <div className="flex justify-center py-1">
                <BarcodeView value={tagItem.barcode} height={34} width={1.3} />
              </div>
              <div className="text-[10px] font-medium tabular-nums flex justify-center gap-3">
                <span>{tagItem.purityLabel}</span>
                <span>G: {formatGrams(tagItem.grossWeightMg)}</span>
                <span>N: {formatGrams(tagItem.netWeightMg)}</span>
              </div>
              <div className="text-[9px] text-gray-500 font-mono">{tagItem.sku}</div>
            </div>
            <div className="flex justify-end">
              <Button size="sm" onClick={() => window.print()}>Print Tag</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
