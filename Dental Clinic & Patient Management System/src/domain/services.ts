import { db } from '@/database/db';
import { ROLE_MAP } from '@/config/roles';
import { useAppStore } from '@/stores/appStore';
import { formatReferenceNumber, generateId } from '@/utils/id';
import { nowISO, todayISO } from '@/utils/date';
import { calcLineTotalsPaise } from '@/utils/money';
import {
  calculateInvoiceTotals,
  deriveInvoiceStatus,
  detectChairConflict,
  detectDentistConflict,
  isDentistOnApprovedLeave,
} from './calculations';
import type {
  Appointment,
  Consultation,
  Invoice,
  InvoiceLine,
  Payment,
  PaymentMethod,
  PurchaseOrder,
  StockMovementType,
  TreatmentEstimate,
  TreatmentSession,
} from '@/types/models';

export async function nextReference(counterId: string, fallbackPrefix: string, includeYear = true): Promise<string> {
  const year = new Date().getFullYear();
  return db.transaction('rw', db.referenceCounters, async () => {
    const existing = await db.referenceCounters.get(counterId);
    if (!existing) {
      await db.referenceCounters.put({
        id: counterId,
        prefix: fallbackPrefix,
        nextValue: 2,
        includeYear,
        padLength: includeYear ? 5 : 6,
        lastYear: year,
      });
      return formatReferenceNumber(fallbackPrefix, 1, includeYear, includeYear ? 5 : 6, year);
    }
    const seq = existing.nextValue;
    await db.referenceCounters.update(counterId, { nextValue: seq + 1, lastYear: year });
    return formatReferenceNumber(existing.prefix, seq, existing.includeYear, existing.padLength, year);
  });
}

export async function logActivity(
  module: string,
  action: string,
  description: string,
  recordNumber?: string
): Promise<void> {
  const role = ROLE_MAP[useAppStore.getState().activeRole];
  await db.activityLogs.add({
    id: generateId(),
    timestamp: nowISO(),
    module,
    action,
    recordNumber,
    userName: role?.demoUserName ?? 'Demonstration User',
    userRole: role?.name ?? 'Super Administrator',
    description,
    createdAt: nowISO(),
    updatedAt: nowISO(),
  });
}

export async function createAppointmentSafe(
  input: Omit<Appointment, 'id' | 'referenceNumber' | 'createdAt' | 'updatedAt'>
): Promise<{ ok: true; appointment: Appointment } | { ok: false; error: string }> {
  const settings = await db.settings.get('default');
  const buffer = settings?.appointment.bufferMinutes ?? 5;
  const [existingAppts, leaves, dentist, chair] = await Promise.all([
    db.appointments.where('date').equals(input.date).toArray(),
    db.leaveRequests.toArray(),
    db.dentists.get(input.dentistId),
    db.chairs.get(input.chairId),
  ]);

  if (!dentist || dentist.status !== 'Active') {
    return { ok: false, error: 'Selected dentist is not active for new scheduling.' };
  }
  if (!chair || chair.status === 'Under Maintenance' || chair.status === 'Inactive') {
    return { ok: false, error: `Selected chair (${chair?.name ?? 'unknown'}) is unavailable for booking.` };
  }

  const leave = isDentistOnApprovedLeave(leaves, input.dentistId, input.date);
  if (leave) {
    return {
      ok: false,
      error: `${dentist.name} has approved leave (${leave.startDate} to ${leave.endDate}). Choose another date or dentist.`,
    };
  }

  const dConflict = detectDentistConflict(existingAppts, input.dentistId, input.date, input.startTime, input.durationMinutes, {
    bufferMinutes: buffer,
  });
  if (dConflict) {
    return {
      ok: false,
      error: `Dentist scheduling conflict with ${dConflict.referenceNumber} at ${dConflict.startTime}.`,
    };
  }

  const cConflict = detectChairConflict(existingAppts, input.chairId, input.date, input.startTime, input.durationMinutes, {
    bufferMinutes: buffer,
  });
  if (cConflict) {
    return {
      ok: false,
      error: `Dental chair conflict with ${cConflict.referenceNumber} at ${cConflict.startTime}.`,
    };
  }

  const referenceNumber = await nextReference('appointment', 'APT', true);
  const ts = nowISO();
  const appointment: Appointment = {
    ...input,
    id: generateId(),
    referenceNumber,
    createdAt: ts,
    updatedAt: ts,
  };
  await db.appointments.add(appointment);
  await logActivity('Appointments', 'Create', `Scheduled ${appointment.category} on ${appointment.date} at ${appointment.startTime}`, referenceNumber);
  return { ok: true, appointment };
}

