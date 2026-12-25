import { describe, expect, it } from 'vitest';
import {
  hasClassroomCapacity,
  isDuplicateActiveEnrollment,
  validatePickupAuthorization,
  canCheckInChild,
  canCheckOutChild,
  calculateLateMinutes,
  calculateAttendanceDurationMins,
  calculateNapDurationMins,
  isConsentGranted,
  canPublishMediaForChildren,
  calculateExtendedCareBilling,
  calculateFeeDemandTotals,
  calculateStaffCoverageRatio,
  aggregateDailyReportFromRecords,
  calculateInventoryStatus,
  validateChronologicalTime,
  SAFEGUARDING_HANDOVER_NOTICE,
} from '@/services/business.service';
import { validateBackupPayload } from '@/services/backup.service';
import type { AttendanceSession, ConsentRecord, PickupAuthorization } from '@/types';

const baseMeta = {
  createdAt: '2026-12-01T08:00:00Z',
  updatedAt: '2026-12-01T08:00:00Z',
  createdBy: 'TEST',
  updatedBy: 'TEST',
};

describe('Classroom & Enrollment Rules', () => {
  it('checks classroom capacity accurately', () => {
    expect(hasClassroomCapacity(15, 16)).toBe(true);
    expect(hasClassroomCapacity(16, 16)).toBe(false);
    expect(hasClassroomCapacity(0, 0)).toBe(false);
  });

  it('detects duplicate active child enrollment', () => {
    expect(isDuplicateActiveEnrollment(['CH-001', 'CH-002'], 'CH-001')).toBe(true);
    expect(isDuplicateActiveEnrollment(['CH-001', 'CH-002'], 'CH-003')).toBe(false);
  });
});

describe('Pickup Authorization & Handover Safeguarding Rules', () => {
  const validAuth: PickupAuthorization = {
    ...baseMeta,
    id: 'PA-1',
    authCode: 'PKU-1',
    childId: 'CH-1',
    personName: 'Demo Parent',
    relationship: 'Mother',
    contactRef: '0000',
    authorizationType: 'regular',
    startDate: '2026-04-01',
    endDate: '2027-03-31',
    parentApprovalRef: 'APR-1',
    verificationNotes: '',
    status: 'active',
  };

  it('allows valid active authorization', () => {
    expect(validatePickupAuthorization(validAuth, '2026-12-21').valid).toBe(true);
  });

  it('rejects expired authorization with safeguarding notice', () => {
    const res = validatePickupAuthorization({ ...validAuth, endDate: '2026-12-01' }, '2026-12-21');
    expect(res.valid).toBe(false);
    expect(res.notice).toBe(SAFEGUARDING_HANDOVER_NOTICE);
  });

  it('rejects revoked authorization with safeguarding notice', () => {
    const res = validatePickupAuthorization({ ...validAuth, status: 'revoked' }, '2026-12-21');
    expect(res.valid).toBe(false);
    expect(res.notice).toBe(SAFEGUARDING_HANDOVER_NOTICE);
  });

  it('prevents reusing one-time authorization', () => {
    const res = validatePickupAuthorization(
      { ...validAuth, authorizationType: 'one_time', status: 'used' },
      '2026-12-21'
    );
    expect(res.valid).toBe(false);
    expect(res.reason).toContain('already been used');
  });

  it('prevents check-out with invalid authorization', () => {
    const session: AttendanceSession = {
      ...baseMeta,
      id: 'ATT-1',
      childId: 'CH-1',
      branchId: 'BR-1',
      classroomId: 'CLS-1',
      date: '2026-12-21',
      expectedArrival: '09:00',
      expectedDeparture: '13:00',
      checkInTime: '08:55',
      lateArrivalMinutes: 0,
      latePickupMinutes: 0,
      status: 'checked_in',
    };
    const res = canCheckOutChild(session, { ...validAuth, status: 'revoked' }, '2026-12-21');
    expect(res.allowed).toBe(false);
    expect(res.notice).toBe(SAFEGUARDING_HANDOVER_NOTICE);
  });
});

