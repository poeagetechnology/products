import { db, logActivity, nextRef } from '@/database/db';
import {
  calculateBatchYield,
  calculateCartTotals,
  calculateWastageCost,
} from '@/domain/calculations/bakeryMath';
import type {
  InventoryBatch,
  PaymentMethod,
  Sale,
  SaleItem,
  SalePaymentSplit,
  UnitCode,
  WastageRecord,
} from '@/types/models';
import { daysFromNowIso, generateId, roundMoney } from '@/utils/format';

export interface CompleteSaleInput {
  branchId: string;
  customerId?: string;
  customerName: string;
  cashierName: string;
  items: {
    productId: string;
    variantId?: string;
    productName: string;
    sku: string;
    unit: UnitCode;
    quantity: number;
    unitPrice: number;
    unitCost: number;
    discountAmount: number;
    taxRate: number;
  }[];
  billDiscount: number;
  paymentSplits: SalePaymentSplit[];
  notes?: string;
}

export async function completePosSale(input: CompleteSaleInput): Promise<Sale> {
  if (input.items.length === 0) {
    throw new Error('Cannot complete an empty bill. Add at least one product.');
  }

  const totals = calculateCartTotals(input.items, input.billDiscount);
  const amountPaid = roundMoney(input.paymentSplits.reduce((s, p) => s + Math.max(0, p.amount), 0));
  const outstandingBalance = roundMoney(Math.max(0, totals.finalTotal - amountPaid));
  const primaryMethod: PaymentMethod = input.paymentSplits[0]?.method ?? 'Cash — Demo';

  const saleNumber = await nextRef('POS', 'POS', true, 5);
  const invoiceNumber = await nextRef('INV', 'INV', true, 5);
  const receiptNumber = await nextRef('RCT', 'RCT', true, 5);
  const saleId = generateId();
  const invoiceId = generateId();
  const now = new Date().toISOString();

  let saleRecord!: Sale;

  await db.transaction(
    'rw',
    [
      db.inventoryBatches,
      db.stockMovements,
      db.sales,
      db.invoices,
      db.payments,
      db.customers,
      db.loyaltyTransactions,
      db.cashierSessions,
      db.activityLogs,
    ],
    async () => {
      const saleItems: SaleItem[] = [];

      // Validate and deduct finished product stock (FEFO - earliest expiry first, excluding expired/quarantined)
      for (const item of input.items) {
        const eligibleBatches = (
          await db.inventoryBatches
            .where({ itemType: 'finished', itemId: item.productId, branchId: input.branchId })
            .toArray()
        )
          .filter(
            (b) =>
              b.availableQty > 0 &&
              b.status !== 'Recorded Expired' &&
              b.status !== 'Quarantined' &&
              b.status !== 'Written Off'
          )
          .sort((a, b) => (a.expiryDate ?? '9999').localeCompare(b.expiryDate ?? '9999'));

        const totalEligible = eligibleBatches.reduce((sum, b) => sum + b.availableQty, 0);
        if (totalEligible < item.quantity) {
          throw new Error(
            `Insufficient sellable stock for ${item.productName} (${totalEligible} ${item.unit} available, ${item.quantity} requested).`
          );
        }

        let remaining = item.quantity;
        let firstBatchNum: string | undefined;

        for (const batch of eligibleBatches) {
          if (remaining <= 0) break;
          const take = Math.min(batch.availableQty, remaining);
          if (!firstBatchNum) firstBatchNum = batch.batchNumber;
          const newQty = roundMoney(batch.availableQty - take);
          await db.inventoryBatches.update(batch.id, {
            availableQty: newQty,
            status: newQty <= 0 ? 'Depleted' : batch.status,
          });
          await db.stockMovements.add({
            id: generateId(),
            movementRef: `MOV-${Date.now()}-${Math.floor(Math.random() * 999)}`,
            itemType: 'finished',
            itemId: item.productId,
            itemName: item.productName,
            batchNumber: batch.batchNumber,
            branchId: input.branchId,
            type: 'Retail Sale',
            quantity: -take,
            unit: item.unit,
            unitCost: batch.unitCost,
            sourceRef: saleNumber,
            userName: input.cashierName,
            reason: 'Confirmed POS retail checkout',
            date: now,
          });
          remaining = roundMoney(remaining - take);
        }

        const gross = roundMoney(item.quantity * item.unitPrice);
        const net = roundMoney(gross - item.discountAmount);
        const tax = roundMoney(net * (item.taxRate / 100));

        saleItems.push({
          ...item,
          taxAmount: tax,
          lineTotal: roundMoney(net + tax),
          batchNumber: firstBatchNum,
        });
      }

      saleRecord = {
        id: saleId,
        saleNumber,
        invoiceId,
        invoiceNumber,
        branchId: input.branchId,
        saleType: 'Retail',
        customerId: input.customerId,
        customerName: input.customerName || 'Walk-in Customer',
        cashierName: input.cashierName,
        date: now,
        items: saleItems,
        subtotal: totals.subtotal,
        discountAmount: totals.totalDiscount,
        taxAmount: totals.taxAmount,
        roundingAdjustment: totals.roundingAdjustment,
        totalAmount: totals.finalTotal,
        amountPaid,
        outstandingBalance,
        paymentMethod: primaryMethod,
        paymentSplits: input.paymentSplits,
        status: outstandingBalance > 0 ? 'Partially Paid' : 'Completed',
        notes: input.notes,
      };

      await db.sales.add(saleRecord);

      await db.invoices.add({
        id: invoiceId,
        invoiceNumber,
        saleId,
        branchId: input.branchId,
        customerId: input.customerId,
        customerName: saleRecord.customerName,
        saleType: 'Retail',
        date: now,
        dueDate: now,
        subtotal: totals.subtotal,
        discount: totals.totalDiscount,
        tax: totals.taxAmount,
        totalAmount: totals.finalTotal,
        amountPaid,
        creditAmount: 0,
        outstandingBalance,
        status: outstandingBalance > 0 ? 'Partially Paid' : 'Paid',
      });

      if (amountPaid > 0) {
        await db.payments.add({
          id: generateId(),
          paymentRef: receiptNumber,
          invoiceId,
          invoiceNumber,
          customerId: input.customerId,
          customerName: saleRecord.customerName,
          branchId: input.branchId,
          date: now,
          amount: amountPaid,
          method: primaryMethod,
          type: 'Invoice Payment',
          reference: `SIM-POS-${saleNumber}`,
          recordedBy: input.cashierName,
        });
      }

      // Update cash counter session if cash portion present
      const cashPortion = input.paymentSplits
        .filter((s) => s.method === 'Cash — Demo')
        .reduce((a, b) => a + b.amount, 0);
      if (cashPortion > 0) {
        const openSession = await db.cashierSessions
          .where({ branchId: input.branchId, status: 'Open' })
          .first();
        if (openSession) {
          const nextCashSales = roundMoney(openSession.cashSales + cashPortion);
          await db.cashierSessions.update(openSession.id, {
            cashSales: nextCashSales,
            expectedClosingCash: roundMoney(
              openSession.openingBalance + nextCashSales - openSession.cashRefunds - openSession.cashExpenses
            ),
          });
        }
      }

      // Customer stats & loyalty
      if (input.customerId) {
        const cust = await db.customers.get(input.customerId);
        if (cust) {
          const ptsEarned = Math.floor(totals.finalTotal / 100) * 5;
          await db.customers.update(cust.id, {
            totalSpent: roundMoney(cust.totalSpent + totals.finalTotal),
            ordersCount: cust.ordersCount + 1,
            outstandingBalance: roundMoney(cust.outstandingBalance + outstandingBalance),
            loyaltyPoints: cust.loyaltyPoints + ptsEarned,
          });
          if (ptsEarned > 0) {
            await db.loyaltyTransactions.add({
              id: generateId(),
              customerId: cust.id,
              date: now,
              type: 'Earned',
              points: ptsEarned,
              sourceRef: saleNumber,
              notes: 'Earned from confirmed retail POS sale',
            });
          }
        }
      }

      await db.activityLogs.add({
        id: generateId(),
        timestamp: now,
        branchId: input.branchId,
        module: 'POS Billing',
        action: 'Completed Sale',
        recordRef: saleNumber,
        userName: input.cashierName,
        description: `POS sale ${saleNumber} completed (${saleItems.length} items, ₹${totals.finalTotal}).`,
      });
    }
  );

  return saleRecord;
}