export async function checkInAndCreateConsultation(
  appointmentId: string
): Promise<{ ok: true; consultation: Consultation } | { ok: false; error: string }> {
  const appt = await db.appointments.get(appointmentId);
  if (!appt) return { ok: false, error: 'Appointment not found.' };
  if (appt.consultationId) {
    const existing = await db.consultations.get(appt.consultationId);
    if (existing) return { ok: true, consultation: existing };
  }
  const dentist = await db.dentists.get(appt.dentistId);
  const conRef = await nextReference('consultation', 'CON', true);
  const ts = nowISO();
  const consultation: Consultation = {
    id: generateId(),
    referenceNumber: conRef,
    branchId: appt.branchId,
    patientId: appt.patientId,
    dentistId: appt.dentistId,
    appointmentId: appt.id,
    chairId: appt.chairId,
    visitDate: appt.date,
    visitType: appt.category,
    reportedConcern: appt.visitReason,
    historyNotes: '',
    examinationNotes: '',
    observations: '',
    clinicalNotes: '',
    consultationFeePaise: dentist?.consultationFeePaise ?? 30000,
    billingStatus: 'Unbilled',
    status: 'In Consultation',
    createdAt: ts,
    updatedAt: ts,
  };

  await db.transaction('rw', [db.appointments, db.consultations, db.chairs], async () => {
    await db.consultations.add(consultation);
    await db.appointments.update(appt.id, {
      status: 'Checked In',
      checkedInAt: ts,
      consultationId: consultation.id,
      updatedAt: ts,
    });
    if (appt.chairId) {
      await db.chairs.update(appt.chairId, { status: 'Occupied', updatedAt: ts });
    }
  });
  await logActivity('Consultations', 'Check-in', `Checked in appointment ${appt.referenceNumber} and opened consultation`, conRef);
  return { ok: true, consultation };
}

export async function convertEstimateToInvoice(
  estimateId: string
): Promise<{ ok: true; invoice: Invoice } | { ok: false; error: string }> {
  const est = await db.estimates.get(estimateId);
  if (!est) return { ok: false, error: 'Estimate not found.' };
  const eligible = est.items.filter((i) => !i.invoiced && i.accepted !== false);
  if (eligible.length === 0) {
    return { ok: false, error: 'No unbilled accepted estimate items left to convert.' };
  }
  const invRef = await nextReference('invoice', 'INV', true);
  const ts = nowISO();
  const today = todayISO();
  const lines: InvoiceLine[] = eligible.map((item) => {
    const calc = calcLineTotalsPaise(item.quantity, item.unitPricePaise, item.discountPaise, item.taxRatePercent);
    return {
      id: generateId(),
      sourceType: 'estimate_item',
      sourceId: item.id,
      category: 'Dental Procedures',
      description: item.description,
      toothNumber: item.toothNumber,
      quantity: item.quantity,
      unitPricePaise: item.unitPricePaise,
      discountPaise: calc.discountPaise,
      taxRatePercent: item.taxRatePercent,
      netAmountPaise: calc.netAmountPaise,
      taxPaise: calc.taxPaise,
      totalPaise: calc.totalPaise,
    };
  });
  const totals = calculateInvoiceTotals(lines);
  const invoice: Invoice = {
    id: generateId(),
    referenceNumber: invRef,
    branchId: est.branchId,
    patientId: est.patientId,
    dentistId: est.dentistId,
    planId: est.planId,
    estimateId: est.id,
    invoiceDate: today,
    dueDate: today,
    lines,
    ...totals,
    paidAmountPaise: 0,
    creditAmountPaise: 0,
    outstandingPaise: totals.totalPaise,
    notes: `Converted from estimate ${est.referenceNumber}. Demonstration billing record only.`,
    status: 'Issued',
    createdAt: ts,
    updatedAt: ts,
  };

  await db.transaction('rw', [db.invoices, db.estimates], async () => {
    await db.invoices.add(invoice);
    const updatedItems = est.items.map((item) =>
      eligible.some((e) => e.id === item.id) ? { ...item, invoiced: true } : item
    );
    await db.estimates.update(est.id, {
      items: updatedItems,
      status: 'Converted to Invoice',
      updatedAt: ts,
    });
  });

  await logActivity('Billing', 'Convert Estimate', `Converted estimate ${est.referenceNumber} into invoice`, invRef);
  return { ok: true, invoice };
}

