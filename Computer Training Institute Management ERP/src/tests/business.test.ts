import { describe, it, expect } from 'vitest';
import {
  timesOverlap,
  hasLabReservationConflict,
  checkWorkstationAllocationConflict,
  calculateNetDemand,
  calculateOutstanding,
  splitInstallments,
  applyPaymentToDemand,
  calculateAttendancePercentage,
  calculatePracticalCompletionPct,
  scoreAssessmentAttempt,
  calculatePlacementRate,
  applyStockDelta,
  calculateHourlyEarnings,
  calculateCostPerMetric,
  checkCompletionEligibility,
  validateBackupPayload,
} from '@/services/business';
import type { ComputerAsset, FeeDemand, LabReservation, WorkstationAllocation } from '@/types/models';

const baseMeta = {
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  createdBy: 'test',
  updatedBy: 'test',
};

describe('Poeage TechAcademy360 Business Rules', () => {
  it('detects time overlaps accurately', () => {
    expect(timesOverlap('09:00', '11:00', '10:00', '12:00')).toBe(true);
    expect(timesOverlap('09:00', '11:00', '11:00', '13:00')).toBe(false);
    expect(timesOverlap('14:00', '16:00', '09:00', '11:00')).toBe(false);
  });

  it('prevents overlapping lab reservations while ignoring cancelled ones', () => {
    const existing: LabReservation[] = [
      {
        id: 'R1', reservationNo: 'LR-1', labId: 'LAB-1', branchId: 'BR-1',
        courseId: 'C1', batchId: 'B1', trainerId: 'T1', requiredWorkstations: 10,
        date: '2026-12-22', startTime: '09:00', endTime: '11:00',
        purpose: 'Regular practical class', approvalStatus: 'Approved', ...baseMeta,
      },
      {
        id: 'R2', reservationNo: 'LR-2', labId: 'LAB-1', branchId: 'BR-1',
        courseId: 'C1', batchId: 'B2', trainerId: 'T2', requiredWorkstations: 10,
        date: '2026-12-22', startTime: '14:00', endTime: '16:00',
        purpose: 'Coding practice', approvalStatus: 'Cancelled', ...baseMeta,
      },
    ];
    expect(hasLabReservationConflict({ labId: 'LAB-1', date: '2026-12-22', startTime: '10:00', endTime: '12:00' }, existing)).toBe(true);
    expect(hasLabReservationConflict({ labId: 'LAB-1', date: '2026-12-22', startTime: '14:30', endTime: '15:30' }, existing)).toBe(false);
  });

  it('blocks workstation allocation when PC is under maintenance or already booked', () => {
    const maintPC: ComputerAsset = {
      id: 'PC-1', assetId: 'A1', code: 'WS-01', name: 'WS 1', labId: 'L1', branchId: 'B1',
      workstationNo: 'WS-01', row: 1, col: 1, manufacturer: 'Dell', model: 'OptiPlex',
      processor: 'i5', ramGB: 16, storageType: 'NVMe SSD', storageGB: 512, graphics: 'UHD',
      os: 'Win11', serialNo: 'SN1', purchaseDate: '2024-01-01', purchaseCostPaise: 5000000,
      warrantyExpiry: '2027-01-01', lastServiceDate: '2026-01-01', condition: 'Requires Maintenance',
      status: 'Under Maintenance', ...baseMeta,
    };
    const res1 = checkWorkstationAllocationConflict(
      { computerAssetId: 'PC-1', studentId: 'S1', date: '2026-12-22', startTime: '09:00', endTime: '11:00' },
      maintPC,
      []
    );
    expect(res1.valid).toBe(false);

    const goodPC = { ...maintPC, status: 'Available' as const, condition: 'Good' as const };
    const allocs: WorkstationAllocation[] = [
      {
        id: 'W1', studentId: 'S2', labId: 'L1', computerAssetId: 'PC-1', workstationNo: 'WS-01',
        date: '2026-12-22', startTime: '09:00', endTime: '11:00',
        allocationType: 'Scheduled practical session', status: 'Allocated', ...baseMeta,
      },
    ];
    expect(checkWorkstationAllocationConflict(
      { computerAssetId: 'PC-1', studentId: 'S1', date: '2026-12-22', startTime: '10:00', endTime: '12:00' },
      goodPC,
      allocs
    ).valid).toBe(false);
    expect(checkWorkstationAllocationConflict(
      { computerAssetId: 'PC-1', studentId: 'S2', date: '2026-12-22', startTime: '10:00', endTime: '12:00' },
      goodPC,
      []
    ).valid).toBe(true);
  });

  it('handles integer paise fee calculations, installments, and partial payments', () => {
    expect(calculateNetDemand(1000000, 100000, 50000)).toBe(850000);
    expect(calculateOutstanding(850000, 900000)).toBe(0);
    expect(splitInstallments(100000, 3)).toEqual([33333, 33333, 33334]);

    const demand: FeeDemand = {
      id: 'D1', demandNo: 'INV-1', studentId: 'S1', enrollmentId: 'E1', branchId: 'B1',
      category: 'Tuition', description: 'Course', dueDate: '2026-12-01',
      grossAmountPaise: 100000, discountPaise: 0, scholarshipPaise: 0,
      netAmountPaise: 100000, paidAmountPaise: 0, balancePaise: 100000, status: 'Due', ...baseMeta,
    };
    const partial = applyPaymentToDemand(demand, 40000);
    expect(partial.updatedDemand.status).toBe('Partially Paid');
    expect(partial.updatedDemand.balancePaise).toBe(60000);
    expect(partial.excessCreditPaise).toBe(0);

    const overpay = applyPaymentToDemand(partial.updatedDemand, 75000);
    expect(overpay.updatedDemand.status).toBe('Paid');
    expect(overpay.updatedDemand.balancePaise).toBe(0);
    expect(overpay.excessCreditPaise).toBe(15000);
  });

  it('calculates attendance and practical hours safely with zero denominators', () => {
    expect(calculateAttendancePercentage([])).toBeNull();
    expect(calculateAttendancePercentage([
      { status: 'Present' }, { status: 'Late' }, { status: 'Absent' }, { status: 'Approved Leave' },
    ])).toBe(66.7);
    expect(calculatePracticalCompletionPct(20, 0)).toBeNull();
    expect(calculatePracticalCompletionPct(45, 60)).toBe(75);
  });

  it('scores assessments with negative marking accurately', () => {
    const qs = [
      { id: 'q1', correctAnswer: 'A', marks: 2, negativeMarks: 0.5 },
      { id: 'q2', correctAnswer: 'B', marks: 2, negativeMarks: 0.5 },
      { id: 'q3', correctAnswer: 'C', marks: 2, negativeMarks: 0.5 },
    ];
    const r = scoreAssessmentAttempt(qs, { q1: 'A', q2: 'X' }, true, 2);
    expect(r.score).toBe(1.5);
    expect(r.maxMarks).toBe(6);
    expect(r.passed).toBe(false);
  });

  it('counts unique placed students and guards negative inventory', () => {
    const rate = calculatePlacementRate(
      [
        { studentId: 'S1', stage: 'Offer Accepted' },
        { studentId: 'S1', stage: 'Joined' },
        { studentId: 'S2', stage: 'Technical Round' },
      ],
      4
    );
    expect(rate).toBe(25);
    expect(applyStockDelta(5, -6).valid).toBe(false);
    expect(applyStockDelta(5, -3)).toEqual({ valid: true, newQty: 2 });
  });

  it('calculates hourly earnings, marketing CPL, eligibility, and backup validation', () => {
    expect(calculateHourlyEarnings(10, 50000)).toBe(500000);
    expect(calculateCostPerMetric(100000, 0)).toBeNull();
    expect(calculateCostPerMetric(100000, 20)).toBe(5000);

    const elig = checkCompletionEligibility({
      theoryCompletionPct: 85,
      verifiedPracticalHours: 50,
      requiredPracticalHours: 60,
      attendancePct: 82,
      minAttendancePct: 75,
      projectEvaluated: true,
      assessmentScorePct: 74,
      minPassPct: 40,
    });
    expect(elig.eligible).toBe(true);

    expect(validateBackupPayload({ app: 'WRONG', schemaVersion: 1, data: {} }).valid).toBe(false);
    expect(validateBackupPayload({ app: 'Poeage TechAcademy360', schemaVersion: 1, data: {} }).valid).toBe(true);
  });
});