export async function receiveProductionBatchToStock(params: {
  batchId: string;
  actualOutput: number;
  acceptableOutput: number;
  reviewerName: string;
  reviewNotes?: string;
}): Promise<void> {
  const now = new Date().toISOString();

  await db.transaction(
    'rw',
    [db.productionBatches, db.productionOrders, db.products, db.inventoryBatches, db.stockMovements, db.activityLogs],
    async () => {
      const batch = await db.productionBatches.get(params.batchId);
      if (!batch) throw new Error('Production batch not found.');
      if (batch.stockReceived) throw new Error(`Batch ${batch.batchNumber} has already been received into stock.`);

      const yieldCalc = calculateBatchYield(batch.plannedQty, params.actualOutput, params.acceptableOutput);
      const product = await db.products.get(batch.productId);
      const unit: UnitCode = product?.unit ?? 'pcs';
      const unitCost =
        yieldCalc.acceptableOutput > 0 ? roundMoney(batch.totalCost / yieldCalc.acceptableOutput) : batch.actualUnitCost;

      await db.productionBatches.update(batch.id, {
        actualOutput: params.actualOutput,
        acceptableOutput: yieldCalc.acceptableOutput,
        rejectedQty: yieldCalc.rejectedQty,
        yieldPercent: yieldCalc.yieldPercent,
        actualUnitCost: unitCost,
        stockReceived: true,
        status: 'Stock Received',
        reviewerName: params.reviewerName,
        reviewNotes: params.reviewNotes ?? 'Approved for demonstration finished stock.',
        reviewedAt: now,
      });

      await db.productionOrders.update(batch.productionOrderId, {
        recordedOutput: params.actualOutput,
        acceptableOutput: yieldCalc.acceptableOutput,
        rejectedQty: yieldCalc.rejectedQty,
        status: 'Finished Stock Received',
        updatedAt: now,
      });

      if (yieldCalc.acceptableOutput > 0) {
        const invBatch: InventoryBatch = {
          id: generateId(),
          batchNumber: batch.batchNumber,
          itemType: 'finished',
          itemId: batch.productId,
          itemName: batch.productName,
          skuOrCode: product?.sku ?? 'SKU',
          branchId: batch.branchId,
          sourceRef: batch.orderNumber,
          receivedDate: now,
          productionDate: now,
          expiryDate: daysFromNowIso(product?.shelfLifeDays ?? 3),
          originalQty: yieldCalc.acceptableOutput,
          availableQty: yieldCalc.acceptableOutput,
          reservedQty: 0,
          unit,
          unitCost,
          status: 'Available',
        };
        await db.inventoryBatches.add(invBatch);

        await db.stockMovements.add({
          id: generateId(),
          movementRef: `MOV-${Date.now()}`,
          itemType: 'finished',
          itemId: batch.productId,
          itemName: batch.productName,
          batchNumber: batch.batchNumber,
          branchId: batch.branchId,
          type: 'Finished Production Receipt',
          quantity: yieldCalc.acceptableOutput,
          unit,
          unitCost,
          sourceRef: batch.batchNumber,
          userName: params.reviewerName,
          reason: 'Batch receipt from central kitchen production',
          date: now,
        });
      }

      await db.activityLogs.add({
        id: generateId(),
        timestamp: now,
        branchId: batch.branchId,
        module: 'Production',
        action: 'Batch Received',
        recordRef: batch.batchNumber,
        userName: params.reviewerName,
        description: `Received ${yieldCalc.acceptableOutput} ${unit} of ${batch.productName} (Yield: ${yieldCalc.yieldPercent}%).`,
      });
    }
  );
}

