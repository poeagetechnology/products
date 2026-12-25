import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Pill, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import {
  isBatchExpired,
  processPharmacyReturn,
  processPharmacySale,
} from '@/domain/services/pharmacyInventoryService';
import type { PharmacySale, Prescription } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR } from '@/utils/money';
import { todayIsoDate } from '@/utils/format';

export const PharmacyPage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const today = todayIsoDate();
  const [tab, setTab] = useState<'queue' | 'sales' | 'returns'>('queue');

  const [dispenseRx, setDispenseRx] = useState<Prescription | null>(null);
  const [batchByMed, setBatchByMed] = useState<Record<string, string>>({});
  const [qtyByMed, setQtyByMed] = useState<Record<string, number>>({});

  const [newSaleOpen, setNewSaleOpen] = useState(false);
  const [saleMedId, setSaleMedId] = useState('');
  const [saleBatchId, setSaleBatchId] = useState('');
  const [saleQty, setSaleQty] = useState(1);

  const [returnSale, setReturnSale] = useState<PharmacySale | null>(null);
  const [retQtyMap, setRetQtyMap] = useState<Record<string, number>>({});
  const [retDispMap, setRetDispMap] = useState<Record<string, 'Restock' | 'Quarantine'>>({});
  const [retReason, setRetReason] = useState('Patient return (Demo)');

  const data = useLiveQuery(async () => {
    const [prescriptions, sales, returns, items, batches, patients] = await Promise.all([
      db.prescriptions.toArray(),
      db.pharmacySales.toArray(),
      db.pharmacyReturns.toArray(),
      db.inventoryItems.filter((i) => i.kind === 'Medicine').toArray(),
      db.inventoryBatches.toArray(),
      db.patients.toArray(),
    ]);
    return { prescriptions, sales, returns, items, batches, patients };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p.fullName]));
  const queue = data.prescriptions.filter(
    (r) =>
      (selectedBranchId === 'all' || r.branchId === selectedBranchId) &&
      (r.status === 'Recorded' || r.status === 'Pending Dispensing' || r.status === 'Partially Dispensed')
  );
  const sales = data.sales
    .filter((s) => selectedBranchId === 'all' || s.branchId === selectedBranchId)
    .sort((a, b) => b.saleDate.localeCompare(a.saleDate));

  const validBatchesForMed = (medId: string) =>
    data.batches
      .filter(
        (b) =>
          b.itemId === medId &&
          b.availableQuantity > 0 &&
          b.status === 'Active' &&
          !isBatchExpired(b.expiryDate, today)
      )
      .sort((a, b) => (a.expiryDate ?? '9999').localeCompare(b.expiryDate ?? '9999'));

  const openDispense = (rx: Prescription) => {
    const bMap: Record<string, string> = {};
    const qMap: Record<string, number> = {};
    for (const it of rx.items) {
      const remaining = it.quantity - it.dispensedQuantity;
      if (remaining <= 0) continue;
      const batches = validBatchesForMed(it.medicineId);
      if (batches[0]) bMap[it.medicineId] = batches[0].id;
      qMap[it.medicineId] = remaining;
    }
    setBatchByMed(bMap);
    setQtyByMed(qMap);
    setDispenseRx(rx);
  };

  const handleConfirmDispense = async () => {
    if (!dispenseRx) return;
    const lines = dispenseRx.items
      .filter((it) => (qtyByMed[it.medicineId] ?? 0) > 0 && batchByMed[it.medicineId])
      .map((it) => ({
        itemId: it.medicineId,
        batchId: batchByMed[it.medicineId],
        quantity: qtyByMed[it.medicineId],
      }));
    if (lines.length === 0) return toast.error('Select valid non-expired batch and quantity.');
    try {
      const sale = await processPharmacySale(
        {
          patientId: dispenseRx.patientId,
          prescriptionId: dispenseRx.id,
          branchId: dispenseRx.branchId ?? effectiveBranchId,
          paymentMethod: 'Cash',
          lines,
        },
        actor
      );
      toast.success(`Dispensed ${sale.referenceNumber} and updated batch stock.`);
      setDispenseRx(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Dispense failed');
    }
  };

  const handleQuickSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saleMedId || !saleBatchId) return toast.error('Select medicine and non-expired batch.');
    try {
      const sale = await processPharmacySale(
        {
          branchId: effectiveBranchId,
          paymentMethod: 'Cash',
          lines: [{ itemId: saleMedId, batchId: saleBatchId, quantity: saleQty }],
        },
        actor
      );
      toast.success(`Recorded demo pharmacy sale ${sale.referenceNumber}`);
      setNewSaleOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sale failed');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Pharmacy Dispensing & Sales (Demo)"
        description="Batch-level stock deduction with earliest-expiry suggestion, expired-batch blocking, prescription fulfilment, and controlled returns."
        actions={
          can('pharmacy', 'create') && (
            <Button size="sm" onClick={() => setNewSaleOpen(true)}>
              <Pill className="h-4 w-4" /> New Demo Sale
            </Button>
          )
        }
      />

      <div className="flex gap-1 border-b border-border pb-1">
        {(
          [
            ['queue', `Prescription Queue (${queue.length})`],
            ['sales', `Pharmacy Sales (${sales.length})`],
            ['returns', `Returns (${data.returns.length})`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              tab === k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-surface'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'queue' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Rx #</th><th className="py-2 text-left">Patient</th><th className="py-2 text-left">Items</th><th className="py-2 text-left">Status</th><th className="py-2 text-left">Action</th></tr></thead>
              <tbody className="divide-y divide-border/60">
                {queue.map((rx) => (
                  <tr key={rx.id}>
                    <td className="py-2 font-mono">{rx.referenceNumber}</td>
                    <td className="py-2 font-medium">{patientMap.get(rx.patientId) ?? rx.patientId}</td>
                    <td className="py-2">{rx.items.map((i) => `${i.medicineName} (${i.dispensedQuantity}/${i.quantity})`).join(', ')}</td>
                    <td className="py-2"><StatusBadge status={rx.status} /></td>
                    <td className="py-2">
                      {can('pharmacy', 'approve') && (
                        <Button size="sm" onClick={() => openDispense(rx)}>Dispense</Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'sales' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Sale #</th><th className="py-2 text-left">Date</th><th className="py-2 text-left">Patient</th><th className="py-2 text-right">Net</th><th className="py-2 text-left">Status</th><th className="py-2 text-left">Return</th></tr></thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 font-mono">{s.referenceNumber}</td>
                    <td className="py-2">{s.saleDate}</td>
                    <td className="py-2">{s.patientId ? patientMap.get(s.patientId) : 'Walk-in Demo'}</td>
                    <td className="py-2 text-right font-semibold">{formatINR(s.netAmountPaise)}</td>
                    <td className="py-2"><StatusBadge status={s.status} /></td>
                    <td className="py-2">
                      {s.status !== 'Returned' && can('pharmacy', 'edit') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setReturnSale(s);
                            setRetQtyMap({});
                            const d: Record<string, 'Restock' | 'Quarantine'> = {};
                            s.items.forEach((it) => (d[it.id] = 'Restock'));
                            setRetDispMap(d);
                          }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Return
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'returns' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Return #</th><th className="py-2 text-left">Date</th><th className="py-2 text-right">Refund</th><th className="py-2 text-left">Reason</th><th className="py-2 text-left">Status</th></tr></thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {data.returns.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 font-mono">{r.referenceNumber}</td>
                    <td className="py-2">{r.returnDate}</td>
                    <td className="py-2 text-right font-semibold">{formatINR(r.totalRefundPaise)}</td>
                    <td className="py-2">{r.reason}</td>
                    <td className="py-2"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Dispense Rx Modal */}
      <Dialog open={Boolean(dispenseRx)} onOpenChange={(o) => !o && setDispenseRx(null)}>
        <DialogContent size="lg">
          <DialogHeader><DialogTitle>Fulfil Prescription: {dispenseRx?.referenceNumber}</DialogTitle></DialogHeader>
          {dispenseRx && (
            <div className="space-y-3 text-xs">
              {dispenseRx.items.map((it) => {
                const rem = it.quantity - it.dispensedQuantity;
                const batches = validBatchesForMed(it.medicineId);
                return (
                  <div key={it.id} className="rounded-lg border border-border p-3 grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                    <div>
                      <p className="font-semibold">{it.medicineName}</p>
                      <p className="text-muted-foreground">Remaining: {rem} of {it.quantity}</p>
                    </div>
                    <div>
                      <Label>Active Non-Expired Batch (FEFO)</Label>
                      <Select
                        value={batchByMed[it.medicineId] ?? ''}
                        onChange={(e) => setBatchByMed((p) => ({ ...p, [it.medicineId]: e.target.value }))}
                      >
                        <option value="">Select batch...</option>
                        {batches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.batchNumber} (Exp {b.expiryDate}, Avail {b.availableQuantity})
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <Label>Dispense Qty</Label>
                      <Input
                        type="number"
                        min={0}
                        max={rem}
                        value={qtyByMed[it.medicineId] ?? 0}
                        onChange={(e) => setQtyByMed((p) => ({ ...p, [it.medicineId]: Number(e.target.value) }))}
                      />
                    </div>
                  </div>
                );
              })}
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setDispenseRx(null)}>Cancel</Button>
                <Button size="sm" onClick={handleConfirmDispense}>Confirm Dispensing & Deduct Stock</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* New Quick Sale Modal */}
      <Dialog open={newSaleOpen} onOpenChange={setNewSaleOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>New Demo Pharmacy Sale</DialogTitle></DialogHeader>
          <form onSubmit={handleQuickSale} className="space-y-3">
            <div>
              <Label required>Fictional Medicine</Label>
              <Select value={saleMedId} onChange={(e) => { setSaleMedId(e.target.value); setSaleBatchId(''); }} required>
                <option value="">Select medicine...</option>
                {data.items.map((m) => <option key={m.id} value={m.id}>{m.name} (Avail: {m.availableQuantity})</option>)}
              </Select>
            </div>
            <div>
              <Label required>Non-Expired Batch</Label>
              <Select value={saleBatchId} onChange={(e) => setSaleBatchId(e.target.value)} required>
                <option value="">Select batch...</option>
                {validBatchesForMed(saleMedId).map((b) => (
                  <option key={b.id} value={b.id}>{b.batchNumber} — Exp {b.expiryDate} (Avail: {b.availableQuantity})</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Quantity</Label>
              <Input type="number" min={1} value={saleQty} onChange={(e) => setSaleQty(Number(e.target.value))} required />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewSaleOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Complete Sale</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Return Modal */}
      <Dialog open={Boolean(returnSale)} onOpenChange={(o) => !o && setReturnSale(null)}>
        <DialogContent size="md">
          <DialogHeader><DialogTitle>Process Return: {returnSale?.referenceNumber}</DialogTitle></DialogHeader>
          {returnSale && (
            <div className="space-y-3 text-xs">
              {returnSale.items.map((si) => {
                const maxRet = si.quantity - si.returnedQuantity;
                return (
                  <div key={si.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2 border border-border rounded p-2.5 items-end">
                    <div>
                      <p className="font-semibold">{si.itemName}</p>
                      <p className="text-muted-foreground">Sold: {si.quantity} • Returnable: {maxRet}</p>
                    </div>
                    <div>
                      <Label>Return Qty</Label>
                      <Input
                        type="number"
                        min={0}
                        max={maxRet}
                        value={retQtyMap[si.id] ?? 0}
                        onChange={(e) => setRetQtyMap((p) => ({ ...p, [si.id]: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label>Disposition Decision</Label>
                      <Select
                        value={retDispMap[si.id] ?? 'Restock'}
                        onChange={(e) => setRetDispMap((p) => ({ ...p, [si.id]: e.target.value as 'Restock' | 'Quarantine' }))}
                      >
                        <option value="Restock">Restock to Batch</option>
                        <option value="Quarantine">Quarantine Hold</option>
                      </Select>
                    </div>
                  </div>
                );
              })}
              <div><Label>Return Reason</Label><Input value={retReason} onChange={(e) => setRetReason(e.target.value)} /></div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setReturnSale(null)}>Cancel</Button>
                <Button
                  size="sm"
                  onClick={async () => {
                    try {
                      const items = returnSale.items
                        .filter((si) => (retQtyMap[si.id] ?? 0) > 0)
                        .map((si) => ({
                          saleItemId: si.id,
                          quantityReturned: retQtyMap[si.id],
                          disposition: retDispMap[si.id] ?? 'Restock',
                        }));
                      const ret = await processPharmacyReturn(
                        { pharmacySaleId: returnSale.id, reason: retReason, items },
                        actor
                      );
                      toast.success(`Processed return ${ret.referenceNumber}`);
                      setReturnSale(null);
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Return failed');
                    }
                  }}
                >
                  Process Return
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