export async function recordPaymentSafe(input: {
  branchId: string;
  patientId: string;
  invoiceId?: string;
  amountPaise: number;
  method: PaymentMethod;
  paymentDate: string;
  transactionReference?: string;
  notes?: string;
}): Promise<{ ok: true; payment: Payment } | { ok: false; error: string }> {
  if (!Number.isFinite(input.amountPaise) || input.amountPaise <= 0) {
    return { ok: false, error: 'Payment amount must be greater than zero.' };
  }
  const role = ROLE_MAP[useAppStore.getState().activeRole];
  const rctRef = await nextReference('receipt', 'RCT', true);
  const ts = nowISO();

  if (input.invoiceId) {
    const inv = await db.invoices.get(input.invoiceId);
    if (!inv) return { ok: false, error: 'Linked invoice not found.' };
    if (inv.status === 'Cancelled') return { ok: false, error: 'Cannot record payment against a cancelled invoice.' };
    if (input.amountPaise > inv.outstandingPaise) {
      return {
        ok: false,
        error: `Amount exceeds outstanding balance of ₹${(inv.outstandingPaise / 100).toFixed(2)}. Record excess as an unallocated advance.`,
      };
    }

    const payment: Payment = {
      id: generateId(),
      referenceNumber: rctRef,
      branchId: input.branchId || inv.branchId,
      patientId: input.patientId,
      invoiceId: inv.id,
      amountPaise: Math.round(input.amountPaise),
      refundedPaise: 0,
      paymentDate: input.paymentDate,
      method: input.method,
      transactionReference: input.transactionReference,
      receivedBy: role?.demoUserName ?? 'Demonstration User',
      notes: input.notes,
      status: 'Completed',
      createdAt: ts,
      updatedAt: ts,
    };

    await db.transaction('rw', [db.payments, db.invoices], async () => {
      await db.payments.add(payment);
      const newPaid = inv.paidAmountPaise + payment.amountPaise;
      const derived = deriveInvoiceStatus(
        { ...inv, paidAmountPaise: newPaid, status: inv.status === 'Draft' ? 'Issued' : inv.status },
        todayISO()
      );
      await db.invoices.update(inv.id, {
        paidAmountPaise: newPaid,
        outstandingPaise: derived.outstandingPaise,
        status: derived.status,
        updatedAt: ts,
      });
    });

    await logActivity('Payments', 'Record Payment', `Recorded ${input.method} payment for ${inv.referenceNumber}`, rctRef);
    return { ok: true, payment };
  }

  // Unallocated advance
  const payment: Payment = {
    id: generateId(),
    referenceNumber: rctRef,
    branchId: input.branchId,
    patientId: input.patientId,
    amountPaise: Math.round(input.amountPaise),
    refundedPaise: 0,
    paymentDate: input.paymentDate,
    method: input.method,
    transactionReference: input.transactionReference,
    receivedBy: role?.demoUserName ?? 'Demonstration User',
    notes: input.notes || 'Unallocated patient advance',
    status: 'Completed',
    createdAt: ts,
    updatedAt: ts,
  };
  await db.payments.add(payment);
  await logActivity('Payments', 'Record Advance', `Recorded unallocated patient advance`, rctRef);
  return { ok: true, payment };
}

export async function adjustInventoryStockSafe(input: {
  itemId: string;
  batchId?: string;
  type: StockMovementType;
  quantityDelta: number;
  reason?: string;
  referenceId?: string;
  branchId?: string;
}): Promise<{ ok: true; balanceAfter: number } | { ok: false; error: string }> {
  const item = await db.inventoryItems.get(input.itemId);
  if (!item) return { ok: false, error: 'Inventory item not found.' };
  const newQty = item.availableQuantity + input.quantityDelta;
  if (newQty < 0) {
    return { ok: false, error: `Insufficient stock for ${item.name}. Available: ${item.availableQuantity}.` };
  }

  if (input.batchId && input.quantityDelta < 0) {
    const batch = await db.inventoryBatches.get(input.batchId);
    if (batch) {
      if (batch.expiryDate && batch.expiryDate < todayISO()) {
        return { ok: false, error: `Batch ${batch.batchNumber} is expired and cannot be issued.` };
      }
      if (batch.quantity + input.quantityDelta < 0) {
        return { ok: false, error: `Insufficient quantity in batch ${batch.batchNumber}.` };
      }
    }
  }

  const role = ROLE_MAP[useAppStore.getState().activeRole];
  const ts = nowISO();
  await db.transaction('rw', [db.inventoryItems, db.inventoryBatches, db.stockMovements], async () => {
    await db.inventoryItems.update(item.id, { availableQuantity: newQty, updatedAt: ts });
    if (input.batchId) {
      const batch = await db.inventoryBatches.get(input.batchId);
      if (batch) {
        const bq = Math.max(0, batch.quantity + input.quantityDelta);
        await db.inventoryBatches.update(batch.id, {
          quantity: bq,
          status: bq === 0 ? 'Exhausted' : batch.status,
          updatedAt: ts,
        });
      }
    }
    await db.stockMovements.add({
      id: generateId(),
      itemId: item.id,
      batchId: input.batchId,
      branchId: input.branchId || 'br-erode',
      type: input.type,
      quantityDelta: input.quantityDelta,
      balanceAfter: newQty,
      referenceId: input.referenceId,
      reason: input.reason,
      date: todayISO(),
      recordedBy: role?.demoUserName ?? 'Demonstration User',
      createdAt: ts,
      updatedAt: ts,
    });
  });

  await logActivity('Inventory', input.type, `${input.type} (${input.quantityDelta > 0 ? '+' : ''}${input.quantityDelta}) for ${item.name}`, item.referenceNumber);
  return { ok: true, balanceAfter: newQty };
}

