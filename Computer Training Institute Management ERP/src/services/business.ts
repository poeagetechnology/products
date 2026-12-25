import type {
  AssessmentAttempt,
  AttendanceRecord,
  ComputerAsset,
  FeeDemand,
  LabReservation,
  PlacementOffer,
  Question,
  WorkstationAllocation,
} from '@/types/models';

// ── Time overlap helper ───────────────────────────────────────────────────────
export function timesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && startB < endA;
}

// ── Lab reservation conflict detection ────────────────────────────────────────
export function hasLabReservationConflict(
  candidate: Pick<LabReservation, 'labId' | 'date' | 'startTime' | 'endTime'>,
  existing: LabReservation[]
): boolean {
  return existing.some(
    (r) =>
      r.labId === candidate.labId &&
      r.date === candidate.date &&
      r.approvalStatus !== 'Cancelled' &&
      r.approvalStatus !== 'Rejected' &&
      timesOverlap(candidate.startTime, candidate.endTime, r.startTime, r.endTime)
  );
}

// ── Workstation allocation conflict detection ─────────────────────────────────
export function checkWorkstationAllocationConflict(
  candidate: Pick<WorkstationAllocation, 'computerAssetId' | 'studentId' | 'date' | 'startTime' | 'endTime'>,
  asset: ComputerAsset | undefined,
  existing: WorkstationAllocation[]
): { valid: boolean; reason?: string } {
  if (!asset) {
    return { valid: false, reason: 'Computer asset not found.' };
  }
  if (['Under Maintenance', 'Faulty', 'Out of Service', 'Retired'].includes(asset.status)) {
    return {
      valid: false,
      reason: `Workstation ${asset.workstationNo} is currently "${asset.status}" and unavailable for allocation.`,
    };
  }
  const pcConflict = existing.some(
    (a) =>
      a.computerAssetId === candidate.computerAssetId &&
      a.date === candidate.date &&
      a.status !== 'Released' &&
      a.status !== 'Cancelled' &&
      timesOverlap(candidate.startTime, candidate.endTime, a.startTime, a.endTime)
  );
  if (pcConflict) {
    return {
      valid: false,
      reason: `Workstation ${asset.workstationNo} already has an overlapping booking on ${candidate.date}.`,
    };
  }
  const studentConflict = existing.some(
    (a) =>
      a.studentId === candidate.studentId &&
      a.date === candidate.date &&
      a.status !== 'Released' &&
      a.status !== 'Cancelled' &&
      timesOverlap(candidate.startTime, candidate.endTime, a.startTime, a.endTime)
  );
  if (studentConflict) {
    return {
      valid: false,
      reason: `Student already has an overlapping workstation allocation on ${candidate.date}.`,
    };
  }
  return { valid: true };
}

// ── Finance calculations (integer paise) ──────────────────────────────────────
export function calculateNetDemand(
  grossPaise: number,
  discountPaise: number,
  scholarshipPaise: number
): number {
  return Math.max(0, Math.round(grossPaise) - Math.round(discountPaise) - Math.round(scholarshipPaise));
}

export function calculateOutstanding(netDemandPaise: number, paidPaise: number): number {
  return Math.max(0, Math.round(netDemandPaise) - Math.round(paidPaise));
}

export function splitInstallments(netPaise: number, count: number): number[] {
  if (count <= 0) return [];
  const safeNet = Math.max(0, Math.round(netPaise));
  const base = Math.floor(safeNet / count);
  const remainder = safeNet - base * count;
  const plan = Array.from({ length: count }, () => base);
  plan[count - 1] += remainder;
  return plan;
}

export function applyPaymentToDemand(
  demand: FeeDemand,
  paymentAmountPaise: number
): { updatedDemand: FeeDemand; excessCreditPaise: number } {
  const safePayment = Math.max(0, Math.round(paymentAmountPaise));
  const remaining = Math.max(0, demand.netAmountPaise - demand.paidAmountPaise);
  const allocated = Math.min(safePayment, remaining);
  const excessCreditPaise = Math.max(0, safePayment - remaining);
  const newPaid = demand.paidAmountPaise + allocated;
  const newBalance = Math.max(0, demand.netAmountPaise - newPaid);
  return {
    updatedDemand: {
      ...demand,
      paidAmountPaise: newPaid,
      balancePaise: newBalance,
      status: newBalance === 0 ? 'Paid' : newPaid > 0 ? 'Partially Paid' : demand.status,
      updatedAt: new Date().toISOString(),
    },
    excessCreditPaise,
  };
}

// ── Attendance & Practical Hours ──────────────────────────────────────────────
export function calculateAttendancePercentage(
  records: Pick<AttendanceRecord, 'status'>[],
  countLateAsPresent = true,
  excludeApprovedLeave = true
): number | null {
  const eligible = excludeApprovedLeave
    ? records.filter((r) => r.status !== 'Approved Leave' && r.status !== 'Excused')
    : records;
  if (eligible.length === 0) return null;
  const present = eligible.filter(
    (r) => r.status === 'Present' || (countLateAsPresent && r.status === 'Late')
  ).length;
  return Number(((present / eligible.length) * 100).toFixed(1));
}

export function calculatePracticalCompletionPct(
  verifiedHours: number,
  requiredHours: number
): number | null {
  if (!requiredHours || requiredHours <= 0) return null;
  return Number(Math.min(100, (Math.max(0, verifiedHours) / requiredHours) * 100).toFixed(1));
}

