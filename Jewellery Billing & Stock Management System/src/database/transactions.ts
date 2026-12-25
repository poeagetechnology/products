import { db, nextDocNumber, logActivity } from './db';
import type {
  SalesInvoice,
  PaymentMethodType,
  StockMovement,
  SalesReturn,
  PaymentRecord,
} from '@/types';
import type { RoleId } from '@/config/roles';
import { createId } from '@/utils/id';

export interface CompleteSaleParams {
  invoice: Omit<SalesInvoice, 'id' | 'invoiceNumber' | 'createdAt' | 'updatedAt'>;
  payments: { method: PaymentMethodType; amountPaise: number; referenceNo?: string }[];
  exchangeAllocations: { exchangeId: string; amountPaise: number }[];
  advanceAllocations: { advanceId: string; amountPaise: number }[];
  performedBy: string;
  roleId: RoleId;
}

/**
 * Atomic Dexie transaction for completing a jewellery sale:
 * 1. Validates item availability (prevents duplicate unique-item sales)
 * 2. Validates exchange & advance credit balances (prevents double allocation)
 * 3. Generates sequential invoice number
 * 4. Creates invoice, payment records, updates credits, updates items to SOLD
 * 5. Creates immutable stock movements and logs activity
 */
export async function completeSaleTransaction(params: CompleteSaleParams): Promise<SalesInvoice> {
  return db.transaction(
    'rw',
    [
      db.jewelleryItems,
      db.salesInvoices,
      db.payments,
      db.goldExchanges,
      db.customerAdvances,
      db.stockMovements,
      db.reservations,
      db.sequences,
      db.activityLogs,
    ],
    async () => {
      // 1. Validate item availability
      const itemIds = params.invoice.lines.map((l) => l.itemId);
      const uniqueIds = new Set(itemIds);
      if (uniqueIds.size !== itemIds.length) {
        throw new Error('Duplicate item detected in invoice lines.');
      }

      const items = await db.jewelleryItems.bulkGet(itemIds);
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (!item) {
          throw new Error(`Jewellery item ${params.invoice.lines[i].sku} no longer exists.`);
        }
        const canSell =
          item.status === 'AVAILABLE' ||
          (item.status === 'RESERVED' && item.reservedByCustomerId === params.invoice.customerId);
        if (!canSell) {
          throw new Error(
            `Item ${item.sku} (${item.name}) is currently ${item.status} and cannot be sold.`
          );
        }
      }

      // 2. Validate & consume old gold exchange credits
      for (const ea of params.exchangeAllocations) {
        if (ea.amountPaise <= 0) continue;
        const ex = await db.goldExchanges.get(ea.exchangeId);
        if (!ex) throw new Error('Referenced old gold exchange record not found.');
        if (ea.amountPaise > ex.availableCreditPaise) {
          throw new Error(
            `Exchange credit ${ex.exchangeNumber} only has ₹${(ex.availableCreditPaise / 100).toFixed(2)} available.`
          );
        }
        const newAlloc = ex.allocatedAmountPaise + ea.amountPaise;
        const newAvail = ex.availableCreditPaise - ea.amountPaise;
        await db.goldExchanges.update(ex.id, {
          allocatedAmountPaise: newAlloc,
          availableCreditPaise: newAvail,
          status: newAvail === 0 ? 'FULLY_ALLOCATED' : 'PARTIALLY_ALLOCATED',
          updatedAt: new Date().toISOString(),
        });
      }

      // 3. Validate & consume customer advances
      for (const aa of params.advanceAllocations) {
        if (aa.amountPaise <= 0) continue;
        const adv = await db.customerAdvances.get(aa.advanceId);
        if (!adv) throw new Error('Referenced customer advance not found.');
        if (aa.amountPaise > adv.availableBalancePaise) {
          throw new Error(
            `Advance ${adv.advanceNumber} only has ₹${(adv.availableBalancePaise / 100).toFixed(2)} available.`
          );
        }
        const newAlloc = adv.allocatedAmountPaise + aa.amountPaise;
        const newAvail = adv.availableBalancePaise - aa.amountPaise;
        await db.customerAdvances.update(adv.id, {
          allocatedAmountPaise: newAlloc,
          availableBalancePaise: newAvail,
          status: newAvail === 0 ? 'FULLY_ALLOCATED' : 'PARTIALLY_ALLOCATED',
        });
      }

      // 4. Generate invoice number & persist invoice
      const now = new Date().toISOString();
      const invoiceNumber = await nextDocNumber('INVOICE', 'POEAGE-INV', 5);
      const invoiceId = createId();

      const totalCashAndDigital = params.payments.reduce((s, p) => s + Math.max(0, p.amountPaise), 0);
      const totalExchange = params.exchangeAllocations.reduce((s, e) => s + Math.max(0, e.amountPaise), 0);
      const totalAdvance = params.advanceAllocations.reduce((s, a) => s + Math.max(0, a.amountPaise), 0);
      const totalSettled = totalCashAndDigital + totalExchange + totalAdvance;
      const outstandingPaise = Math.max(0, params.invoice.invoiceTotalPaise - totalSettled);

      const newInvoice: SalesInvoice = {
        ...params.invoice,
        id: invoiceId,
        invoiceNumber,
        paymentReceivedPaise: totalCashAndDigital,
        exchangeCreditAppliedPaise: totalExchange,
        advanceCreditAppliedPaise: totalAdvance,
        returnCreditPaise: 0,
        outstandingPaise,
        paymentStatus:
          outstandingPaise === 0
            ? 'PAID'
            : totalSettled > 0
              ? 'PARTIALLY_PAID'
              : 'UNPAID',
        invoiceStatus: 'FINALISED',
        createdAt: now,
        updatedAt: now,
      };

      await db.salesInvoices.add(newInvoice);

      // 5. Record payment entries (separate from non-cash exchange credits)
      for (const p of params.payments) {
        if (p.amountPaise <= 0) continue;
        const receiptNumber = await nextDocNumber('RECEIPT', 'POEAGE-RCP', 5);
        const payment: PaymentRecord = {
          id: createId(),
          receiptNumber,
          paymentDate: params.invoice.billingDate,
          direction: 'IN',
          partyType: 'CUSTOMER',
          partyId: params.invoice.customerId,
          partyName: params.invoice.customerName,
          referenceDocType: 'INVOICE',
          referenceDocId: invoiceId,
          referenceDocNumber: invoiceNumber,
          method: p.method,
          amountPaise: p.amountPaise,
          referenceNo: p.referenceNo,
          branchId: params.invoice.branchId,
          receivedBy: params.performedBy,
          createdAt: now,
        };
        await db.payments.add(payment);
      }

      // 6. Update items to SOLD & record immutable stock movements
      for (const item of items) {
        if (!item) continue;
        if (item.reservationId) {
          await db.reservations.update(item.reservationId, {
            status: 'COMPLETED',
            updatedAt: now,
          });
        }
        await db.jewelleryItems.update(item.id, {
          status: 'SOLD',
          soldInvoiceId: invoiceId,
          reservedByCustomerId: undefined,
          reservationId: undefined,
          updatedAt: now,
        });

        const movNum = await nextDocNumber('MOVEMENT', 'MOV', 6);
        const mov: StockMovement = {
          id: createId(),
          movementNumber: movNum,
          timestamp: now,
          itemId: item.id,
          itemSku: item.sku,
          itemName: item.name,
          metal: item.metal,
          purityLabel: item.purityLabel,
          weightMg: item.netWeightMg,
          quantity: -1,
          originLocation: item.counter ? `${item.counter}` : 'Showroom Counter',
          destinationLocation: `Customer: ${params.invoice.customerName}`,
          movementType: 'SALES_ISSUE',
          referenceDoc: invoiceNumber,
          branchId: params.invoice.branchId,
          performedBy: params.performedBy,
          notes: `Sold via ${invoiceNumber}`,
        };
        await db.stockMovements.add(mov);
      }

      await logActivity({
        userName: params.performedBy,
        roleId: params.roleId,
        action: 'FINALISE_SALE',
        module: 'Sales & Billing',
        entityRef: invoiceNumber,
        branchId: params.invoice.branchId,
        updatedSummary: `Invoice ${invoiceNumber} for ₹${(newInvoice.invoiceTotalPaise / 100).toFixed(2)} (${newInvoice.lines.length} items)`,
      });

      return newInvoice;
    }
  );
}

