import { db, type PoeageHospitalDatabase } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import type {
  CreditNote,
  InsuranceClaim,
  InsuranceSettlement,
  Invoice,
  InvoiceLine,
  InvoiceStatus,
  Payment,
  PaymentAllocation,
  PaymentMethod,
  Refund,
} from '@/types/models';
import type { RoleCode } from '@/types/permissions';
import { calculateInvoiceLine, calculateInvoiceTotals, type RoundingPolicy } from '@/utils/money';
import { logActivity } from './auditService';

export function deriveInvoiceStatus(
  inv: Pick<Invoice, 'status' | 'netAmountPaise' | 'paidAmountPaise' | 'creditAmountPaise' | 'dueDate'>,
  todayStr = new Date().toISOString().slice(0, 10)
): InvoiceStatus {
  if (inv.status === 'Draft' || inv.status === 'Cancelled') return inv.status;
  if (inv.creditAmountPaise >= inv.netAmountPaise && inv.netAmountPaise > 0) return 'Credited';
  const settled = inv.paidAmountPaise + inv.creditAmountPaise;
  if (settled >= inv.netAmountPaise && inv.netAmountPaise > 0) return 'Paid';
  if (settled > 0) return 'Partially Paid';
  if (inv.dueDate && inv.dueDate < todayStr) return 'Overdue';
  return 'Issued';
}

export interface CreateInvoiceInput {
  patientId: string;
  branchId: string;
  encounterId?: string;
  admissionId?: string;
  departmentId?: string;
  invoiceDate?: string;
  dueDate?: string;
  category: Invoice['category'];
  lines: Array<{
    serviceItemId?: string;
    sourceRefKey?: string;
    category: Invoice['category'];
    description: string;
    quantity: number;
    unitPricePaise: number;
    discountPaise: number;
    taxRatePercent: number;
  }>;
  asDraft?: boolean;
  paymentTerms?: string;
  notes?: string;
}