// ── Assessment Scoring (with optional negative marking) ───────────────────────
export function scoreAssessmentAttempt(
  questions: Pick<Question, 'id' | 'correctAnswer' | 'marks' | 'negativeMarks'>[],
  responses: Record<string, string>,
  negativeMarking: boolean,
  passMarks: number
): { score: number; maxMarks: number; percentage: number; passed: boolean } {
  const maxMarks = questions.reduce((sum, q) => sum + q.marks, 0);
  let rawScore = 0;
  for (const q of questions) {
    const answer = responses[q.id];
    if (!answer) continue;
    if (answer === q.correctAnswer) {
      rawScore += q.marks;
    } else if (negativeMarking) {
      rawScore -= q.negativeMarks;
    }
  }
  const score = Math.max(0, Number(rawScore.toFixed(2)));
  const percentage = maxMarks > 0 ? Number(((score / maxMarks) * 100).toFixed(1)) : 0;
  return { score, maxMarks, percentage, passed: score >= passMarks };
}

// ── Placement Rate (unique placed students / eligible cohort) ─────────────────
export function calculatePlacementRate(
  offers: Pick<PlacementOffer, 'studentId' | 'stage'>[],
  eligibleCohortSize: number
): number | null {
  if (!eligibleCohortSize || eligibleCohortSize <= 0) return null;
  const uniquePlaced = new Set(
    offers
      .filter((o) => o.stage === 'Offer Accepted' || o.stage === 'Joined')
      .map((o) => o.studentId)
  );
  return Number(((uniquePlaced.size / eligibleCohortSize) * 100).toFixed(1));
}

// ── Inventory Stock Guard ─────────────────────────────────────────────────────
export function applyStockDelta(currentQty: number, delta: number): { valid: boolean; newQty: number; reason?: string } {
  const next = currentQty + delta;
  if (next < 0) {
    return { valid: false, newQty: currentQty, reason: 'Insufficient stock. Negative stock is prevented.' };
  }
  return { valid: true, newQty: next };
}

// ── Trainer Hourly Earnings ───────────────────────────────────────────────────
export function calculateHourlyEarnings(verifiedHours: number, hourlyRatePaise: number): number {
  if (verifiedHours <= 0 || hourlyRatePaise <= 0) return 0;
  return Math.round(verifiedHours * hourlyRatePaise);
}

// ── Marketing CPA / CPL ───────────────────────────────────────────────────────
export function calculateCostPerMetric(spendPaise: number, count: number): number | null {
  if (!count || count <= 0) return null;
  return Math.round(spendPaise / count);
}

// ── Course Completion Eligibility Checklist ───────────────────────────────────
export interface EligibilityInput {
  theoryCompletionPct: number;
  verifiedPracticalHours: number;
  requiredPracticalHours: number;
  attendancePct: number | null;
  minAttendancePct: number;
  projectEvaluated: boolean;
  assessmentScorePct: number | null;
  minPassPct: number;
}

export function checkCompletionEligibility(input: EligibilityInput) {
  const practicalPct = calculatePracticalCompletionPct(
    input.verifiedPracticalHours,
    input.requiredPracticalHours
  );
  const checks = [
    { label: 'Theory Syllabus ≥ 80%', passed: input.theoryCompletionPct >= 80, detail: `${input.theoryCompletionPct}%` },
    {
      label: 'Practical Hours Verified ≥ 80%',
      passed: practicalPct === null ? true : practicalPct >= 80,
      detail: practicalPct === null ? 'N/A (No practical req.)' : `${input.verifiedPracticalHours}/${input.requiredPracticalHours} hrs (${practicalPct}%)`,
    },
    {
      label: `Attendance ≥ ${input.minAttendancePct}%`,
      passed: input.attendancePct === null ? true : input.attendancePct >= input.minAttendancePct,
      detail: input.attendancePct === null ? 'N/A' : `${input.attendancePct}%`,
    },
    { label: 'Capstone Project Evaluated', passed: input.projectEvaluated, detail: input.projectEvaluated ? 'Evaluated' : 'Pending' },
    {
      label: `Assessment Score ≥ ${input.minPassPct}%`,
      passed: input.assessmentScorePct === null ? false : input.assessmentScorePct >= input.minPassPct,
      detail: input.assessmentScorePct === null ? 'No evidence' : `${input.assessmentScorePct}%`,
    },
  ];
  return {
    eligible: checks.every((c) => c.passed),
    checks,
  };
}

// ── Backup validation ─────────────────────────────────────────────────────────
export function validateBackupPayload(payload: unknown): { valid: boolean; reason?: string } {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'Backup file must be a valid JSON object.' };
  }
  const obj = payload as Record<string, unknown>;
  if (!obj.app || obj.app !== 'Poeage TechAcademy360') {
    return { valid: false, reason: 'Incompatible backup: missing Poeage TechAcademy360 identifier.' };
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > 1) {
    return { valid: false, reason: 'Incompatible schema version.' };
  }
  if (!obj.data || typeof obj.data !== 'object') {
    return { valid: false, reason: 'Backup payload is missing the data section.' };
  }
  return { valid: true };
}

// ── Attempt Expiry Check ──────────────────────────────────────────────────────
export function isAttemptExpired(attempt: Pick<AssessmentAttempt, 'deadlineAt' | 'status'>): boolean {
  if (attempt.status !== 'In Progress') return false;
  return new Date(attempt.deadlineAt).getTime() <= Date.now();
}
