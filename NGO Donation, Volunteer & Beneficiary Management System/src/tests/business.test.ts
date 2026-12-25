import { describe, expect, it, beforeAll } from 'vitest';
import { amountInWordsINR, fromPaise, toPaise } from '@/utils/currency';
import { sanitizeCsvCell } from '@/utils/format';
import {
  calcCampaignProgress,
  calcFundBalance,
  calcPledgeRemaining,
  canIssueStock,
  confirmDonationWithReceipt,
  countUniqueBeneficiaries,
  isCertificateEligible,
  nextReceiptNumber,
  refundDonation,
  shouldGenerateInstalment,
  validateAttendanceEntry,
  validateJournalLines,
} from '@/services/business.service';
import { canApproveFinance, hasPermission } from '@/app/permissions';
import { validateBackupPayload } from '@/database/backup';
import { db } from '@/database/db';
import { ensureSeeded } from '@/database/seed';
import type { Fund, InventoryItem, RecurringDonation, VolunteerAttendance } from '@/types/models';

describe('Currency & formatting helpers', () => {
  it('converts rupees to integer paise safely', () => {
    expect(toPaise(10.25)).toBe(1025);
    expect(toPaise(0.1 + 0.2)).toBe(30);
    expect(fromPaise(15050)).toBe(150.5);
  });

  it('formats INR amount in words', () => {
    expect(amountInWordsINR(toPaise(12500))).toBe('Twelve Thousand Five Hundred Rupees Only');
    expect(amountInWordsINR(0)).toBe('Zero Rupees Only');
  });

  it('sanitizes CSV formula injection characters', () => {
    expect(sanitizeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(sanitizeCsvCell('+cmd|calc')).toBe("'+cmd|calc");
    expect(sanitizeCsvCell('Coimbatore')).toBe('Coimbatore');
  });
});

describe('Campaign, pledge & fund calculations', () => {
  it('calculates campaign progress net of refunds and handles zero target', () => {
    expect(calcCampaignProgress(500000, 100000, 800000)).toEqual({
      netRaisedPaise: 400000,
      percent: 50,
      remainingPaise: 400000,
    });
    expect(calcCampaignProgress(500000, 0, 0)).toEqual({
      netRaisedPaise: 500000,
      percent: 0,
      remainingPaise: 0,
    });
  });

  it('calculates pledge remaining balance safely', () => {
    expect(
      calcPledgeRemaining({
        pledgedAmountPaise: 100000,
        fulfilledAmountPaise: 40000,
      } as any)
    ).toBe(60000);
    expect(
      calcPledgeRemaining({
        pledgedAmountPaise: 100000,
        fulfilledAmountPaise: 150000,
      } as any)
    ).toBe(0);
  });

  it('calculates fund balance accurately across receipts, refunds, expenses & transfers', () => {
    const fund = { id: 'f1', openingBalancePaise: 100000 } as Fund;
    const txs = [
      { fundId: 'f1', archived: false, type: 'Receipt', amountPaise: 50000 },
      { fundId: 'f1', archived: false, type: 'Refund', amountPaise: 10000 },
      { fundId: 'f1', archived: false, type: 'Expense', amountPaise: 25000 },
      { fundId: 'f1', archived: false, type: 'Transfer In', amountPaise: 15000 },
      { fundId: 'f1', archived: false, type: 'Transfer Out', amountPaise: 5000 },
      { fundId: 'other', archived: false, type: 'Receipt', amountPaise: 99999 },
    ] as any[];
    const bal = calcFundBalance(fund, txs);
    expect(bal.availablePaise).toBe(125000);
  });
});

describe('Accounting, inventory & volunteer rules', () => {
  it('validates double-entry journal lines must balance', () => {
    expect(
      validateJournalLines([
        { accountId: 'a1', debitPaise: 5000, creditPaise: 0 },
        { accountId: 'a2', debitPaise: 0, creditPaise: 5000 },
      ]).valid
    ).toBe(true);
    expect(
      validateJournalLines([
        { accountId: 'a1', debitPaise: 5000, creditPaise: 0 },
        { accountId: 'a2', debitPaise: 0, creditPaise: 4000 },
      ]).valid
    ).toBe(false);
    expect(validateJournalLines([{ accountId: 'a1', debitPaise: 100, creditPaise: 0 }]).valid).toBe(false);
  });

  it('prevents negative or expired stock distribution', () => {
    const item = {
      availableStock: 10,
      reservedStock: 0,
      unit: 'Kit',
      expiryDate: '2099-01-01',
    } as InventoryItem;
    expect(canIssueStock(item, 5).allowed).toBe(true);
    expect(canIssueStock(item, 15).allowed).toBe(false);
    expect(canIssueStock({ ...item, expiryDate: '2020-01-01' }, 1).allowed).toBe(false);
  });

  it('prevents duplicate recurring instalment dates', () => {
    const sch = {
      status: 'Active',
      instalmentsGenerated: ['2026-12-01'],
    } as RecurringDonation;
    expect(shouldGenerateInstalment(sch, '2026-12-01')).toBe(false);
    expect(shouldGenerateInstalment(sch, '2027-01-01')).toBe(true);
  });

  it('generates financial-year scoped receipt numbers', () => {
    const existing = [
      { financialYear: 'FY 2026-27' },
      { financialYear: 'FY 2026-27' },
      { financialYear: 'FY 2025-26' },
    ] as any[];
    expect(nextReceiptNumber(existing, 'FY 2026-27', 'POEAGE-RCP')).toBe('POEAGE-RCP/2026-27/0003');
  });

  it('validates volunteer attendance hours and overlap detection', () => {
    const existing: VolunteerAttendance[] = [
      {
        volunteerId: 'v1',
        date: '2026-12-20',
        checkIn: '09:00',
        checkOut: '13:00',
        approved: true,
        archived: false,
      } as VolunteerAttendance,
    ];
    expect(
      validateAttendanceEntry(
        { volunteerId: 'v1', date: '2026-12-20', checkIn: '11:00', checkOut: '15:00', breakMinutes: 0 },
        existing
      ).valid
    ).toBe(false);
    const ok = validateAttendanceEntry(
      { volunteerId: 'v1', date: '2026-12-20', checkIn: '14:00', checkOut: '18:00', breakMinutes: 30 },
      existing
    );
    expect(ok.valid).toBe(true);
    expect(ok.totalMinutes).toBe(210);
  });

  it('counts unique delivered beneficiaries and checks certificate eligibility', () => {
    expect(
      countUniqueBeneficiaries([
        { beneficiaryId: 'b1', status: 'Delivered' },
        { beneficiaryId: 'b1', status: 'Delivered' },
        { beneficiaryId: 'b2', status: 'Requested' },
        { beneficiaryId: 'b3', status: 'Delivered' },
      ])
    ).toBe(2);
    expect(isCertificateEligible(600, 10)).toBe(true);
    expect(isCertificateEligible(599, 10)).toBe(false);
  });

  it('enforces demo role permissions and validates backup payloads', () => {
    expect(hasPermission('super_admin', 'manage_settings')).toBe(true);
    expect(hasPermission('trustee', 'approve')).toBe(false);
    expect(canApproveFinance('finance_manager')).toBe(true);
    expect(canApproveFinance('field_officer')).toBe(false);
    expect(validateBackupPayload({ app: 'WRONG' }).valid).toBe(false);
    expect(validateBackupPayload({ app: 'Poeage NGO Manager', data: {} }).valid).toBe(true);
  });
});

describe('IndexedDB seed & transactional donation lifecycle', () => {
  beforeAll(async () => {
    await ensureSeeded(true);
  });

  it('seeds all required core NGO entity counts', async () => {
    expect(await db.organizations.count()).toBe(1);
    expect(await db.branches.count()).toBeGreaterThanOrEqual(5);
    expect(await db.employees.count()).toBeGreaterThanOrEqual(30);
    expect(await db.donors.count()).toBeGreaterThanOrEqual(200);
    expect(await db.donations.count()).toBeGreaterThanOrEqual(500);
    expect(await db.beneficiaries.count()).toBeGreaterThanOrEqual(300);
    expect(await db.volunteers.count()).toBeGreaterThanOrEqual(150);
    expect(await db.programs.count()).toBeGreaterThanOrEqual(12);
    expect(await db.projects.count()).toBeGreaterThanOrEqual(30);
    expect(await db.documentBlobs.count()).toBeGreaterThanOrEqual(25);
  });

  it('confirms a pending donation with receipt and reverses cleanly on refund', async () => {
    const pending = await db.donations.filter((d) => d.status === 'Pending Confirmation').first();
    expect(pending).toBeDefined();
    if (!pending) return;

    const receipt = await confirmDonationWithReceipt(pending.id);
    expect(receipt.status).toBe('Issued');
    const updated = await db.donations.get(pending.id);
    expect(updated?.status).toBe('Confirmed');

    const refund = await refundDonation(pending.id, 'Unit test reversal');
    expect(refund.status).toBe('Completed');
    const afterRefund = await db.donations.get(pending.id);
    expect(afterRefund?.status).toBe('Refunded');
  });
});