/**
 * Atomic Sales Return Transaction
 */
export async function processSalesReturnTransaction(params: {
  invoiceId: string;
  lineIds: string[];
  disposition: 'RESTOCK' | 'QUARANTINE' | 'REPAIR';
  reason: string;
  policyDeductionPaise: number;
  settlementMethod: 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'STORE_CREDIT';
  performedBy: string;
  roleId: RoleId;
}): Promise<SalesReturn> {
  return db.transaction(
    'rw',
    [
      db.salesInvoices,
      db.salesReturns,
      db.jewelleryItems,
      db.stockMovements,
      db.payments,
      db.sequences,
      db.activityLogs,
    ],
    async () => {
      const invoice = await db.salesInvoices.get(params.invoiceId);
      if (!invoice) throw new Error('Invoice not found.');
      if (invoice.invoiceStatus === 'VOIDED') throw new Error('Cannot return a voided invoice.');

      const targetLines = invoice.lines.filter(
        (l) => params.lineIds.includes(l.id) && !l.returned
      );
      if (targetLines.length === 0) {
        throw new Error('No eligible unreturned lines selected.');
      }

      const now = new Date().toISOString();
      const returnNumber = await nextDocNumber('RETURN', 'POEAGE-RET', 5);
      const grossRefund = targetLines.reduce((s, l) => s + l.lineTotalPaise, 0);
      const totalRefundPaise = Math.max(0, grossRefund - Math.max(0, params.policyDeductionPaise));

      const ret: SalesReturn = {
        id: createId(),
        returnNumber,
        returnDate: now,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        customerId: invoice.customerId,
        customerName: invoice.customerName,
        branchId: invoice.branchId,
        returnedLines: targetLines.map((l) => ({
          lineId: l.id,
          itemId: l.itemId,
          sku: l.sku,
          name: l.name,
          taxableAmountPaise: l.taxableAmountPaise,
          taxAmountPaise: l.taxAmountPaise,
          refundAmountPaise: l.lineTotalPaise,
          acquisitionCostSnapshotPaise: l.acquisitionCostSnapshotPaise,
          disposition: params.disposition,
        })),
        returnReason: params.reason,
        policyDeductionPaise: params.policyDeductionPaise,
        totalRefundPaise,
        settlementMethod: params.settlementMethod,
        status: 'COMPLETED',
        createdBy: params.performedBy,
        createdAt: now,
      };

      await db.salesReturns.add(ret);

      const updatedLines = invoice.lines.map((l) =>
        params.lineIds.includes(l.id) ? { ...l, returned: true } : l
      );
      const allReturned = updatedLines.every((l) => l.returned);

      await db.salesInvoices.update(invoice.id, {
        lines: updatedLines,
        returnCreditPaise: (invoice.returnCreditPaise ?? 0) + totalRefundPaise,
        invoiceStatus: allReturned ? 'FULLY_RETURNED' : 'PARTIALLY_RETURNED',
        updatedAt: now,
      });

      const nextStatus =
        params.disposition === 'RESTOCK'
          ? 'AVAILABLE'
          : params.disposition === 'QUARANTINE'
            ? 'QUARANTINED'
            : 'UNDER_REPAIR';

      for (const line of targetLines) {
        await db.jewelleryItems.update(line.itemId, {
          status: nextStatus,
          soldInvoiceId: undefined,
          updatedAt: now,
        });
        const movNum = await nextDocNumber('MOVEMENT', 'MOV', 6);
        await db.stockMovements.add({
          id: createId(),
          movementNumber: movNum,
          timestamp: now,
          itemId: line.itemId,
          itemSku: line.sku,
          itemName: line.name,
          metal: line.metal,
          purityLabel: line.purityLabel,
          weightMg: line.netWeightMg,
          quantity: 1,
          originLocation: `Customer Return: ${invoice.customerName}`,
          destinationLocation: nextStatus,
          movementType: 'SALES_RETURN_RECEIPT',
          referenceDoc: returnNumber,
          branchId: invoice.branchId,
          performedBy: params.performedBy,
          notes: params.reason,
        });
      }

      if (params.settlementMethod !== 'STORE_CREDIT' && totalRefundPaise > 0) {
        const rcpNum = await nextDocNumber('RECEIPT', 'POEAGE-RCP', 5);
        await db.payments.add({
          id: createId(),
          receiptNumber: rcpNum,
          paymentDate: now,
          direction: 'OUT',
          partyType: 'CUSTOMER',
          partyId: invoice.customerId,
          partyName: invoice.customerName,
          referenceDocType: 'RETURN',
          referenceDocId: ret.id,
          referenceDocNumber: returnNumber,
          method: params.settlementMethod,
          amountPaise: totalRefundPaise,
          branchId: invoice.branchId,
          receivedBy: params.performedBy,
          notes: `Refund for ${returnNumber}`,
          createdAt: now,
        });
      }

      await logActivity({
        userName: params.performedBy,
        roleId: params.roleId,
        action: 'SALES_RETURN',
        module: 'Sales Returns',
        entityRef: returnNumber,
        branchId: invoice.branchId,
        updatedSummary: `Returned ${targetLines.length} item(s) from ${invoice.invoiceNumber}`,
        reason: params.reason,
      });

      return ret;
    }
  );
}