export async function createInvoice(
  input: CreateInvoiceInput,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Invoice> {
  if (input.lines.length === 0) {
    throw new Error('Invoice must have at least one line item.');
  }

  const seenSourceKeys = new Set<string>();
  for (const l of input.lines) {
    if (l.quantity <= 0) throw new Error('Line quantity must be greater than zero.');
    if (l.unitPricePaise < 0) throw new Error('Unit price cannot be negative.');
    if (l.discountPaise < 0 || l.discountPaise > l.quantity * l.unitPricePaise) {
      throw new Error(`Invalid discount on line "${l.description}".`);
    }
    if (l.sourceRefKey) {
      if (seenSourceKeys.has(l.sourceRefKey)) {
        throw new Error(`Duplicate service charge blocked (${l.sourceRefKey}).`);
      }
      seenSourceKeys.add(l.sourceRefKey);
    }
  }

  const now = new Date().toISOString();
  const invDate = input.invoiceDate || now.slice(0, 10);

  return database.transaction(
    'rw',
    [database.invoices, database.referenceCounters, database.appSettings, database.activityLogs],
    async () => {
      const settings = await database.appSettings.get('singleton');
      const rounding: RoundingPolicy = settings?.billing.roundingPolicy ?? 'exact_paise';

      const computedLines: InvoiceLine[] = input.lines.map((l) => {
        const c = calculateInvoiceLine({
          quantity: l.quantity,
          unitPricePaise: l.unitPricePaise,
          discountPaise: l.discountPaise,
          taxRatePercent: l.taxRatePercent,
        });
        return {
          id: crypto.randomUUID(),
          serviceItemId: l.serviceItemId,
          sourceRefKey: l.sourceRefKey,
          category: l.category,
          description: l.description,
          quantity: l.quantity,
          unitPricePaise: l.unitPricePaise,
          discountPaise: c.discountPaise,
          taxRatePercent: l.taxRatePercent,
          lineSubtotalPaise: c.lineSubtotalPaise,
          taxAmountPaise: c.taxAmountPaise,
          lineTotalPaise: c.lineTotalPaise,
        };
      });

      const totals = calculateInvoiceTotals(
        computedLines.map((l) => ({
          quantity: l.quantity,
          unitPricePaise: l.unitPricePaise,
          discountPaise: l.discountPaise,
          taxRatePercent: l.taxRatePercent,
        })),
        rounding
      );

      const ref = await generateNextReference('invoice', new Date(invDate).getFullYear(), database);
      const initialStatus: InvoiceStatus = input.asDraft ? 'Draft' : 'Issued';

      const invoice: Invoice = {
        id: crypto.randomUUID(),
        referenceNumber: ref,
        patientId: input.patientId,
        branchId: input.branchId,
        encounterId: input.encounterId,
        admissionId: input.admissionId,
        departmentId: input.departmentId,
        invoiceDate: invDate,
        dueDate: input.dueDate || invDate,
        category: input.category,
        lines: computedLines,
        subtotalPaise: totals.subtotalPaise,
        discountPaise: totals.discountPaise,
        taxPaise: totals.taxPaise,
        roundOffPaise: totals.roundOffPaise,
        netAmountPaise: totals.netAmountPaise,
        paidAmountPaise: 0,
        creditAmountPaise: 0,
        balancePaise: totals.netAmountPaise,
        paymentTerms: input.paymentTerms || settings?.billing.defaultPaymentTerms || 'Due on Receipt (Demo)',
        notes: input.notes,
        status: initialStatus,
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };

      await database.invoices.add(invoice);
      await logActivity(
        {
          module: 'Billing',
          action: input.asDraft ? 'Draft Invoice Created' : 'Invoice Issued',
          recordId: invoice.id,
          recordReference: invoice.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: invoice.branchId,
          summary: `Created ${invoice.referenceNumber} (${invoice.status}) for net amount ${(invoice.netAmountPaise / 100).toFixed(2)} INR.`,
          route: `/billing/${invoice.id}`,
        },
        database
      );
      return invoice;
    }
  );
}

export async function issueDraftInvoice(
  invoiceId: string,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Invoice> {
  const inv = await database.invoices.get(invoiceId);
  if (!inv) throw new Error('Invoice not found.');
  if (inv.status !== 'Draft') throw new Error('Only draft invoices can be issued.');
  const now = new Date().toISOString();
  const nextStatus = deriveInvoiceStatus({ ...inv, status: 'Issued' });
  const updated: Invoice = {
    ...inv,
    status: nextStatus,
    updatedAt: now,
    updatedBy: actor.name,
    revision: inv.revision + 1,
  };
  await database.invoices.put(updated);
  await logActivity(
    {
      module: 'Billing',
      action: 'Invoice Issued',
      recordId: inv.id,
      recordReference: inv.referenceNumber,
      demoUser: actor.name,
      role: actor.role,
      branchId: inv.branchId,
      summary: `Issued draft invoice ${inv.referenceNumber}.`,
      route: `/billing/${inv.id}`,
    },
    database
  );
  return updated;
}

export interface RecordPaymentInput {
  patientId: string;
  invoiceId?: string;
  branchId: string;
  amountPaise: number;
  paymentMethod: PaymentMethod;
  transactionReference?: string;
  counterId?: string;
  paymentDate?: string;
  allowUnallocatedAdvance?: boolean;
  notes?: string;
}

export async function recordPayment(
  input: RecordPaymentInput,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Payment> {
  if (input.amountPaise <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }
  const now = new Date().toISOString();
  const payDate = input.paymentDate || now.slice(0, 10);

  return database.transaction(
    'rw',
    [
      database.invoices,
      database.payments,
      database.paymentAllocations,
      database.cashCounterSessions,
      database.referenceCounters,
      database.appSettings,
      database.activityLogs,
    ],
    async () => {
      let allocatedPaise = 0;
      let advancePaise = input.amountPaise;

      if (input.invoiceId) {
        const inv = await database.invoices.get(input.invoiceId);
        if (!inv) throw new Error('Target invoice not found.');
        if (inv.status === 'Cancelled' || inv.status === 'Draft') {
          throw new Error(`Cannot record payment against a "${inv.status}" invoice.`);
        }
        if (input.amountPaise > inv.balancePaise && !input.allowUnallocatedAdvance) {
          throw new Error(
            `Payment amount exceeds invoice outstanding balance (${(inv.balancePaise / 100).toFixed(2)}).`
          );
        }

        allocatedPaise = Math.min(input.amountPaise, inv.balancePaise);
        advancePaise = Math.max(0, input.amountPaise - allocatedPaise);

        const newPaid = inv.paidAmountPaise + allocatedPaise;
        const newBalance = Math.max(0, inv.netAmountPaise - newPaid - inv.creditAmountPaise);
        const derivedStatus = deriveInvoiceStatus({
          status: inv.status,
          netAmountPaise: inv.netAmountPaise,
          paidAmountPaise: newPaid,
          creditAmountPaise: inv.creditAmountPaise,
          dueDate: inv.dueDate,
        });

        await database.invoices.update(inv.id, {
          paidAmountPaise: newPaid,
          balancePaise: newBalance,
          status: derivedStatus,
          updatedAt: now,
          updatedBy: actor.name,
          revision: inv.revision + 1,
        });
      }

      // Link open cash counter session if cash payment
      let openSessionId: string | undefined;
      if (input.paymentMethod === 'Cash') {
        const openSession = await database.cashCounterSessions
          .where('status')
          .equals('Open')
          .filter((s) => !input.counterId || s.counterId === input.counterId)
          .first();
        if (openSession) {
          openSessionId = openSession.id;
          const nextCashReceipts = openSession.cashReceiptsPaise + input.amountPaise;
          const nextExpected =
            openSession.openingBalancePaise +
            nextCashReceipts -
            openSession.cashExpensesPaise -
            openSession.cashRefundsPaise;
          await database.cashCounterSessions.update(openSession.id, {
            cashReceiptsPaise: nextCashReceipts,
            expectedClosingPaise: nextExpected,
            updatedAt: now,
            updatedBy: actor.name,
            revision: openSession.revision + 1,
          });
        }
      }

      const rctRef = await generateNextReference('receipt', new Date(payDate).getFullYear(), database);
      const payment: Payment = {
        id: crypto.randomUUID(),
        referenceNumber: rctRef,
        patientId: input.patientId,
        invoiceId: input.invoiceId,
        branchId: input.branchId,
        paymentDate: payDate,
        amountPaise: input.amountPaise,
        allocatedAmountPaise: allocatedPaise,
        unallocatedAdvancePaise: advancePaise,
        paymentMethod: input.paymentMethod,
        transactionReference: input.transactionReference,
        counterId: input.counterId,
        counterSessionId: openSessionId,
        receivedBy: actor.name,
        notes: input.notes,
        status: 'Completed',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.payments.add(payment);

      if (input.invoiceId && allocatedPaise > 0) {
        const alloc: PaymentAllocation = {
          id: crypto.randomUUID(),
          paymentId: payment.id,
          invoiceId: input.invoiceId,
          amountPaise: allocatedPaise,
          allocatedAt: now,
          branchId: input.branchId,
          status: 'Active',
          createdAt: now,
          updatedAt: now,
          createdBy: actor.name,
          updatedBy: actor.name,
          archivedAt: null,
          revision: 1,
        };
        await database.paymentAllocations.add(alloc);
      }

      await logActivity(
        {
          module: 'Payments',
          action: 'Payment Recorded',
          recordId: payment.id,
          recordReference: payment.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: input.branchId,
          summary: `Recorded ${payment.referenceNumber} (${payment.paymentMethod}) for ${(payment.amountPaise / 100).toFixed(2)} INR.`,
          route: '/payments',
        },
        database
      );

      return payment;
    }
  );
}

export async function recordRefund(
  input: {
    paymentId: string;
    amountPaise: number;
    reason: string;
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Refund> {
  if (input.amountPaise <= 0) throw new Error('Refund amount must be positive.');
  const now = new Date().toISOString();

  return database.transaction(
    'rw',
    [
      database.payments,
      database.paymentAllocations,
      database.invoices,
      database.refunds,
      database.cashCounterSessions,
      database.referenceCounters,
      database.appSettings,
      database.activityLogs,
    ],
    async () => {
      const payment = await database.payments.get(input.paymentId);
      if (!payment) throw new Error('Payment not found.');
      if (payment.status === 'Refunded') throw new Error('Payment has already been refunded.');
      if (input.amountPaise > payment.amountPaise) {
        throw new Error('Refund amount cannot exceed original payment amount.');
      }

      if (payment.invoiceId) {
        const inv = await database.invoices.get(payment.invoiceId);
        if (inv) {
          const deduct = Math.min(inv.paidAmountPaise, input.amountPaise);
          const nextPaid = inv.paidAmountPaise - deduct;
          const nextBalance = Math.max(0, inv.netAmountPaise - nextPaid - inv.creditAmountPaise);
          const nextStatus = deriveInvoiceStatus({
            status: 'Issued',
            netAmountPaise: inv.netAmountPaise,
            paidAmountPaise: nextPaid,
            creditAmountPaise: inv.creditAmountPaise,
            dueDate: inv.dueDate,
          });
          await database.invoices.update(inv.id, {
            paidAmountPaise: nextPaid,
            balancePaise: nextBalance,
            status: nextStatus,
            updatedAt: now,
            updatedBy: actor.name,
            revision: inv.revision + 1,
          });
        }
      }

      if (payment.paymentMethod === 'Cash' && payment.counterSessionId) {
        const sess = await database.cashCounterSessions.get(payment.counterSessionId);
        if (sess && sess.status === 'Open') {
          const nextRef = sess.cashRefundsPaise + input.amountPaise;
          await database.cashCounterSessions.update(sess.id, {
            cashRefundsPaise: nextRef,
            expectedClosingPaise:
              sess.openingBalancePaise + sess.cashReceiptsPaise - sess.cashExpensesPaise - nextRef,
            updatedAt: now,
            updatedBy: actor.name,
            revision: sess.revision + 1,
          });
        }
      }

      await database.payments.update(payment.id, {
        status: 'Refunded',
        updatedAt: now,
        updatedBy: actor.name,
        revision: payment.revision + 1,
      });

      const refund: Refund = {
        id: crypto.randomUUID(),
        referenceNumber: `RFD-${now.slice(0, 4)}-${String(Date.now()).slice(-5)}`,
        paymentId: payment.id,
        invoiceId: payment.invoiceId,
        patientId: payment.patientId,
        branchId: payment.branchId,
        refundDate: now.slice(0, 10),
        amountPaise: input.amountPaise,
        refundMethod: payment.paymentMethod,
        reason: input.reason,
        status: 'Processed',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.refunds.add(refund);

      await logActivity(
        {
          module: 'Payments',
          action: 'Refund Processed',
          recordId: refund.id,
          recordReference: refund.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: payment.branchId,
          summary: `Processed refund ${refund.referenceNumber} against ${payment.referenceNumber}.`,
          route: '/payments',
        },
        database
      );

      return refund;
    }
  );
}

export async function issueCreditNote(
  input: {
    invoiceId: string;
    amountPaise: number;
    reason: string;
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<CreditNote> {
  if (input.amountPaise <= 0) throw new Error('Credit note amount must be positive.');
  const now = new Date().toISOString();

  return database.transaction(
    'rw',
    [database.invoices, database.creditNotes, database.referenceCounters, database.appSettings, database.activityLogs],
    async () => {
      const inv = await database.invoices.get(input.invoiceId);
      if (!inv) throw new Error('Invoice not found.');
      if (inv.status === 'Draft' || inv.status === 'Cancelled') {
        throw new Error(`Cannot issue credit note for a "${inv.status}" invoice.`);
      }
      if (input.amountPaise > inv.balancePaise) {
        throw new Error('Credit note amount cannot exceed remaining invoice balance.');
      }

      const nextCredit = inv.creditAmountPaise + input.amountPaise;
      const nextBalance = Math.max(0, inv.netAmountPaise - inv.paidAmountPaise - nextCredit);
      const nextStatus = deriveInvoiceStatus({
        status: inv.status,
        netAmountPaise: inv.netAmountPaise,
        paidAmountPaise: inv.paidAmountPaise,
        creditAmountPaise: nextCredit,
        dueDate: inv.dueDate,
      });

      await database.invoices.update(inv.id, {
        creditAmountPaise: nextCredit,
        balancePaise: nextBalance,
        status: nextStatus,
        updatedAt: now,
        updatedBy: actor.name,
        revision: inv.revision + 1,
      });

      const ref = await generateNextReference('creditNote', new Date().getFullYear(), database);
      const cn: CreditNote = {
        id: crypto.randomUUID(),
        referenceNumber: ref,
        invoiceId: inv.id,
        patientId: inv.patientId,
        branchId: inv.branchId,
        creditDate: now.slice(0, 10),
        amountPaise: input.amountPaise,
        reason: input.reason,
        status: 'Applied',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.creditNotes.add(cn);

      await logActivity(
        {
          module: 'Billing',
          action: 'Credit Note Applied',
          recordId: cn.id,
          recordReference: cn.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: inv.branchId,
          summary: `Applied credit note ${cn.referenceNumber} to ${inv.referenceNumber}.`,
          route: `/billing/${inv.id}`,
        },
        database
      );

      return cn;
    }
  );
}

/**
 * Approving an insurance claim records approvedAmountPaise ONLY.
 * It intentionally does NOT mark any invoice as Paid.
 */
export async function approveInsuranceClaim(
  claimId: string,
  approvedAmountPaise: number,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<InsuranceClaim> {
  const claim = await database.insuranceClaims.get(claimId);
  if (!claim) throw new Error('Claim not found.');
  if (approvedAmountPaise < 0 || approvedAmountPaise > claim.claimedAmountPaise) {
    throw new Error('Approved amount must be between 0 and claimed amount.');
  }
  const now = new Date().toISOString();
  const status: InsuranceClaim['status'] =
    approvedAmountPaise === 0
      ? 'Rejected'
      : approvedAmountPaise < claim.claimedAmountPaise
        ? 'Partially Approved'
        : 'Approved';

  const updated: InsuranceClaim = {
    ...claim,
    approvedAmountPaise,
    status,
    updatedAt: now,
    updatedBy: actor.name,
    revision: claim.revision + 1,
  };
  await database.insuranceClaims.put(updated);
  await logActivity(
    {
      module: 'Insurance',
      action: `Claim ${status}`,
      recordId: claim.id,
      recordReference: claim.referenceNumber,
      demoUser: actor.name,
      role: actor.role,
      branchId: claim.branchId,
      summary: `Claim ${claim.referenceNumber} marked ${status} (invoice balances unchanged until explicit settlement).`,
      route: '/insurance',
    },
    database
  );
  return updated;
}

/**
 * Explicitly records a simulated insurance settlement and allocates payment to the linked invoice.
 */
export async function settleInsuranceClaim(
  input: {
    claimId: string;
    amountPaise: number;
    referenceText: string;
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<InsuranceSettlement> {
  if (input.amountPaise <= 0) throw new Error('Settlement amount must be positive.');
  const now = new Date().toISOString();

  return database.transaction(
    'rw',
    [
      database.insuranceClaims,
      database.insuranceSettlements,
      database.invoices,
      database.payments,
      database.paymentAllocations,
      database.referenceCounters,
      database.appSettings,
      database.activityLogs,
    ],
    async () => {
      const claim = await database.insuranceClaims.get(input.claimId);
      if (!claim) throw new Error('Insurance claim not found.');
      if (claim.status !== 'Approved' && claim.status !== 'Partially Approved' && claim.status !== 'Settled') {
        throw new Error('Claim must be approved before recording settlement.');
      }
      const remainingAppr = claim.approvedAmountPaise - claim.settledAmountPaise;
      if (input.amountPaise > remainingAppr) {
        throw new Error('Settlement exceeds remaining approved claim amount.');
      }

      let paymentId: string | undefined;
      if (claim.invoiceId) {
        const inv = await database.invoices.get(claim.invoiceId);
        if (inv) {
          if (input.amountPaise > inv.balancePaise) {
            throw new Error('Settlement exceeds invoice outstanding balance.');
          }
          const pay = await recordPayment(
            {
              patientId: claim.patientId,
              invoiceId: inv.id,
              branchId: claim.branchId ?? inv.branchId ?? 'br-erode',
              amountPaise: input.amountPaise,
              paymentMethod: 'Insurance Allocation — Simulated',
              transactionReference: input.referenceText,
              notes: `Insurance settlement for ${claim.referenceNumber}`,
            },
            actor,
            database
          );
          paymentId = pay.id;
        }
      }

      const nextSettled = claim.settledAmountPaise + input.amountPaise;
      await database.insuranceClaims.update(claim.id, {
        settledAmountPaise: nextSettled,
        status: nextSettled >= claim.approvedAmountPaise ? 'Settled' : claim.status,
        updatedAt: now,
        updatedBy: actor.name,
        revision: claim.revision + 1,
      });

      const settlement: InsuranceSettlement = {
        id: crypto.randomUUID(),
        claimId: claim.id,
        invoiceId: claim.invoiceId,
        settlementDate: now.slice(0, 10),
        amountPaise: input.amountPaise,
        referenceText: input.referenceText,
        paymentId,
        branchId: claim.branchId,
        status: 'Settled',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.insuranceSettlements.add(settlement);
      return settlement;
    }
  );
}
