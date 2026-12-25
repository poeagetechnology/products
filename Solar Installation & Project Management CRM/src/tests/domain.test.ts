import { describe, expect, it } from 'vitest';
import { calculateSolarEstimate } from '@/domain/solar-estimation/calculations';
import {
  calculateDocumentTotals,
  calculateProjectProfitability,
  deriveInvoiceBalance,
  deriveInvoiceStatus,
  getAgingBucket,
  validateMilestonePercentages,
} from '@/domain/finance/calculations';
import {
  calculateAvailableStock,
  calculateWeightedAverageCost,
  validateGoodsReceiptLine,
  validateMaterialIssue,
  validateMaterialReturn,
} from '@/domain/inventory/calculations';
import { calculateBomShortage, calculateMilestoneProgress, canTransitionProjectStatus } from '@/domain/projects/calculations';
import { getExpiryStatus, getNextMaintenanceDate, getRemainingVisits } from '@/domain/maintenance/calculations';
import { detectAppointmentConflicts } from '@/domain/scheduling/conflicts';
import { escapeCsvCell } from '@/utils/csv';
import { validateBackupPayload } from '@/database/backup/backup';

describe('Solar Estimation Calculations', () => {
  it('calculates DC capacity (kWp) separately from AC inverter capacity (kW)', () => {
    const res = calculateSolarEstimate({
      moduleWattage: 550,
      moduleQty: 10,
      inverterAcKw: 5,
      inverterQty: 1,
      sunHoursPerDay: 4.5,
      performanceFactor: 0.8,
      operatingDaysPerMonth: 30,
      operatingDaysPerYear: 365,
      selfConsumptionPct: 60,
      exportPct: 40,
      variableRatePaise: 750,
      exportCreditPaise: 300,
      equipmentCostPaise: 17300000,
      labourCostPaise: 2500000,
      installationChargesPaise: 1500000,
      transportCostPaise: 500000,
      documentationChargesPaise: 400000,
      maintenancePackagePaise: 0,
      discountPaise: 0,
      demoTaxPct: 12,
    });
    expect(res.dcCapacityKwp).toBe(5.5);
    expect(res.acCapacityKw).toBe(5);
    expect(res.dailyGenerationKwh).toBe(19.8);
    expect(res.monthlyGenerationKwh).toBe(594);
    expect(res.annualSelfConsumedKwh + res.annualExportedKwh).toBeCloseTo(res.annualGenerationKwh, 1);
    expect(res.simplePaybackYears).not.toBeNull();
  });

  it('normalizes self-consumption + export percentages when sum exceeds 100', () => {
    const res = calculateSolarEstimate({
      moduleWattage: 500,
      moduleQty: 4,
      inverterAcKw: 2,
      inverterQty: 1,
      sunHoursPerDay: 4,
      performanceFactor: 0.75,
      operatingDaysPerMonth: 30,
      operatingDaysPerYear: 365,
      selfConsumptionPct: 80,
      exportPct: 80,
      variableRatePaise: 0,
      exportCreditPaise: 0,
      equipmentCostPaise: 1000000,
      labourCostPaise: 0,
      installationChargesPaise: 0,
      transportCostPaise: 0,
      documentationChargesPaise: 0,
      maintenancePackagePaise: 0,
      discountPaise: 0,
      demoTaxPct: 0,
    });
    expect(res.normalizedSelfConsumptionPct + res.normalizedExportPct).toBeCloseTo(100, 1);
    // Zero-benefit payback must be null ("Not available")
    expect(res.simplePaybackYears).toBeNull();
  });
});

