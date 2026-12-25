import type {
  AttendanceSession,
  ConsentRecord,
  ConsentCategory,
  FeeDemand,
  NapRecord,
  PickupAuthorization,
  DailyCareEvent,
  MealRecord,
} from '@/types';
import { minutesBetweenHHMM } from '@/utils/format';

export const SAFEGUARDING_HANDOVER_NOTICE =
  "Authorization review required. Follow the centre's established child safeguarding procedures.";

/**
 * Pure business logic helpers — shared by UI workflows and Vitest unit tests.
 */

export function hasClassroomCapacity(currentEnrolled: number, capacity: number): boolean {
  return capacity > 0 && currentEnrolled < capacity;
}

export function isDuplicateActiveEnrollment(
  existingChildIds: string[],
  childId: string
): boolean {
  return existingChildIds.includes(childId);
}

export interface PickupValidationResult {
  valid: boolean;
  reason?: string;
  notice?: string;
}

export function validatePickupAuthorization(
  auth: PickupAuthorization | null | undefined,
  referenceDate: string
): PickupValidationResult {
  if (!auth) {
    return {
      valid: false,
      reason: 'No pickup authorization record selected.',
      notice: SAFEGUARDING_HANDOVER_NOTICE,
    };
  }
  if (auth.status === 'revoked') {
    return {
      valid: false,
      reason: 'Pickup authorization has been revoked.',
      notice: SAFEGUARDING_HANDOVER_NOTICE,
    };
  }
  if (auth.status === 'expired' || auth.endDate < referenceDate) {
    return {
      valid: false,
      reason: 'Pickup authorization has expired.',
      notice: SAFEGUARDING_HANDOVER_NOTICE,
    };
  }
  if (auth.status === 'used' && auth.authorizationType === 'one_time') {
    return {
      valid: false,
      reason: 'One-time pickup authorization has already been used.',
      notice: SAFEGUARDING_HANDOVER_NOTICE,
    };
  }
  if (auth.status === 'pending_review') {
    return {
      valid: false,
      reason: 'Pickup authorization is pending staff review.',
      notice: SAFEGUARDING_HANDOVER_NOTICE,
    };
  }
  if (auth.startDate > referenceDate) {
    return {
      valid: false,
      reason: 'Pickup authorization is not yet active.',
      notice: SAFEGUARDING_HANDOVER_NOTICE,
    };
  }
  return { valid: true };
}

export function canCheckInChild(
  existingSessions: AttendanceSession[],
  childId: string,
  date: string
): { allowed: boolean; reason?: string } {
  const openSession = existingSessions.find(
    (s) =>
      s.childId === childId &&
      s.date === date &&
      (s.status === 'checked_in' || s.status === 'late_arrival') &&
      !s.checkOutTime
  );
  if (openSession) {
    return {
      allowed: false,
      reason: 'An open attendance session already exists for this child today.',
    };
  }
  return { allowed: true };
}

export function canCheckOutChild(
  session: AttendanceSession | null | undefined,
  auth: PickupAuthorization | null | undefined,
  referenceDate: string
): { allowed: boolean; reason?: string; notice?: string } {
  if (!session) {
    return { allowed: false, reason: 'No active check-in session found for this child.' };
  }
  if (session.checkOutTime || session.status === 'checked_out') {
    return { allowed: false, reason: 'This attendance session has already been checked out.' };
  }
  if (session.status !== 'checked_in' && session.status !== 'late_arrival') {
    return { allowed: false, reason: 'Child is not currently recorded as checked in.' };
  }
  const pickupCheck = validatePickupAuthorization(auth, referenceDate);
  if (!pickupCheck.valid) {
    return { allowed: false, reason: pickupCheck.reason, notice: pickupCheck.notice };
  }
  return { allowed: true };
}

export function calculateLateMinutes(expectedHHMM: string, actualHHMM: string, thresholdMins = 0): number {
  const diff = minutesBetweenHHMM(expectedHHMM, actualHHMM);
  return diff > thresholdMins ? diff : 0;
}

export function calculateAttendanceDurationMins(checkInHHMM?: string, checkOutHHMM?: string): number {
  if (!checkInHHMM || !checkOutHHMM) return 0;
  return Math.max(0, minutesBetweenHHMM(checkInHHMM, checkOutHHMM));
}

export function calculateNapDurationMins(restStart: string, restEnd?: string): { valid: boolean; mins: number; error?: string } {
  if (!restEnd) return { valid: true, mins: 0 };
  const diff = minutesBetweenHHMM(restStart, restEnd);
  if (diff <= 0) {
    return { valid: false, mins: 0, error: 'Rest end time must be after rest start time.' };
  }
  if (diff > 360) {
    return { valid: false, mins: 0, error: 'Please verify unusually long nap duration (> 6 hours).' };
  }
  return { valid: true, mins: diff };
}

export function isConsentGranted(
  records: ConsentRecord[],
  childId: string,
  category: ConsentCategory,
  referenceDate: string
): boolean {
  const relevant = records
    .filter((r) => r.childId === childId && r.category === category)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  if (relevant.length === 0) return false;
  const latest = relevant[0];
  if (latest.status === 'withdrawn' || latest.decision !== 'granted') return false;
  if (latest.expiryDate && latest.expiryDate < referenceDate) return false;
  return true;
}