export async function recordWastageAtomic(input: {
  branchId: string;
  itemType: 'finished' | 'ingredient' | 'packaging';
  itemId: string;
  itemName: string;
  category: WastageRecord['category'];
  quantity: number;
  unit: UnitCode;
  unitCost: number;
  reason: string;
  recordedBy: string;
  deductStock: boolean;
}): Promise<WastageRecord> {
  const num = await nextRef('WST', 'WST', true, 5);
  const totalCost = calculateWastageCost(input.quantity, input.unitCost);
  const now = new Date().toISOString();

  const record: WastageRecord = {
    id: generateId(),
    wastageNumber: num,
    branchId: input.branchId,
    itemType: input.itemType,
    itemId: input.itemId,
    itemName: input.itemName,
    category: input.category,
    quantity: input.quantity,
    unit: input.unit,
    unitCost: input.unitCost,
    totalCost,
    reason: input.reason,
    date: now,
    recordedBy: input.recordedBy,
    approvalStatus: 'Approved',
    stockDeducted: input.deductStock,
  };

  await db.transaction(
    'rw',
    [db.wastageRecords, db.ingredients, db.packaging, db.inventoryBatches, db.stockMovements, db.activityLogs],
    async () => {
      await db.wastageRecords.add(record);
      if (input.deductStock) {
        if (input.itemType === 'ingredient') {
          const ing = await db.ingredients.get(input.itemId);
          if (ing) {
            await db.ingredients.update(ing.id, {
              availableQty: Math.max(0, roundMoney(ing.availableQty - input.quantity)),
              updatedAt: now,
            });
          }
        } else if (input.itemType === 'packaging') {
          const pkg = await db.packaging.get(input.itemId);
          if (pkg) {
            await db.packaging.update(pkg.id, {
              availableQty: Math.max(0, roundMoney(pkg.availableQty - input.quantity)),
            });
          }
        } else {
          const batch = await db.inventoryBatches
            .where({ itemType: 'finished', itemId: input.itemId, branchId: input.branchId })
            .filter((b) => b.availableQty > 0)
            .first();
          if (batch) {
            const nextQty = Math.max(0, roundMoney(batch.availableQty - input.quantity));
            await db.inventoryBatches.update(batch.id, {
              availableQty: nextQty,
              status: nextQty === 0 ? 'Depleted' : batch.status,
            });
          }
        }
        await db.stockMovements.add({
          id: generateId(),
          movementRef: `MOV-WST-${Date.now()}`,
          itemType: input.itemType,
          itemId: input.itemId,
          itemName: input.itemName,
          branchId: input.branchId,
          type: 'Wastage',
          quantity: -input.quantity,
          unit: input.unit,
          unitCost: input.unitCost,
          sourceRef: num,
          userName: input.recordedBy,
          reason: input.reason,
          date: now,
        });
      }
      await db.activityLogs.add({
        id: generateId(),
        timestamp: now,
        branchId: input.branchId,
        module: 'Wastage',
        action: 'Recorded Wastage',
        recordRef: num,
        userName: input.recordedBy,
        description: `Logged ${input.quantity} ${input.unit} wastage for ${input.itemName} (₹${totalCost}).`,
      });
    }
  );

  return record;
}

