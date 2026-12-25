import { db, type PoeageHospitalDatabase } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import type {
  GoodsReceipt,
  InventoryBatch,
  PharmacyReturn,
  PharmacySale,
  PharmacySaleItem,
  StockMovement,
  StockMovementType,
} from '@/types/models';
import type { RoleCode } from '@/types/permissions';
import { calculateInvoiceLine, calculateInvoiceTotals } from '@/utils/money';
import { logActivity } from './auditService';

export function isBatchExpired(expiryDate: string | undefined, refDateStr = new Date().toISOString().slice(0, 10)): boolean {
  if (!expiryDate) return false;
  return expiryDate < refDateStr;
}

export interface DispenseLineInput {
  itemId: string;
  batchId: string;
  quantity: number;
  discountPaise?: number;
  taxRatePercent?: number;
}

export async function processPharmacySale(
  input: {
    patientId?: string;
    prescriptionId?: string;
    branchId: string;
    paymentMethod: string;
    lines: DispenseLineInput[];
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<PharmacySale> {
  if (input.lines.length === 0) throw new Error('Select at least one medicine line.');
  const now = new Date().toISOString();
  const todayStr = now.slice(0, 10);

  return database.transaction(
    'rw',
    [
      database.inventoryItems,
      database.inventoryBatches,
      database.stockMovements,
      database.prescriptions,
      database.pharmacySales,
      database.referenceCounters,
      database.appSettings,
      database.activityLogs,
    ],
    async () => {
      const saleItems: PharmacySaleItem[] = [];
      const rx = input.prescriptionId ? await database.prescriptions.get(input.prescriptionId) : undefined;

      for (const line of input.lines) {
        if (line.quantity <= 0) throw new Error('Dispense quantity must be greater than zero.');
        const item = await database.inventoryItems.get(line.itemId);
        if (!item) throw new Error('Medicine item not found.');
        const batch = await database.inventoryBatches.get(line.batchId);
        if (!batch || batch.itemId !== item.id) throw new Error('Selected batch is invalid.');
        if (batch.status === 'Expired' || batch.status === 'Quarantined' || isBatchExpired(batch.expiryDate, todayStr)) {
          throw new Error(`Batch ${batch.batchNumber} for ${item.name} is expired or quarantined and cannot be sold.`);
        }
        if (line.quantity > batch.availableQuantity) {
          throw new Error(`Insufficient stock in batch ${batch.batchNumber} (available: ${batch.availableQuantity}).`);
        }
        if (line.quantity > item.availableQuantity) {
          throw new Error(`Insufficient total stock for ${item.name} (available: ${item.availableQuantity}).`);
        }

        const newBatchQty = batch.availableQuantity - line.quantity;
        const newItemQty = item.availableQuantity - line.quantity;

        await database.inventoryBatches.update(batch.id, {
          availableQuantity: newBatchQty,
          status: newBatchQty === 0 ? 'Depleted' : batch.status,
          updatedAt: now,
          updatedBy: actor.name,
          revision: batch.revision + 1,
        });
        await database.inventoryItems.update(item.id, {
          availableQuantity: newItemQty,
          updatedAt: now,
          updatedBy: actor.name,
          revision: item.revision + 1,
        });

        const movement: StockMovement = {
          id: crypto.randomUUID(),
          itemId: item.id,
          batchId: batch.id,
          movementType: 'Pharmacy Sale',
          quantityDelta: -line.quantity,
          balanceAfter: newItemQty,
          unitCostPaise: batch.purchasePricePaise,
          storeLocation: batch.storeLocation,
          reason: `Demo pharmacy sale${rx ? ` for ${rx.referenceNumber}` : ''}`,
          movementDate: todayStr,
          branchId: input.branchId,
          status: 'Posted',
          createdAt: now,
          updatedAt: now,
          createdBy: actor.name,
          updatedBy: actor.name,
          archivedAt: null,
          revision: 1,
        };
        await database.stockMovements.add(movement);

        const calc = calculateInvoiceLine({
          quantity: line.quantity,
          unitPricePaise: batch.sellingPricePaise,
          discountPaise: line.discountPaise ?? 0,
          taxRatePercent: line.taxRatePercent ?? 0,
        });

        saleItems.push({
          id: crypto.randomUUID(),
          itemId: item.id,
          itemName: item.name,
          batchId: batch.id,
          batchNumber: batch.batchNumber,
          quantity: line.quantity,
          returnedQuantity: 0,
          unitPricePaise: batch.sellingPricePaise,
          discountPaise: calc.discountPaise,
          taxRatePercent: line.taxRatePercent ?? 0,
          lineTotalPaise: calc.lineTotalPaise,
        });
      }

      // Update prescription dispensing quantities if linked
      if (rx) {
        const updatedRxItems = rx.items.map((rxi) => {
          const matchedDispense = input.lines
            .filter((l) => l.itemId === rxi.medicineId)
            .reduce((sum, l) => sum + l.quantity, 0);
          const nextDisp = Math.min(rxi.quantity, rxi.dispensedQuantity + matchedDispense);
          return { ...rxi, dispensedQuantity: nextDisp };
        });
        const allDispensed = updatedRxItems.every((i) => i.dispensedQuantity >= i.quantity);
        const anyDispensed = updatedRxItems.some((i) => i.dispensedQuantity > 0);
        await database.prescriptions.update(rx.id, {
          items: updatedRxItems,
          status: allDispensed ? 'Dispensed' : anyDispensed ? 'Partially Dispensed' : rx.status,
          updatedAt: now,
          updatedBy: actor.name,
          revision: rx.revision + 1,
        });
      }

      const totals = calculateInvoiceTotals(
        saleItems.map((si) => ({
          quantity: si.quantity,
          unitPricePaise: si.unitPricePaise,
          discountPaise: si.discountPaise,
          taxRatePercent: si.taxRatePercent,
        }))
      );

      const saleRef = await generateNextReference('pharmacySale', new Date().getFullYear(), database);
      const sale: PharmacySale = {
        id: crypto.randomUUID(),
        referenceNumber: saleRef,
        patientId: input.patientId,
        prescriptionId: input.prescriptionId,
        branchId: input.branchId,
        saleDate: todayStr,
        items: saleItems,
        subtotalPaise: totals.subtotalPaise,
        discountPaise: totals.discountPaise,
        taxPaise: totals.taxPaise,
        netAmountPaise: totals.netAmountPaise,
        paymentMethod: input.paymentMethod,
        status: 'Completed',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.pharmacySales.add(sale);

      await logActivity(
        {
          module: 'Pharmacy',
          action: 'Pharmacy Sale Recorded',
          recordId: sale.id,
          recordReference: sale.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: input.branchId,
          summary: `Dispensed ${sale.items.length} line(s) in ${sale.referenceNumber}.`,
          route: '/pharmacy',
        },
        database
      );

      return sale;
    }
  );
}

export async function processPharmacyReturn(
  input: {
    pharmacySaleId: string;
    reason: string;
    items: Array<{
      saleItemId: string;
      quantityReturned: number;
      disposition: 'Restock' | 'Quarantine';
    }>;
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<PharmacyReturn> {
  const now = new Date().toISOString();
  const todayStr = now.slice(0, 10);

  return database.transaction(
    'rw',
    [
      database.pharmacySales,
      database.pharmacyReturns,
      database.inventoryItems,
      database.inventoryBatches,
      database.stockMovements,
      database.referenceCounters,
      database.appSettings,
      database.activityLogs,
    ],
    async () => {
      const sale = await database.pharmacySales.get(input.pharmacySaleId);
      if (!sale) throw new Error('Pharmacy sale not found.');

      const returnLines: PharmacyReturn['items'] = [];
      let totalRefundPaise = 0;

      const updatedSaleItems = sale.items.map((si) => ({ ...si }));

      for (const req of input.items) {
        if (req.quantityReturned <= 0) continue;
        const si = updatedSaleItems.find((x) => x.id === req.saleItemId);
        if (!si) throw new Error('Sale line not found.');
        const remainingReturnable = si.quantity - si.returnedQuantity;
        if (req.quantityReturned > remainingReturnable) {
          throw new Error(
            `Return quantity (${req.quantityReturned}) exceeds returnable quantity (${remainingReturnable}) for ${si.itemName}.`
          );
        }

        si.returnedQuantity += req.quantityReturned;
        const unitRefund = Math.round(si.lineTotalPaise / si.quantity);
        const refundAmt = unitRefund * req.quantityReturned;
        totalRefundPaise += refundAmt;

        returnLines.push({
          saleItemId: si.id,
          itemId: si.itemId,
          batchId: si.batchId,
          quantityReturned: req.quantityReturned,
          refundAmountPaise: refundAmt,
          disposition: req.disposition,
        });

        const item = await database.inventoryItems.get(si.itemId);
        const batch = await database.inventoryBatches.get(si.batchId);

        if (req.disposition === 'Restock' && item && batch) {
          const nextBatchQty = batch.availableQuantity + req.quantityReturned;
          const nextItemQty = item.availableQuantity + req.quantityReturned;
          await database.inventoryBatches.update(batch.id, {
            availableQuantity: nextBatchQty,
            status: 'Active',
            updatedAt: now,
            updatedBy: actor.name,
            revision: batch.revision + 1,
          });
          await database.inventoryItems.update(item.id, {
            availableQuantity: nextItemQty,
            updatedAt: now,
            updatedBy: actor.name,
            revision: item.revision + 1,
          });
          await database.stockMovements.add({
            id: crypto.randomUUID(),
            itemId: item.id,
            batchId: batch.id,
            movementType: 'Return',
            quantityDelta: req.quantityReturned,
            balanceAfter: nextItemQty,
            unitCostPaise: batch.purchasePricePaise,
            storeLocation: batch.storeLocation,
            referenceId: sale.id,
            reason: `Pharmacy return (Restock): ${input.reason}`,
            movementDate: todayStr,
            branchId: sale.branchId,
            status: 'Posted',
            createdAt: now,
            updatedAt: now,
            createdBy: actor.name,
            updatedBy: actor.name,
            archivedAt: null,
            revision: 1,
          });
        } else if (req.disposition === 'Quarantine' && item && batch) {
          await database.stockMovements.add({
            id: crypto.randomUUID(),
            itemId: item.id,
            batchId: batch.id,
            movementType: 'Return',
            quantityDelta: 0,
            balanceAfter: item.availableQuantity,
            unitCostPaise: batch.purchasePricePaise,
            storeLocation: 'Quarantine Hold',
            referenceId: sale.id,
            reason: `Pharmacy return (Quarantine): ${input.reason}`,
            movementDate: todayStr,
            branchId: sale.branchId,
            status: 'Posted',
            createdAt: now,
            updatedAt: now,
            createdBy: actor.name,
            updatedBy: actor.name,
            archivedAt: null,
            revision: 1,
          });
        }
      }

      if (returnLines.length === 0) throw new Error('Specify at least one return quantity.');

      const allReturned = updatedSaleItems.every((s) => s.returnedQuantity >= s.quantity);
      await database.pharmacySales.update(sale.id, {
        items: updatedSaleItems,
        status: allReturned ? 'Returned' : 'Partially Returned',
        updatedAt: now,
        updatedBy: actor.name,
        revision: sale.revision + 1,
      });

      const retRef = await generateNextReference('pharmacyReturn', new Date().getFullYear(), database);
      const ret: PharmacyReturn = {
        id: crypto.randomUUID(),
        referenceNumber: retRef,
        pharmacySaleId: sale.id,
        branchId: sale.branchId,
        returnDate: todayStr,
        items: returnLines,
        totalRefundPaise,
        reason: input.reason,
        status: 'Processed',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.pharmacyReturns.add(ret);
      return ret;
    }
  );
}

export async function receivePurchaseOrderGoods(
  input: {
    purchaseOrderId: string;
    items: Array<{
      poItemId: string;
      quantityReceived: number;
      batchNumber: string;
      expiryDate?: string;
    }>;
    notes?: string;
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<GoodsReceipt> {
  const now = new Date().toISOString();
  const todayStr = now.slice(0, 10);

  return database.transaction(
    'rw',
    [
      database.purchaseOrders,
      database.goodsReceipts,
      database.inventoryItems,
      database.inventoryBatches,
      database.stockMovements,
      database.supplierBills,
      database.referenceCounters,
      database.appSettings,
      database.activityLogs,
    ],
    async () => {
      const po = await database.purchaseOrders.get(input.purchaseOrderId);
      if (!po) throw new Error('Purchase order not found.');
      if (po.status === 'Cancelled' || po.status === 'Rejected' || po.status === 'Closed') {
        throw new Error(`Cannot receive goods for PO in "${po.status}" status.`);
      }

      const updatedPoItems = po.items.map((it) => ({ ...it }));
      const grnItems: GoodsReceipt['items'] = [];
      let totalReceivedValuePaise = 0;

      for (const req of input.items) {
        if (req.quantityReceived <= 0) continue;
        const poItem = updatedPoItems.find((i) => i.id === req.poItemId);
        if (!poItem) throw new Error('PO line item not found.');
        const remaining = poItem.orderedQty - poItem.receivedQty;
        if (req.quantityReceived > remaining) {
          throw new Error(
            `Receipt quantity (${req.quantityReceived}) exceeds remaining ordered quantity (${remaining}) for ${poItem.itemName}.`
          );
        }

        poItem.receivedQty += req.quantityReceived;
        totalReceivedValuePaise += req.quantityReceived * poItem.unitCostPaise;

        const invItem = await database.inventoryItems.get(poItem.itemId);
        if (invItem) {
          const nextQty = invItem.availableQuantity + req.quantityReceived;
          await database.inventoryItems.update(invItem.id, {
            availableQuantity: nextQty,
            updatedAt: now,
            updatedBy: actor.name,
            revision: invItem.revision + 1,
          });

          const newBatch: InventoryBatch = {
            id: crypto.randomUUID(),
            itemId: invItem.id,
            batchNumber: req.batchNumber,
            supplierId: po.supplierId,
            receivedDate: todayStr,
            expiryDate: req.expiryDate,
            purchasedQuantity: req.quantityReceived,
            availableQuantity: req.quantityReceived,
            purchasePricePaise: poItem.unitCostPaise,
            sellingPricePaise: invItem.sellingPricePaise,
            storeLocation: po.destinationStore,
            branchId: po.branchId,
            status: 'Active',
            createdAt: now,
            updatedAt: now,
            createdBy: actor.name,
            updatedBy: actor.name,
            archivedAt: null,
            revision: 1,
          };
          await database.inventoryBatches.add(newBatch);

          await database.stockMovements.add({
            id: crypto.randomUUID(),
            itemId: invItem.id,
            batchId: newBatch.id,
            movementType: 'Purchase Receipt',
            quantityDelta: req.quantityReceived,
            balanceAfter: nextQty,
            unitCostPaise: poItem.unitCostPaise,
            storeLocation: po.destinationStore,
            referenceId: po.id,
            reason: `Goods receipt against ${po.referenceNumber}`,
            movementDate: todayStr,
            branchId: po.branchId,
            status: 'Posted',
            createdAt: now,
            updatedAt: now,
            createdBy: actor.name,
            updatedBy: actor.name,
            archivedAt: null,
            revision: 1,
          });
        }

        grnItems.push({
          poItemId: poItem.id,
          itemId: poItem.itemId,
          quantityReceived: req.quantityReceived,
          batchNumber: req.batchNumber,
          expiryDate: req.expiryDate,
          unitCostPaise: poItem.unitCostPaise,
        });
      }

      if (grnItems.length === 0) throw new Error('Enter at least one quantity to receive.');

      const fullyReceived = updatedPoItems.every((i) => i.receivedQty >= i.orderedQty);
      await database.purchaseOrders.update(po.id, {
        items: updatedPoItems,
        status: fullyReceived ? 'Received' : 'Partially Received',
        updatedAt: now,
        updatedBy: actor.name,
        revision: po.revision + 1,
      });

      const grnRef = await generateNextReference('goodsReceipt', new Date().getFullYear(), database);
      const grn: GoodsReceipt = {
        id: crypto.randomUUID(),
        referenceNumber: grnRef,
        purchaseOrderId: po.id,
        supplierId: po.supplierId,
        receivedDate: todayStr,
        storeLocation: po.destinationStore,
        items: grnItems,
        notes: input.notes,
        branchId: po.branchId,
        status: 'Recorded',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.goodsReceipts.add(grn);

      const billRef = await generateNextReference('supplierBill', new Date().getFullYear(), database);
      await database.supplierBills.add({
        id: crypto.randomUUID(),
        referenceNumber: billRef,
        supplierId: po.supplierId,
        purchaseOrderId: po.id,
        goodsReceiptId: grn.id,
        billDate: todayStr,
        dueDate: todayStr,
        totalAmountPaise: totalReceivedValuePaise,
        paidAmountPaise: 0,
        branchId: po.branchId,
        status: 'Open',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      });

      await logActivity(
        {
          module: 'Procurement',
          action: 'Goods Receipt Recorded',
          recordId: grn.id,
          recordReference: grn.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: po.branchId,
          summary: `Recorded ${grn.referenceNumber} against ${po.referenceNumber}.`,
          route: '/procurement',
        },
        database
      );

      return grn;
    }
  );
}

export async function recordInventoryMovement(
  input: {
    itemId: string;
    movementType: StockMovementType;
    quantityDelta: number;
    reason: string;
    targetStoreLocation?: string;
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<StockMovement> {
  if (!input.reason.trim()) throw new Error('A movement/adjustment reason is required.');
  if (input.quantityDelta === 0) throw new Error('Quantity change cannot be zero.');
  const now = new Date().toISOString();

  return database.transaction(
    'rw',
    [database.inventoryItems, database.stockMovements, database.activityLogs],
    async () => {
      const item = await database.inventoryItems.get(input.itemId);
      if (!item) throw new Error('Inventory item not found.');

      const nextQty = item.availableQuantity + input.quantityDelta;
      if (nextQty < 0) {
        throw new Error(`Stock cannot become negative (available: ${item.availableQuantity}).`);
      }

      await database.inventoryItems.update(item.id, {
        availableQuantity: nextQty,
        storeLocation: input.targetStoreLocation || item.storeLocation,
        updatedAt: now,
        updatedBy: actor.name,
        revision: item.revision + 1,
      });

      const movement: StockMovement = {
        id: crypto.randomUUID(),
        itemId: item.id,
        movementType: input.movementType,
        quantityDelta: input.quantityDelta,
        balanceAfter: nextQty,
        unitCostPaise: item.purchasePricePaise,
        storeLocation: input.targetStoreLocation || item.storeLocation,
        reason: input.reason,
        movementDate: now.slice(0, 10),
        branchId: item.branchId,
        status: 'Posted',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.stockMovements.add(movement);

      await logActivity(
        {
          module: 'Inventory',
          action: input.movementType,
          recordId: movement.id,
          recordReference: item.sku,
          demoUser: actor.name,
          role: actor.role,
          branchId: item.branchId,
          summary: `${input.movementType} (${input.quantityDelta > 0 ? '+' : ''}${input.quantityDelta}) for ${item.name}.`,
          route: '/inventory',
        },
        database
      );

      return movement;
    }
  );
}