export function canPublishMediaForChildren(
  records: ConsentRecord[],
  childIds: string[],
  referenceDate: string
): { allowed: boolean; missingChildIds: string[] } {
  const missing = childIds.filter(
    (cid) => !isConsentGranted(records, cid, 'parent_only_media', referenceDate)
  );
  return { allowed: missing.length === 0, missingChildIds: missing };
}

export function calculateExtendedCareBilling(
  standardDepartureHHMM: string,
  recordedDepartureHHMM: string,
  gracePeriodMins: number,
  hourlyRatePaise: number
): { rawExtensionMins: number; billableMins: number; calculatedAmountPaise: number } {
  const raw = Math.max(0, minutesBetweenHHMM(standardDepartureHHMM, recordedDepartureHHMM));
  const billable = Math.max(0, raw - Math.max(0, gracePeriodMins));
  const amount = Math.round((billable / 60) * Math.max(0, hourlyRatePaise));
  return {
    rawExtensionMins: raw,
    billableMins: billable,
    calculatedAmountPaise: amount,
  };
}

export function calculateFeeDemandTotals(demand: Pick<FeeDemand, 'grossAmountPaise' | 'discountPaise' | 'waiverPaise' | 'paidAmountPaise'>): {
  netDemandPaise: number;
  outstandingPaise: number;
  creditPaise: number;
  computedStatus: FeeDemand['status'];
} {
  const net = Math.max(0, demand.grossAmountPaise - demand.discountPaise - demand.waiverPaise);
  const diff = net - demand.paidAmountPaise;
  const outstanding = Math.max(0, diff);
  const credit = diff < 0 ? Math.abs(diff) : 0;
  let computedStatus: FeeDemand['status'] = 'unpaid';
  if (net === 0) computedStatus = 'waived';
  else if (outstanding === 0) computedStatus = 'paid';
  else if (demand.paidAmountPaise > 0) computedStatus = 'partial';
  return {
    netDemandPaise: net,
    outstandingPaise: outstanding,
    creditPaise: credit,
    computedStatus,
  };
}

export function calculateStaffCoverageRatio(childrenPresent: number, staffOnDuty: number, targetRatio: number): {
  ratioDisplay: string;
  numericRatio: number | null;
  status: 'within_target' | 'above_target' | 'no_staff_recorded';
} {
  if (staffOnDuty <= 0) {
    return {
      ratioDisplay: childrenPresent > 0 ? 'No staff recorded' : '0 : 0',
      numericRatio: null,
      status: childrenPresent > 0 ? 'no_staff_recorded' : 'within_target',
    };
  }
  const ratio = childrenPresent / staffOnDuty;
  return {
    ratioDisplay: `${ratio.toFixed(1)} : 1`,
    numericRatio: ratio,
    status: ratio <= targetRatio ? 'within_target' : 'above_target',
  };
}

export function aggregateDailyReportFromRecords(
  session: AttendanceSession | undefined,
  meals: MealRecord[],
  naps: NapRecord[],
  events: DailyCareEvent[]
): {
  attendanceSummary: string;
  mealsSummary: string;
  napSummary: string;
  learningSummary: string;
  moodSummary: string;
} {
  const attendanceSummary = session?.checkInTime
    ? `Checked in at ${session.checkInTime}${session.checkOutTime ? `, checked out at ${session.checkOutTime}` : ' (on site as recorded)'}.`
    : 'Not recorded.';

  const mealsSummary =
    meals.length > 0
      ? meals.map((m) => `${m.mealType}: ${m.foodServed} (${m.intakeObservation})`).join(' · ')
      : 'Not recorded.';

  const napSummary =
    naps.length > 0
      ? naps
          .map((n) =>
            n.restEnd ? `${n.restStart} – ${n.restEnd} (${n.durationMins} mins)` : `Started ${n.restStart} (${n.restStatus})`
          )
          .join(' · ')
      : 'Not recorded.';

  const learningEvents = events.filter((e) => e.eventType === 'learning' || e.eventType === 'outdoor_play');
  const learningSummary =
    learningEvents.length > 0
      ? learningEvents.map((e) => e.description || e.title).join(' · ')
      : 'Not recorded.';

  const moodEvents = events.filter((e) => e.eventType === 'mood');
  const moodSummary =
    moodEvents.length > 0 ? moodEvents.map((e) => e.description || e.title).join(' · ') : 'Not recorded.';

  return { attendanceSummary, mealsSummary, napSummary, learningSummary, moodSummary };
}

export function calculateInventoryStatus(quantity: number, minStock: number): 'in_stock' | 'low_stock' | 'out_of_stock' {
  if (quantity <= 0) return 'out_of_stock';
  if (quantity <= minStock) return 'low_stock';
  return 'in_stock';
}

export function validateChronologicalTime(startHHMM: string, endHHMM: string): boolean {
  return minutesBetweenHHMM(startHHMM, endHHMM) > 0;
}
