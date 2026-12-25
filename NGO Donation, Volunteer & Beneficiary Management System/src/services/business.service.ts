import { db } from '@/database/db';
import { amountInWordsINR } from '@/utils/currency';
import { calcMinutesBetween, getFinancialYear, makeRef, uuid } from '@/utils/format';
import type {
  Donation,
  DonationPledge,
  DonationReceipt,
  DonationRefund,
  Fund,
  FundTransaction,
  InventoryItem,
  JournalLine,
  RecurringDonation,
  VolunteerAttendance,
} from '@/types/models';

export async function logActivity(
  module: string,
  action: string,
  summary: string,
  entityRef?: string,
  actor = 'Kavitha Subramanian',
  role = 'super_admin'
): Promise<void> {
  await db.activityLogs.add({
    id: uuid(),
    timestamp: new Date().toISOString(),
    actor,
    role,
    action,
    module,
    entityRef,
    summary,
  });
}

/** Pure calculation: campaign progress (%) safely handling zero target */
export function calcCampaignProgress(
  confirmedPaise: number,
  refundsPaise: number,
  targetPaise: number
): { netRaisedPaise: number; percent: number; remainingPaise: number } {
  const netRaisedPaise = Math.max(0, confirmedPaise - refundsPaise);
  if (targetPaise <= 0) {
    return { netRaisedPaise, percent: 0, remainingPaise: 0 };
  }
  const percent = Number(((netRaisedPaise / targetPaise) * 100).toFixed(1));
  const remainingPaise = Math.max(0, targetPaise - netRaisedPaise);
  return { netRaisedPaise, percent, remainingPaise };
}

/** Pure calculation: Fund balance from opening + transactions */
export function calcFundBalance(fund: Fund, txs: FundTransaction[]) {
  let receipts = 0;
  let refunds = 0;
  let expenses = 0;
  let transfersIn = 0;
  let transfersOut = 0;
  for (const t of txs) {
    if (t.fundId !== fund.id || t.archived) continue;
    if (t.type === 'Receipt') receipts += t.amountPaise;
    else if (t.type === 'Refund') refunds += t.amountPaise;
    else if (t.type === 'Expense') expenses += t.amountPaise;
    else if (t.type === 'Transfer In') transfersIn += t.amountPaise;
    else if (t.type === 'Transfer Out') transfersOut += t.amountPaise;
  }
  const availablePaise =
    fund.openingBalancePaise + receipts + transfersIn - refunds - expenses - transfersOut;
  return {
    openingPaise: fund.openingBalancePaise,
    receiptsPaise: receipts,
    refundsPaise: refunds,
    expensesPaise: expenses,
    transfersInPaise: transfersIn,
    transfersOutPaise: transfersOut,
    availablePaise,
  };
}

/** Pure validation: double-entry journal must balance & have >= 2 valid lines */
export function validateJournalLines(lines: JournalLine[]): {
  valid: boolean;
  totalDebit: number;
  totalCredit: number;
  error?: string;
} {
  if (lines.length < 2) {
    return { valid: false, totalDebit: 0, totalCredit: 0, error: 'At least 2 journal lines are required.' };
  }
  let totalDebit = 0;
  let totalCredit = 0;
  for (const line of lines) {
    if (!line.accountId) {
      return { valid: false, totalDebit, totalCredit, error: 'Every line must reference an account.' };
    }
    if (line.debitPaise < 0 || line.creditPaise < 0) {
      return { valid: false, totalDebit, totalCredit, error: 'Debit and credit values cannot be negative.' };
    }
    totalDebit += line.debitPaise;
    totalCredit += line.creditPaise;
  }
  if (totalDebit === 0 || totalDebit !== totalCredit) {
    return {
      valid: false,
      totalDebit,
      totalCredit,
      error: 'Total debit must equal total credit and be greater than zero.',
    };
  }
  return { valid: true, totalDebit, totalCredit };
}

/** Pure validation: prevent negative stock */
export function canIssueStock(item: InventoryItem, quantity: number): { allowed: boolean; error?: string } {
  if (quantity <= 0) return { allowed: false, error: 'Quantity must be greater than zero.' };
  if (item.expiryDate && new Date(item.expiryDate) < new Date()) {
    return { allowed: false, error: 'Cannot distribute expired inventory item.' };
  }
  if (item.availableStock - item.reservedStock < quantity && item.availableStock < quantity) {
    return {
      allowed: false,
      error: `Insufficient stock. Available: ${item.availableStock} ${item.unit}.`,
    };
  }
  return { allowed: true };
}

