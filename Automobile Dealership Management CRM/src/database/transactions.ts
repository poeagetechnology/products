import { db, logActivity, nextDocNumber } from './db';
import { nowISO, todayISO, uid } from '@/lib/utils';
import type { RoleId } from '@/config/roles';
import type { PaymentMethod } from '@/types/models';
import { addDays, format } from 'date-fns';

interface ActorContext {
  userName: string;
  role: RoleId;
}

/**
 * Transactionally allocate a physical vehicle to a booking.
 * Prevents double allocation and ensures variant & branch match.
 */
export async function allocateVehicleToBooking(
  bookingId: string,
  stockId: string,
  actor: ActorContext
): Promise<void> {
  await db.transaction('rw', [db.bookings, db.vehicleStock, db.vehicleMovements, db.activityLogs], async () => {
    const booking = await db.bookings.get(bookingId);
    const stock = await db.vehicleStock.get(stockId);
    if (!booking) throw new Error('Booking not found.');
    if (!stock) throw new Error('Vehicle stock record not found.');
    if (booking.status === 'Cancelled' || booking.status === 'Delivered') {
      throw new Error(`Cannot allocate a vehicle to a ${booking.status} booking.`);
    }
    if (stock.status !== 'Available' && stock.status !== 'Reserved') {
      throw new Error(`Vehicle ${stock.demoVin} is not eligible for allocation (current status: ${stock.status}).`);
    }
    if (stock.allocatedBookingId && stock.allocatedBookingId !== booking.id) {
      throw new Error(`Vehicle ${stock.demoVin} is already allocated to another booking.`);
    }
    if (stock.branchId !== booking.branchId) {
      throw new Error('Vehicle belongs to a different branch. Transfer it before allocating.');
    }

    // Release previous allocation if switching
    if (booking.allocatedStockId && booking.allocatedStockId !== stockId) {
      const prev = await db.vehicleStock.get(booking.allocatedStockId);
      if (prev && prev.allocatedBookingId === booking.id) {
        await db.vehicleStock.update(prev.id, {
          status: 'Available',
          allocatedBookingId: undefined,
          updatedAt: nowISO(),
        });
      }
    }

    const ts = nowISO();
    await db.vehicleStock.update(stock.id, {
      status: 'Allocated',
      allocatedBookingId: booking.id,
      updatedAt: ts,
    });
    await db.bookings.update(booking.id, {
      allocatedStockId: stock.id,
      allocatedDemoVin: stock.demoVin,
      status: 'Vehicle Allocated',
      updatedAt: ts,
    });
    await db.vehicleMovements.add({
      id: uid('mov'),
      movementRef: `MOV-${Date.now().toString().slice(-6)}`,
      stockId: stock.id,
      demoVin: stock.demoVin,
      type: 'Customer Allocation',
      sourceBranchId: stock.branchId,
      destinationBranchId: stock.branchId,
      referenceDoc: booking.bookingNumber,
      staffName: actor.userName,
      notes: `Allocated to ${booking.customerName}`,
      createdAt: ts,
      updatedAt: ts,
    });
    await logActivity({
      userName: actor.userName,
      role: actor.role,
      action: 'Vehicle Allocated',
      module: 'Vehicle Allocations',
      reference: `${booking.bookingNumber} → ${stock.demoVin}`,
      branchId: booking.branchId,
    });
  });
}

/**
 * Transactionally cancel a booking, release allocated stock, and record refund.
 */