export async function receivePurchaseOrderGoods(params: {
  poId: string;
  userName: string;
}): Promise<void> {
  const grnNumber = await nextRef('GRN', 'GRN', true, 5);
  const now = new Date().toISOString();

  await db.transaction(
    'rw',
    [db.purchaseOrders, db.goodsReceipts, db.ingredients, db.inventoryBatches, db.stockMovements, db.suppliers, db.activityLogs],
    async () => {
      const po = await db.purchaseOrders.get(params.poId);
      if (!po) throw new Error('Purchase order not found.');
      if (po.status === 'Received' || po.status === 'Cancelled') {
        throw new Error(`Cannot receive goods for PO in '${po.status}' status.`);
      }

      const grnItems = [];
      for (const item of po.items) {
        const remaining = Math.max(0, item.orderedQty - item.receivedQty);
        if (remaining <= 0) continue;

        const batchNumber = `RAW-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
        grnItems.push({
          itemType: item.itemType,
          itemId: item.itemId,
          itemName: item.itemName,
          receivedQty: remaining,
          acceptedQty: remaining,
          rejectedQty: 0,
          unit: item.unit,
          unitCost: item.unitCost,
          batchNumber,
          expiryDate: daysFromNowIso(90),
        });

        item.receivedQty = item.orderedQty;

        if (item.itemType === 'ingredient') {
          const ing = await db.ingredients.get(item.itemId);
          if (ing) {
            await db.ingredients.update(ing.id, {
              availableQty: roundMoney(ing.availableQty + remaining),
              updatedAt: now,
            });
          }
        }

        await db.inventoryBatches.add({
          id: generateId(),
          batchNumber,
          itemType: item.itemType,
          itemId: item.itemId,
          itemName: item.itemName,
          skuOrCode: po.poNumber,
          branchId: po.branchId,
          sourceRef: grnNumber,
          receivedDate: now,
          expiryDate: daysFromNowIso(90),
          originalQty: remaining,
          availableQty: remaining,
          reservedQty: 0,
          unit: item.unit,
          unitCost: item.unitCost,
          status: 'Available',
        });

        await db.stockMovements.add({
          id: generateId(),
          movementRef: `MOV-GRN-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          itemType: item.itemType,
          itemId: item.itemId,
          itemName: item.itemName,
          batchNumber,
          branchId: po.branchId,
          type: 'Purchase Receipt',
          quantity: remaining,
          unit: item.unit,
          unitCost: item.unitCost,
          sourceRef: grnNumber,
          userName: params.userName,
          reason: `Goods receipt against ${po.poNumber}`,
          date: now,
        });
      }

      await db.purchaseOrders.update(po.id, {
        items: po.items,
        status: 'Received',
      });

      await db.goodsReceipts.add({
        id: generateId(),
        grnNumber,
        poId: po.id,
        poNumber: po.poNumber,
        supplierId: po.supplierId,
        supplierName: po.supplierName,
        branchId: po.branchId,
        receivedDate: now,
        items: grnItems,
        totalValue: po.totalAmount,
      });

      const sup = await db.suppliers.get(po.supplierId);
      if (sup) {
        await db.suppliers.update(sup.id, {
          outstandingBalance: roundMoney(sup.outstandingBalance + po.totalAmount),
          totalPurchased: roundMoney(sup.totalPurchased + po.totalAmount),
        });
      }

      await logActivity({
        branchId: po.branchId,
        module: 'Procurement',
        action: 'Goods Received',
        recordRef: grnNumber,
        userName: params.userName,
        description: `Received goods for ${po.poNumber} from ${po.supplierName}.`,
      });
    }
  );
}