/** Pure calculation: next receipt number scoped to financial year */
export function nextReceiptNumber(existing: DonationReceipt[], financialYear: string, prefix = 'POEAGE-RCP'): string {
  const fyKey = financialYear.replace('FY ', '');
  const matching = existing.filter((r) => r.financialYear === financialYear);
  const seq = matching.length + 1;
  return `${prefix}/${fyKey}/${String(seq).padStart(4, '0')}`;
}

/** Pure calculation: prevent duplicate recurring instalment date */
export function shouldGenerateInstalment(schedule: RecurringDonation, targetDate: string): boolean {
  if (schedule.status !== 'Active') return false;
  return !schedule.instalmentsGenerated.includes(targetDate);
}

/** Pure validation: volunteer attendance overlap & hours */
export function validateAttendanceEntry(
  entry: { volunteerId: string; date: string; checkIn: string; checkOut: string; breakMinutes: number },
  existing: VolunteerAttendance[]
): { valid: boolean; totalMinutes: number; error?: string } {
  const raw = calcMinutesBetween(entry.checkIn, entry.checkOut, 0);
  if (raw <= 0) {
    return { valid: false, totalMinutes: 0, error: 'Check-out time must be after check-in time.' };
  }
  const totalMinutes = calcMinutesBetween(entry.checkIn, entry.checkOut, entry.breakMinutes);
  if (totalMinutes <= 0) {
    return { valid: false, totalMinutes: 0, error: 'Break duration cannot exceed shift length.' };
  }
  const overlap = existing.some(
    (a) =>
      !a.archived &&
      a.approved &&
      a.volunteerId === entry.volunteerId &&
      a.date === entry.date &&
      !(entry.checkOut <= a.checkIn || entry.checkIn >= a.checkOut)
  );
  if (overlap) {
    return { valid: false, totalMinutes, error: 'Overlaps with an existing approved attendance record.' };
  }
  return { valid: true, totalMinutes };
}

/** Pure calculation: unique beneficiaries assisted */
export function countUniqueBeneficiaries(records: { beneficiaryId: string; status: string; archived?: boolean }[]): number {
  const set = new Set<string>();
  for (const r of records) {
    if (!r.archived && r.status === 'Delivered') {
      set.add(r.beneficiaryId);
    }
  }
  return set.size;
}

/** Pure calculation: pledge remaining balance */
export function calcPledgeRemaining(pledge: DonationPledge): number {
  return Math.max(0, pledge.pledgedAmountPaise - pledge.fulfilledAmountPaise);
}

/** Transactional: Confirm a pending donation, credit fund, and issue receipt */
export async function confirmDonationWithReceipt(donationId: string): Promise<DonationReceipt> {
  return db.transaction(
    'rw',
    [db.donations, db.donationReceipts, db.fundTransactions, db.donors, db.organizations, db.activityLogs],
    async () => {
      const donation = await db.donations.get(donationId);
      if (!donation) throw new Error('Donation not found.');
      if (donation.status === 'Confirmed' && donation.receiptId) {
        const existing = await db.donationReceipts.get(donation.receiptId);
        if (existing) return existing;
      }
      if (donation.status === 'Cancelled' || donation.status === 'Refunded') {
        throw new Error(`Cannot confirm a ${donation.status.toLowerCase()} donation.`);
      }
      const org = (await db.organizations.toArray())[0];
      const donor = await db.donors.get(donation.donorId);
      const allReceipts = await db.donationReceipts.toArray();
      const rNum = nextReceiptNumber(allReceipts, donation.financialYear, org?.receiptPrefix ?? 'POEAGE-RCP');
      const now = new Date().toISOString();
      const receiptId = uuid();

      const receipt: DonationReceipt = {
        id: receiptId,
        ref: rNum,
        receiptNumber: rNum,
        donationId: donation.id,
        donorId: donation.donorId,
        donorNameSnapshot: donation.anonymous ? 'Anonymous Donor' : donor?.name ?? 'Valued Donor',
        donorAddressSnapshot: donor ? `${donor.city}, ${donor.district}, ${donor.state}` : 'Tamil Nadu, India',
        donationDate: donation.donationDate,
        amountPaise: donation.amountPaise,
        amountInWords: amountInWordsINR(donation.amountPaise),
        purpose: donation.purpose,
        paymentMethod: donation.paymentMethod,
        transactionRef: donation.transactionRef,
        financialYear: donation.financialYear,
        issuedDate: now.slice(0, 10),
        authorizedSignatory: org?.authorizedSignatory ?? 'Managing Trustee',
        orgNameSnapshot: org?.name ?? 'Nila Social Welfare Foundation',
        orgAddressSnapshot: org ? `${org.address}, ${org.city}, ${org.state} - ${org.pinCode}` : '',
        orgRegSnapshot: org?.registrationRef ?? 'DEMO-REG',
        status: 'Issued',
        reissueCount: 0,
        createdAt: now,
        updatedAt: now,
        createdBy: 'emp-001',
        updatedBy: 'emp-001',
        archived: false,
        version: 1,
      };

      await db.donationReceipts.put(receipt);
      await db.donations.update(donation.id, {
        status: 'Confirmed',
        receiptId,
        receiptStatus: 'Issued',
        updatedAt: now,
      });

      // Prevent duplicate fund credit for the same donation
      const existingTx = await db.fundTransactions
        .where('sourceRefId')
        .equals(donation.id)
        .filter((t) => t.type === 'Receipt')
        .first();
      if (!existingTx) {
        await db.fundTransactions.put({
          id: uuid(),
          ref: makeRef('FTX', Date.now() % 100000, 5),
          fundId: donation.fundId,
          date: donation.donationDate,
          type: 'Receipt',
          amountPaise: donation.amountPaise,
          sourceRefType: 'donation',
          sourceRefId: donation.id,
          description: `Confirmed donation ${donation.ref}`,
          createdAt: now,
          updatedAt: now,
          createdBy: 'emp-001',
          updatedBy: 'emp-001',
          archived: false,
          version: 1,
        });
      }

      await logActivity('Donations', 'Confirmed & Issued Receipt', `Confirmed ${donation.ref} and issued ${rNum}`, donation.ref);
      return receipt;
    }
  );
}