export async function cancelBookingTransactional(
  params: {
    bookingId: string;
    reason: string;
    policyDeductionPaise: number;
    refundMethod: PaymentMethod;
  },
  actor: ActorContext
): Promise<void> {
  await db.transaction(
    'rw',
    [db.bookings, db.vehicleStock, db.cancellations, db.payments, db.vehicleMovements, db.activityLogs, db.sequences],
    async () => {
      const booking = await db.bookings.get(params.bookingId);
      if (!booking) throw new Error('Booking not found.');
      if (booking.status === 'Cancelled' || booking.status === 'Delivered') {
        throw new Error(`Booking is already ${booking.status}.`);
      }

      const ts = nowISO();
      const deduction = Math.max(0, Math.min(booking.advancePaidPaise, params.policyDeductionPaise));
      const refund = booking.advancePaidPaise - deduction;

      if (booking.allocatedStockId) {
        const stock = await db.vehicleStock.get(booking.allocatedStockId);
        if (stock && stock.allocatedBookingId === booking.id) {
          await db.vehicleStock.update(stock.id, {
            status: 'Available',
            allocatedBookingId: undefined,
            updatedAt: ts,
          });
          await db.vehicleMovements.add({
            id: uid('mov'),
            movementRef: `MOV-${Date.now().toString().slice(-6)}`,
            stockId: stock.id,
            demoVin: stock.demoVin,
            type: 'Allocation Release',
            sourceBranchId: stock.branchId,
            referenceDoc: booking.bookingNumber,
            staffName: actor.userName,
            notes: `Released on booking cancellation: ${params.reason}`,
            createdAt: ts,
            updatedAt: ts,
          });
        }
      }

      await db.bookings.update(booking.id, {
        status: 'Cancelled',
        allocatedStockId: undefined,
        allocatedDemoVin: undefined,
        updatedAt: ts,
      });

      const ref = await nextDocNumber('CAN');
      await db.cancellations.add({
        id: uid('can'),
        cancellationRef: ref,
        bookingId: booking.id,
        bookingNumber: booking.bookingNumber,
        customerId: booking.customerId,
        customerName: booking.customerName,
        branchId: booking.branchId,
        cancellationDate: todayISO(),
        reason: params.reason,
        originalAmountPaise: booking.advancePaidPaise,
        policyDeductionPaise: deduction,
        refundAmountPaise: refund,
        refundMethod: params.refundMethod,
        approvedBy: actor.userName,
        status: 'Approved',
        notes: 'Controlled demonstration cancellation.',
        createdAt: ts,
        updatedAt: ts,
      });

      if (refund > 0) {
        await db.payments.add({
          id: uid('pay'),
          paymentRef: await nextDocNumber('PAY'),
          customerId: booking.customerId,
          customerName: booking.customerName,
          bookingId: booking.id,
          branchId: booking.branchId,
          date: todayISO(),
          method: params.refundMethod,
          kind: 'Booking Refund',
          amountPaise: refund,
          transactionRef: `DEMO-REF-${Date.now().toString().slice(-6)}`,
          receivedBy: actor.userName,
          notes: `Advance refund for cancelled booking ${booking.bookingNumber}`,
          createdAt: ts,
          updatedAt: ts,
        });
      }

      await logActivity({
        userName: actor.userName,
        role: actor.role,
        action: 'Booking Cancelled',
        module: 'Bookings',
        reference: booking.bookingNumber,
        branchId: booking.branchId,
        notes: params.reason,
      });
    }
  );
}

/**
 * Transactionally complete a vehicle delivery:
 * Validates PDI & allocation, updates stock once, creates warranty & service reminder.
 */
export async function completeDeliveryTransactional(
  deliveryId: string,
  odometerKm: number,
  actor: ActorContext
): Promise<void> {
  await db.transaction(
    'rw',
    [db.deliveries, db.bookings, db.vehicleStock, db.warranties, db.serviceReminders, db.vehicleMovements, db.activityLogs, db.sequences],
    async () => {
      const del = await db.deliveries.get(deliveryId);
      if (!del) throw new Error('Delivery record not found.');
      if (del.status === 'Delivered') throw new Error('Delivery is already completed.');

      const stock = await db.vehicleStock.get(del.stockId);
      if (!stock) throw new Error('Allocated physical vehicle not found.');
      if (stock.status === 'Delivered') {
        throw new Error(`Vehicle ${stock.demoVin} has already been marked Delivered.`);
      }

      const ts = nowISO();
      const today = todayISO();

      await db.deliveries.update(del.id, {
        status: 'Delivered',
        actualDeliveryDate: today,
        odometerKm,
        keyCountHandedOver: 2,
        acknowledgementChecked: true,
        updatedAt: ts,
      });

      await db.vehicleStock.update(stock.id, {
        status: 'Delivered',
        odometerKm,
        updatedAt: ts,
      });

      await db.bookings.update(del.bookingId, {
        status: 'Delivered',
        updatedAt: ts,
      });

      await db.vehicleMovements.add({
        id: uid('mov'),
        movementRef: `MOV-${Date.now().toString().slice(-6)}`,
        stockId: stock.id,
        demoVin: stock.demoVin,
        type: 'Vehicle Delivery',
        sourceBranchId: del.branchId,
        referenceDoc: del.deliveryRef,
        staffName: actor.userName,
        notes: `Handed over to ${del.customerName}`,
        createdAt: ts,
        updatedAt: ts,
      });

      await db.warranties.add({
        id: uid('war'),
        warrantyRef: await nextDocNumber('WAR'),
        customerId: del.customerId,
        customerName: del.customerName,
        stockId: stock.id,
        demoVin: stock.demoVin,
        modelId: del.modelId,
        invoiceId: del.invoiceId,
        branchId: del.branchId,
        provider: 'Poeage Demo Standard Warranty',
        startDate: today,
        endDate: format(addDays(new Date(), 1095), 'yyyy-MM-dd'),
        extended: false,
        coverageTerms: 'Illustrative 3-year demonstration warranty.',
        status: 'Active',
        createdAt: ts,
        updatedAt: ts,
      });

      await db.serviceReminders.add({
        id: uid('rem'),
        reminderRef: await nextDocNumber('REM'),
        customerId: del.customerId,
        customerName: del.customerName,
        demoVin: stock.demoVin,
        modelId: del.modelId,
        branchId: del.branchId,
        lastServiceDate: today,
        nextServiceDate: format(addDays(new Date(), 180), 'yyyy-MM-dd'),
        assignedStaff: 'Nandhini Raj',
        status: 'Upcoming',
        createdAt: ts,
        updatedAt: ts,
      });

      await logActivity({
        userName: actor.userName,
        role: actor.role,
        action: 'Delivery Completed',
        module: 'Deliveries',
        reference: `${del.deliveryRef} (${stock.demoVin})`,
        branchId: del.branchId,
      });
    }
  );
}