export async function receiveStockTransferAtomic(transferId: string, userName: string): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction(
    'rw',
    [db.stockTransfers, db.inventoryBatches, db.stockMovements, db.products, db.activityLogs],
    async () => {
      const tr = await db.stockTransfers.get(transferId);
      if (!tr) throw new Error('Stock transfer not found.');
      if (tr.status === 'Received' || tr.status === 'Cancelled') {
        throw new Error(`Transfer ${tr.transferNumber} is already ${tr.status}.`);
      }

      const qty = tr.approvedQty > 0 ? tr.approvedQty : tr.requestedQty;
      const product = await db.products.get(tr.itemId);

      // Deduct from source branch if available
      const srcBatch = await db.inventoryBatches
        .where({ itemType: tr.itemType, itemId: tr.itemId, branchId: tr.sourceBranchId })
        .filter((b) => b.availableQty >= qty)
        .first();
      if (srcBatch) {
        const nextQty = roundMoney(srcBatch.availableQty - qty);
        await db.inventoryBatches.update(srcBatch.id, {
          availableQty: nextQty,
          status: nextQty === 0 ? 'Depleted' : srcBatch.status,
        });
      }

      // Add to destination branch
      await db.inventoryBatches.add({
        id: generateId(),
        batchNumber: `TRF-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`,
        itemType: tr.itemType,
        itemId: tr.itemId,
        itemName: tr.itemName,
        skuOrCode: product?.sku ?? tr.transferNumber,
        branchId: tr.destinationBranchId,
        sourceRef: tr.transferNumber,
        receivedDate: now,
        expiryDate: daysFromNowIso(product?.shelfLifeDays ?? 3),
        originalQty: qty,
        availableQty: qty,
        reservedQty: 0,
        unit: tr.unit,
        unitCost: tr.unitCost,
        status: 'Available',
      });

      await db.stockTransfers.update(tr.id, {
        approvedQty: qty,
        receivedQty: qty,
        status: 'Received',
        receivedDate: now,
      });

      await db.stockMovements.add({
        id: generateId(),
        movementRef: `MOV-TR-${Date.now()}`,
        itemType: tr.itemType,
        itemId: tr.itemId,
        itemName: tr.itemName,
        branchId: tr.destinationBranchId,
        targetBranchId: tr.sourceBranchId,
        type: 'Branch Transfer In',
        quantity: qty,
        unit: tr.unit,
        unitCost: tr.unitCost,
        sourceRef: tr.transferNumber,
        userName,
        reason: 'Confirmed branch transfer receipt',
        date: now,
      });

      await db.activityLogs.add({
        id: generateId(),
        timestamp: now,
        branchId: tr.destinationBranchId,
        module: 'Stock Transfers',
        action: 'Transfer Received',
        recordRef: tr.transferNumber,
        userName,
        description: `Received ${qty} ${tr.unit} of ${tr.itemName}.`,
      });
    }
  );
}
