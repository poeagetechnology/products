import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { PackageCheck, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import { useAppContext } from '@/hooks/useAppContext';
import { receivePurchaseOrderGoods } from '@/domain/services/pharmacyInventoryService';
import type { PurchaseOrder } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR } from '@/utils/money';

export const ProcurementPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();

  const [newOpen, setNewOpen] = useState(searchParams.get('action') === 'new');
  const [supplierId, setSupplierId] = useState('');
  const [itemId, setItemId] = useState('');
  const [orderQty, setOrderQty] = useState(50);

  const [grnPo, setGrnPo] = useState<PurchaseOrder | null>(null);
  const [grnQtyMap, setGrnQtyMap] = useState<Record<string, number>>({});
  const [grnBatch, setGrnBatch] = useState('GRN-BATCH-01');

  const data = useLiveQuery(async () => {
    const [pos, suppliers, items] = await Promise.all([
      db.purchaseOrders.toArray(),
      db.suppliers.toArray(),
      db.inventoryItems.toArray(),
    ]);
    return { pos, suppliers, items };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const supMap = new Map(data.suppliers.map((s) => [s.id, s.name]));
  const rows = data.pos
    .filter((p) => selectedBranchId === 'all' || p.branchId === selectedBranchId)
    .sort((a, b) => b.orderDate.localeCompare(a.orderDate));

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    const item = data.items.find((i) => i.id === itemId);
    if (!supplierId || !item) return;
    const now = new Date().toISOString();
    const ref = await generateNextReference('purchaseOrder');
    const po: PurchaseOrder = {
      id: crypto.randomUUID(),
      referenceNumber: ref,
      supplierId,
      destinationStore: item.storeLocation,
      orderDate: now.slice(0, 10),
      expectedDeliveryDate: now.slice(0, 10),
      items: [
        {
          id: crypto.randomUUID(),
          itemId: item.id,
          itemName: item.name,
          orderedQty: orderQty,
          receivedQty: 0,
          unitCostPaise: item.purchasePricePaise,
          discountPaise: 0,
          taxRatePercent: 0,
        },
      ],
      additionalChargesPaise: 0,
      totalAmountPaise: orderQty * item.purchasePricePaise,
      branchId: effectiveBranchId,
      status: 'Ordered',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    };
    await db.purchaseOrders.add(po);
    toast.success(`Created purchase order ${ref}`);
    setNewOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Procurement & Purchase Orders"
        description="Purchase orders do not increase stock until Goods Receipt Notes (GRN) are recorded."
        actions={
          can('procurement', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New Purchase Order
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">PO #</th><th className="py-2 text-left">Supplier</th><th className="py-2 text-left">Store</th><th className="py-2 text-left">Date</th><th className="py-2 text-right">Total</th><th className="py-2 text-left">Status</th><th className="py-2 text-left">Actions</th></tr></thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {rows.map((po) => (
                <tr key={po.id}>
                  <td className="py-2 font-mono font-semibold">{po.referenceNumber}</td>
                  <td className="py-2">{supMap.get(po.supplierId) ?? po.supplierId}</td>
                  <td className="py-2">{po.destinationStore}</td>
                  <td className="py-2">{po.orderDate}</td>
                  <td className="py-2 text-right font-semibold">{formatINR(po.totalAmountPaise)}</td>
                  <td className="py-2"><StatusBadge status={po.status} /></td>
                  <td className="py-2 flex gap-1">
                    {po.status !== 'Received' && po.status !== 'Cancelled' && can('procurement', 'edit') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setGrnPo(po);
                          const m: Record<string, number> = {};
                          po.items.forEach((i) => (m[i.id] = i.orderedQty - i.receivedQty));
                          setGrnQtyMap(m);
                        }}
                      >
                        <PackageCheck className="h-3.5 w-3.5" /> Receive Goods
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Create Purchase Order</DialogTitle></DialogHeader>
          <form onSubmit={handleCreatePo} className="space-y-3">
            <div>
              <Label required>Supplier</Label>
              <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
                <option value="">Select supplier...</option>
                {data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <div>
              <Label required>Inventory Item</Label>
              <Select value={itemId} onChange={(e) => setItemId(e.target.value)} required>
                <option value="">Select item...</option>
                {data.items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>)}
              </Select>
            </div>
            <div><Label required>Quantity</Label><Input type="number" min={1} value={orderQty} onChange={(e) => setOrderQty(Number(e.target.value))} required /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Create PO</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(grnPo)} onOpenChange={(o) => !o && setGrnPo(null)}>
        <DialogContent size="md">
          <DialogHeader><DialogTitle>Record Goods Receipt: {grnPo?.referenceNumber}</DialogTitle></DialogHeader>
          {grnPo && (
            <div className="space-y-3 text-xs">
              {grnPo.items.map((it) => {
                const rem = it.orderedQty - it.receivedQty;
                return (
                  <div key={it.id} className="flex items-center justify-between gap-3 border border-border rounded p-2.5">
                    <div>
                      <p className="font-semibold">{it.itemName}</p>
                      <p className="text-muted-foreground">Ordered: {it.orderedQty} • Remaining: {rem}</p>
                    </div>
                    <Input
                      type="number"
                      min={0}
                      max={rem}
                      className="w-24"
                      value={grnQtyMap[it.id] ?? 0}
                      onChange={(e) => setGrnQtyMap((p) => ({ ...p, [it.id]: Number(e.target.value) }))}
                    />
                  </div>
                );
              })}
              <div><Label>Batch Number</Label><Input value={grnBatch} onChange={(e) => setGrnBatch(e.target.value)} /></div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setGrnPo(null)}>Cancel</Button>
                <Button
                  size="sm"
                  onClick={async () => {
                    try {
                      const grn = await receivePurchaseOrderGoods(
                        {
                          purchaseOrderId: grnPo.id,
                          items: grnPo.items
                            .filter((i) => (grnQtyMap[i.id] ?? 0) > 0)
                            .map((i) => ({
                              poItemId: i.id,
                              quantityReceived: grnQtyMap[i.id],
                              batchNumber: grnBatch,
                            })),
                        },
                        actor
                      );
                      toast.success(`Recorded ${grn.referenceNumber} and updated stock.`);
                      setGrnPo(null);
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Receipt failed');
                    }
                  }}
                >
                  Confirm Goods Receipt
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