describe('Finance Calculations', () => {
  it('computes document totals and demo tax accurately in paise', () => {
    const totals = calculateDocumentTotals([{ quantity: 2, unitPricePaise: 100000, discountPaise: 20000, taxPct: 12 }]);
    expect(totals.subtotalPaise).toBe(200000);
    expect(totals.discountPaise).toBe(20000);
    expect(totals.taxPaise).toBe(21600);
    expect(totals.totalPaise).toBe(201600);
  });

  it('derives invoice balance, status, and aging buckets', () => {
    expect(deriveInvoiceBalance({ totalPaise: 100000, paidPaise: 40000, creditPaise: 10000 })).toBe(50000);
    expect(deriveInvoiceStatus({ totalPaise: 100000, paidPaise: 100000, creditPaise: 0, dueDate: '2026-01-01', status: 'Unpaid' }, '2026-12-23')).toBe('Paid');
    expect(deriveInvoiceStatus({ totalPaise: 100000, paidPaise: 20000, creditPaise: 0, dueDate: '2026-01-01', status: 'Unpaid' }, '2026-12-23')).toBe('Partially Paid');
    expect(deriveInvoiceStatus({ totalPaise: 100000, paidPaise: 0, creditPaise: 0, dueDate: '2026-01-01', status: 'Unpaid' }, '2026-12-23')).toBe('Overdue');
    expect(getAgingBucket('2026-12-10', new Date('2026-12-23')).bucket).toBe('1-30 Days');
  });

  it('validates milestone percentages and computes profitability', () => {
    expect(validateMilestonePercentages([20, 40, 30, 10]).valid).toBe(true);
    expect(validateMilestonePercentages([20, 40, 30]).valid).toBe(false);
    const prof = calculateProjectProfitability({
      contractValuePaise: 1000000,
      estimatedMaterialCostPaise: 600000,
      estimatedLabourCostPaise: 100000,
      estimatedOtherCostPaise: 50000,
      actualConsumedMaterialPaise: 580000,
      postedExpensePaise: 120000,
      invoicedRevenuePaise: 1000000,
      collectedPaise: 800000,
    });
    expect(prof.estimatedMarginPaise).toBe(250000);
    expect(prof.recordedGrossContributionPaise).toBe(300000);
    expect(prof.outstandingReceivablesPaise).toBe(200000);
  });
});

describe('Inventory & Procurement Calculations', () => {
  it('computes available stock and weighted-average cost', () => {
    expect(calculateAvailableStock(50, 12)).toBe(38);
    expect(calculateAvailableStock(5, 10)).toBe(0);
    expect(calculateWeightedAverageCost(10, 1000, 10, 2000)).toBe(1500);
  });

  it('validates material issue, return, and goods receipt lines', () => {
    expect(validateMaterialIssue({ availableStock: 5, approvedQty: 10, alreadyIssuedQty: 2, issueQty: 6 }).valid).toBe(false);
    expect(validateMaterialReturn({ issuedQty: 10, consumedQty: 6, alreadyReturnedQty: 1, returnQty: 4 }).valid).toBe(false);
    expect(validateGoodsReceiptLine({ orderedQty: 10, previouslyReceivedQty: 4, receivedQty: 6, acceptedQty: 5, rejectedQty: 1 }).valid).toBe(true);
    expect(validateGoodsReceiptLine({ orderedQty: 10, previouslyReceivedQty: 4, receivedQty: 7, acceptedQty: 7, rejectedQty: 0 }).valid).toBe(false);
  });
});

describe('Projects, Maintenance, Scheduling, CSV & Backup', () => {
  it('calculates BOM shortage, milestone progress, and guards completion transition', () => {
    expect(calculateBomShortage({ requiredQty: 10, reservedQty: 4, issuedQty: 2, returnedQty: 1 })).toBe(5);
    expect(calculateMilestoneProgress([
      { id: '1', name: 'A', weight: 50, status: 'Completed', dueDate: '2026-12-01' },
      { id: '2', name: 'B', weight: 50, status: 'Pending', dueDate: '2026-12-05' },
    ])).toBe(50);
    expect(canTransitionProjectStatus('Completed', { hasTeam: true, hasScheduledDate: true, materialReadiness: 'Ready', documentationReadiness: 'Pending', progressPct: 100 }).allowed).toBe(false);
  });

  it('computes maintenance recurrence, expiry status, and remaining visits', () => {
    expect(getNextMaintenanceDate('2026-01-15', 'Quarterly')).toBe('2026-04-15');
    expect(getExpiryStatus('2026-12-30', 30, new Date('2026-12-23')).status).toBe('Expiring Soon');
    expect(getRemainingVisits(4, 3)).toBe(1);
  });

  it('detects team appointment overlap conflicts', () => {
    const res = detectAppointmentConflicts(
      { id: 'new', date: '2026-12-25', startTime: '11:00', endTime: '13:00', teamId: 'tm-1', employeeIds: [] },
      [
        {
          id: 'old',
          customerId: 'c1',
          type: 'Installation Work',
          title: 'Existing Work',
          teamId: 'tm-1',
          employeeIds: [],
          date: '2026-12-25',
          startTime: '10:00',
          endTime: '12:00',
          priority: 'High',
          status: 'Scheduled',
          createdAt: '',
          updatedAt: '',
        },
      ]
    );
    expect(res.hasConflict).toBe(true);
  });

  it('prevents CSV formula injection and rejects invalid backups', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(validateBackupPayload({ app: 'WrongApp' }).valid).toBe(false);
    expect(validateBackupPayload({ app: 'Poeage SolarFlow CRM', schemaVersion: 1, exportedAt: '', tables: { branches: [] } }).valid).toBe(true);
  });
});