describe('Attendance & Daily Care Calculations', () => {
  it('prevents duplicate open check-in', () => {
    const sessions: AttendanceSession[] = [
      {
        ...baseMeta,
        id: 'ATT-1',
        childId: 'CH-1',
        branchId: 'BR-1',
        classroomId: 'CLS-1',
        date: '2026-12-21',
        expectedArrival: '09:00',
        expectedDeparture: '13:00',
        checkInTime: '09:02',
        lateArrivalMinutes: 0,
        latePickupMinutes: 0,
        status: 'checked_in',
      },
    ];
    expect(canCheckInChild(sessions, 'CH-1', '2026-12-21').allowed).toBe(false);
    expect(canCheckInChild(sessions, 'CH-2', '2026-12-21').allowed).toBe(true);
  });

  it('calculates late arrival and attendance duration', () => {
    expect(calculateLateMinutes('09:00', '09:20', 15)).toBe(20);
    expect(calculateLateMinutes('09:00', '09:10', 15)).toBe(0);
    expect(calculateAttendanceDurationMins('09:00', '13:30')).toBe(270);
  });

  it('validates chronological nap duration and rejects invalid range', () => {
    expect(calculateNapDurationMins('13:30', '14:45')).toEqual({ valid: true, mins: 75 });
    expect(calculateNapDurationMins('14:45', '13:30').valid).toBe(false);
    expect(validateChronologicalTime('09:00', '10:00')).toBe(true);
    expect(validateChronologicalTime('10:00', '09:00')).toBe(false);
  });

  it('aggregates daily report with "Not recorded." when observations are missing', () => {
    const agg = aggregateDailyReportFromRecords(undefined, [], [], []);
    expect(agg.attendanceSummary).toBe('Not recorded.');
    expect(agg.mealsSummary).toBe('Not recorded.');
    expect(agg.napSummary).toBe('Not recorded.');
    expect(agg.learningSummary).toBe('Not recorded.');
  });
});

describe('Consent & Media Publication Checks', () => {
  const consents: ConsentRecord[] = [
    {
      ...baseMeta,
      id: 'C-1',
      childId: 'CH-1',
      guardianId: 'G-1',
      category: 'parent_only_media',
      decision: 'granted',
      effectiveDate: '2026-04-01',
      policyVersion: 'v2026.1',
      recordedBy: 'Admin',
      status: 'active',
    },
    {
      ...baseMeta,
      id: 'C-2',
      childId: 'CH-2',
      guardianId: 'G-2',
      category: 'parent_only_media',
      decision: 'withdrawn',
      effectiveDate: '2026-04-01',
      policyVersion: 'v2026.1',
      recordedBy: 'Admin',
      status: 'withdrawn',
    },
  ];

  it('respects granted and withdrawn consent decisions', () => {
    expect(isConsentGranted(consents, 'CH-1', 'parent_only_media', '2026-12-21')).toBe(true);
    expect(isConsentGranted(consents, 'CH-2', 'parent_only_media', '2026-12-21')).toBe(false);
    expect(isConsentGranted(consents, 'CH-3', 'parent_only_media', '2026-12-21')).toBe(false);
  });

  it('blocks media publication when any linked child lacks consent', () => {
    const res = canPublishMediaForChildren(consents, ['CH-1', 'CH-2'], '2026-12-21');
    expect(res.allowed).toBe(false);
    expect(res.missingChildIds).toEqual(['CH-2']);
  });
});

describe('Daycare Billing, Finance, Coverage, Inventory & Backup', () => {
  it('calculates extended care billing with grace period', () => {
    const res = calculateExtendedCareBilling('17:30', '18:45', 15, 15000);
    expect(res.rawExtensionMins).toBe(75);
    expect(res.billableMins).toBe(60);
    expect(res.calculatedAmountPaise).toBe(15000);
  });

  it('calculates net fee demand, partial payment, and excess account credit', () => {
    const partial = calculateFeeDemandTotals({
      grossAmountPaise: 400000,
      discountPaise: 50000,
      waiverPaise: 0,
      paidAmountPaise: 150000,
    });
    expect(partial.netDemandPaise).toBe(350000);
    expect(partial.outstandingPaise).toBe(200000);
    expect(partial.creditPaise).toBe(0);
    expect(partial.computedStatus).toBe('partial');

    const overpaid = calculateFeeDemandTotals({
      grossAmountPaise: 400000,
      discountPaise: 0,
      waiverPaise: 0,
      paidAmountPaise: 450000,
    });
    expect(overpaid.outstandingPaise).toBe(0);
    expect(overpaid.creditPaise).toBe(50000);
    expect(overpaid.computedStatus).toBe('paid');
  });

  it('calculates classroom staff coverage ratio', () => {
    expect(calculateStaffCoverageRatio(12, 2, 8).status).toBe('within_target');
    expect(calculateStaffCoverageRatio(12, 1, 8).status).toBe('above_target');
    expect(calculateStaffCoverageRatio(5, 0, 8).status).toBe('no_staff_recorded');
  });

  it('computes inventory stock status', () => {
    expect(calculateInventoryStatus(0, 5)).toBe('out_of_stock');
    expect(calculateInventoryStatus(3, 5)).toBe('low_stock');
    expect(calculateInventoryStatus(10, 5)).toBe('in_stock');
  });

  it('validates backup payload schema strictly', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ appId: 'wrong', schemaVersion: 1, tables: {} }).valid).toBe(false);
    expect(
      validateBackupPayload({
        appId: 'poeage-littlesteps360',
        schemaVersion: 1,
        exportedAt: '2026-12-21T00:00:00Z',
        tables: { children: [] },
      }).valid
    ).toBe(true);
  });
});