export async function deductSessionInventorySafe(sessionId: string): Promise<{ ok: boolean; error?: string }> {
  const session = await db.treatmentSessions.get(sessionId);
  if (!session) return { ok: false, error: 'Treatment session not found.' };
  if (session.inventoryDeducted) return { ok: false, error: 'Inventory usage was already confirmed for this session.' };

  for (const mat of session.materialsUsed) {
    if (mat.deducted) continue;
    const res = await adjustInventoryStockSafe({
      itemId: mat.inventoryItemId,
      batchId: mat.batchId,
      type: 'Treatment Session Issue',
      quantityDelta: -Math.abs(mat.quantity),
      reason: `Issued for session ${session.referenceNumber}`,
      referenceId: session.referenceNumber,
      branchId: session.branchId,
    });
    if (!res.ok) return { ok: false, error: res.error };
  }

  await db.treatmentSessions.update(session.id, {
    inventoryDeducted: true,
    materialsUsed: session.materialsUsed.map((m) => ({ ...m, deducted: true })),
    updatedAt: nowISO(),
  });
  return { ok: true };
}

export async function receivePurchaseOrderItems(
  poId: string,
  receipts: { itemId: string; qtyToReceive: number }[]
): Promise<{ ok: boolean; error?: string }> {
  const po = await db.purchaseOrders.get(poId);
  if (!po) return { ok: false, error: 'Purchase order not found.' };
  if (po.status === 'Cancelled' || po.status === 'Rejected') {
    return { ok: false, error: 'Cannot receive items on a cancelled or rejected purchase order.' };
  }

  for (const r of receipts) {
    const line = po.items.find((i) => i.id === r.itemId);
    if (!line) continue;
    if (r.qtyToReceive < 0) return { ok: false, error: 'Receipt quantity cannot be negative.' };
    if (line.receivedQty + r.qtyToReceive > line.orderedQty) {
      return { ok: false, error: `Cannot over-receive ${line.itemName} (ordered ${line.orderedQty}, already received ${line.receivedQty}).` };
    }
  }

  const ts = nowISO();
  const updatedItems = po.items.map((item) => {
    const r = receipts.find((x) => x.itemId === item.id);
    return r && r.qtyToReceive > 0 ? { ...item, receivedQty: item.receivedQty + r.qtyToReceive } : item;
  });

  for (const r of receipts) {
    if (r.qtyToReceive <= 0) continue;
    const line = po.items.find((i) => i.id === r.itemId);
    if (!line) continue;
    await adjustInventoryStockSafe({
      itemId: line.inventoryItemId,
      type: 'Purchase Receipt',
      quantityDelta: r.qtyToReceive,
      reason: `Goods receipt for ${po.referenceNumber}`,
      referenceId: po.referenceNumber,
      branchId: po.branchId,
    });
  }

  const allReceived = updatedItems.every((i) => i.receivedQty >= i.orderedQty);
  const anyReceived = updatedItems.some((i) => i.receivedQty > 0);
  await db.purchaseOrders.update(po.id, {
    items: updatedItems,
    status: allReceived ? 'Received' : anyReceived ? 'Partially Received' : po.status,
    updatedAt: ts,
  });

  await logActivity('Procurement', 'Goods Receipt', `Recorded receipt on ${po.referenceNumber}`, po.referenceNumber);
  return { ok: true };
}