/** Transactional: Record refund reversing donation impact without deleting history */
export async function refundDonation(donationId: string, reason: string): Promise<DonationRefund> {
  return db.transaction(
    'rw',
    [db.donations, db.donationReceipts, db.donationRefunds, db.fundTransactions, db.activityLogs],
    async () => {
      const donation = await db.donations.get(donationId);
      if (!donation) throw new Error('Donation not found.');
      if (donation.status !== 'Confirmed') {
        throw new Error('Only confirmed donations can be refunded.');
      }
      const now = new Date().toISOString();
      const refund: DonationRefund = {
        id: uuid(),
        ref: makeRef('RFD', Math.floor(Math.random() * 9000) + 1000, 4),
        donationId: donation.id,
        donorId: donation.donorId,
        fundId: donation.fundId,
        amountPaise: donation.amountPaise,
        refundDate: now.slice(0, 10),
        reason: reason || 'Refund recorded (demo)',
        paymentMethod: donation.paymentMethod,
        refundRef: `REF-${Date.now().toString().slice(-6)}`,
        approvedBy: 'emp-006',
        status: 'Completed',
        createdAt: now,
        updatedAt: now,
        createdBy: 'emp-001',
        updatedBy: 'emp-001',
        archived: false,
        version: 1,
      };
      await db.donationRefunds.put(refund);
      await db.donations.update(donation.id, {
        status: 'Refunded',
        receiptStatus: 'Cancelled',
        updatedAt: now,
      });
      if (donation.receiptId) {
        await db.donationReceipts.update(donation.receiptId, {
          status: 'Cancelled',
          cancelReason: refund.reason,
          updatedAt: now,
        });
      }
      await db.fundTransactions.put({
        id: uuid(),
        ref: makeRef('FRF', Math.floor(Math.random() * 9000) + 1000, 4),
        fundId: donation.fundId,
        date: refund.refundDate,
        type: 'Refund',
        amountPaise: donation.amountPaise,
        sourceRefType: 'refund',
        sourceRefId: donation.id,
        description: `Refund reversal for ${donation.ref}: ${refund.reason}`,
        createdAt: now,
        updatedAt: now,
        createdBy: 'emp-001',
        updatedBy: 'emp-001',
        archived: false,
        version: 1,
      });
      await logActivity('Donations', 'Refund Recorded', `Refunded ${donation.ref} (${refund.ref})`, refund.ref);
      return refund;
    }
  );
}

/** Check volunteer certificate eligibility (at least 10 approved hours) */
export function isCertificateEligible(approvedMinutes: number, minHours = 10): boolean {
  return approvedMinutes >= minHours * 60;
}

/** Export donation summary helper */
export function getDonationFY(dateStr: string): string {
  return getFinancialYear(dateStr);
}

export type DonationLite = Pick<Donation, 'amountPaise' | 'status' | 'archived' | 'campaignId' | 'donorId'>;
