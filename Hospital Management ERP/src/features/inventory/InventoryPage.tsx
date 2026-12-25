import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowUpDown } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { recordInventoryMovement } from '@/domain/services/pharmacyInventoryService';
import type { InventoryItem, StockMovementType } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR } from '@/utils/money';

export const InventoryPage: React.FC = () => {
  const { selectedBranchId, actor, can } = useAppContext();
  const [tab, setTab] = useState<'items' | 'ledger'>('items');
  const [moveItem, setMoveItem] = useState<InventoryItem | null>(null);
  const [moveType, setMoveType] = useState<StockMovementType>('Department Issue');
  const [qtyDelta, setQtyDelta] = useState(5);
  const [reason, setReason] = useState('Department consumption issue (Demo)');

  const data = useLiveQuery(async () => {
    const [items, movements] = await Promise.all([
      db.inventoryItems.filter((i) => i.kind === 'General').toArray(),
      db.stockMovements.orderBy('movementDate').reverse().limit(100).toArray(),
    ]);
    return { items, movements };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const items = data.items.filter((i) => selectedBranchId === 'all' || i.branchId === selectedBranchId);
  const itemMap = new Map(data.items.map((i) => [i.id, i.name]));

  const handleSubmitMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveItem) return;
    const isOutbound = moveType === 'Department Issue' || moveType === 'Write-off' || moveType === 'Transfer Out';
    const signed = isOutbound ? -Math.abs(qtyDelta) : qtyDelta;
    try {
      await recordInventoryMovement(
        {
          itemId: moveItem.id,
          movementType: moveType,
          quantityDelta: signed,
          reason,
        },
        actor
      );
      toast.success(`Recorded ${moveType} movement for ${moveItem.sku}.`);
      setMoveItem(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Stock movement failed');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="General Hospital Inventory & Stock Ledger"
        description="Non-pharmacy consumables, lab reagents, PPE, and immutable stock movement ledger."
      />

      <div className="flex gap-1 border-b border-border pb-1">
        <button
          type="button"
          onClick={() => setTab('items')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === 'items' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
        >
          Item Catalogue ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('ledger')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === 'ledger' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
        >
          Immutable Stock Ledger ({data.movements.length})
        </button>
      </div>

      {tab === 'items' ? (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 text-left">Item Code</th>
                  <th className="py-2 text-left">Item Name</th>
                  <th className="py-2 text-left">Category</th>
                  <th className="py-2 text-left">Store</th>
                  <th className="py-2 text-right">Available</th>
                  <th className="py-2 text-right">Unit Cost</th>
                  <th className="py-2 text-right">Stock Value</th>
                  <th className="py-2 text-left">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {items.map((it) => (
                  <tr key={it.id}>
                    <td className="py-2 font-mono">{it.sku}</td>
                    <td className="py-2 font-medium">{it.name}</td>
                    <td className="py-2">{it.category}</td>
                    <td className="py-2">{it.storeLocation}</td>
                    <td className="py-2 text-right font-semibold">{it.availableQuantity}</td>
                    <td className="py-2 text-right">{formatINR(it.purchasePricePaise)}</td>
                    <td className="py-2 text-right">{formatINR(it.availableQuantity * it.purchasePricePaise)}</td>
                    <td className="py-2">
                      {can('inventory', 'edit') && (
                        <Button size="sm" variant="outline" onClick={() => setMoveItem(it)}>
                          <ArrowUpDown className="h-3.5 w-3.5" /> Issue / Adjust
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Date</th><th className="py-2 text-left">Type</th><th className="py-2 text-left">Item</th><th className="py-2 text-right">Delta</th><th className="py-2 text-right">Balance After</th><th className="py-2 text-left">Reason</th></tr></thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {data.movements.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2">{m.movementDate}</td>
                    <td className="py-2"><StatusBadge status={m.movementType} /></td>
                    <td className="py-2">{itemMap.get(m.itemId) ?? m.itemId}</td>
                    <td className="py-2 text-right font-semibold">{m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}</td>
                    <td className="py-2 text-right">{m.balanceAfter}</td>
                    <td className="py-2 text-muted-foreground">{m.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Dialog open={Boolean(moveItem)} onOpenChange={(o) => !o && setMoveItem(null)}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Record Stock Movement: {moveItem?.name}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmitMove} className="space-y-3">
            <div>
              <Label>Movement Type</Label>
              <Select value={moveType} onChange={(e) => setMoveType(e.target.value as StockMovementType)}>
                <option value="Department Issue">Department Issue (-)</option>
                <option value="Adjustment">Adjustment (+ / -)</option>
                <option value="Write-off">Write-off (-)</option>
              </Select>
            </div>
            <div>
              <Label required>Quantity</Label>
              <Input type="number" value={qtyDelta} onChange={(e) => setQtyDelta(Number(e.target.value))} required />
            </div>
            <div>
              <Label required>Adjustment / Issue Reason</Label>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} required />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setMoveItem(null)}>Cancel</Button>
              <Button type="submit" size="sm">Post Movement</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