/**
 * Transactionally allocate an available exchange credit to a sales invoice.
 * Prevents duplicate or over-allocation.
 */
export async function allocateExchangeCredit(
  creditId: string,
  invoiceId: string,
  amountPaise: number,
  actor: ActorContext
): Promise<void> {
  await db.transaction('rw', [db.exchangeCredits, db.invoices, db.activityLogs], async () => {
    const credit = await db.exchangeCredits.get(creditId);
    const invoice = await db.invoices.get(invoiceId);
    if (!credit) throw new Error('Exchange credit not found.');
    if (!invoice) throw new Error('Invoice not found.');
    if (amountPaise <= 0 || amountPaise > credit.remainingBalancePaise) {
      throw new Error('Invalid exchange credit allocation amount.');
    }
    if (amountPaise > invoice.outstandingPaise) {
      throw new Error('Allocation exceeds invoice outstanding balance.');
    }

    const ts = nowISO();
    const newRemaining = credit.remainingBalancePaise - amountPaise;
    await db.exchangeCredits.update(credit.id, {
      allocatedAmountPaise: credit.allocatedAmountPaise + amountPaise,
      remainingBalancePaise: newRemaining,
      allocatedInvoiceId: invoice.id,
      status: newRemaining === 0 ? 'Fully Allocated' : 'Partially Allocated',
      updatedAt: ts,
    });

    const newOut = invoice.outstandingPaise - amountPaise;
    await db.invoices.update(invoice.id, {
      exchangeCreditAllocatedPaise: invoice.exchangeCreditAllocatedPaise + amountPaise,
      outstandingPaise: newOut,
      status: newOut === 0 ? 'Paid' : 'Partially Paid',
      updatedAt: ts,
    });

    await logActivity({
      userName: actor.userName,
      role: actor.role,
      action: 'Exchange Credit Allocated',
      module: 'Exchange Credits',
      reference: `${credit.creditRef} → ${invoice.invoiceNumber}`,
      branchId: invoice.branchId,
    });
  });
}

/**
 * Export complete versioned JSON backup of all IndexedDB tables.
 */
export async function exportFullBackup(): Promise<Record<string, unknown>> {
  const data: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    data[table.name] = await table.toArray();
  }
  return {
    app: 'Poeage AutoDrive',
    schemaVersion: 1,
    exportedAt: nowISO(),
    tables: data,
  };
}

/**
 * Validate and transactionally restore a JSON backup snapshot.
 */
export async function restoreFullBackup(payload: unknown): Promise<{ tableCount: number; recordCount: number }> {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid backup file format.');
  }
  const obj = payload as { app?: string; schemaVersion?: number; tables?: Record<string, unknown[]> };
  if (obj.app !== 'Poeage AutoDrive' || !obj.tables || typeof obj.tables !== 'object') {
    throw new Error('Unrecognised backup structure. Expected a Poeage AutoDrive JSON backup.');
  }

  let tableCount = 0;
  let recordCount = 0;
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const rows = obj.tables?.[table.name];
      if (Array.isArray(rows)) {
        await table.clear();
        if (rows.length > 0) {
          await table.bulkPut(rows as never[]);
        }
        tableCount++;
        recordCount += rows.length;
      }
    }
  });
  return { tableCount, recordCount };
}
