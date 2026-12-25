import { describe, expect, it } from 'vitest';
import {
  calculateAttendancePercentage,
  calculateBatchOccupancy,
  calculateCostPerAdmission,
  calculateCostPerLead,
  calculateLeadConversionRate,
  calculateNetFeeDemand,
  calculateOutstandingBalance,
  calculatePayrollNet,
  calculateRanks,
  canEnrolInBatch,
  detectTimetableConflicts,
  evaluateTestAttempt,
  generateInstallmentAmounts,
  hasDuplicateActiveEnrolment,
  identifyWeakTopics,
  validateDiscount,
} from '@/services/business.service';
import type { CourseEnrolment, TestQuestionSnapshot, TimetableSlot } from '@/types/entities';

describe('Admission & Batch Logic', () => {
  it('calculates lead conversion rate safely with zero denominator', () => {
    expect(calculateLeadConversionRate(0, 0)).toBeNull();
    expect(calculateLeadConversionRate(25, 100)).toBe(25);
  });

  it('calculates batch occupancy and enforces capacity', () => {
    expect(calculateBatchOccupancy(30, 40)).toBe(75);
    expect(calculateBatchOccupancy(10, 0)).toBeNull();
    expect(canEnrolInBatch({ maxCapacity: 30, status: 'Active' }, 29).allowed).toBe(true);
    expect(canEnrolInBatch({ maxCapacity: 30, status: 'Active' }, 30).allowed).toBe(false);
    expect(canEnrolInBatch({ maxCapacity: 30, status: 'Cancelled' }, 5).allowed).toBe(false);
  });

  it('detects duplicate active enrolments', () => {
    const existing = [
      { studentId: 's1', courseId: 'c1', batchId: 'b1', status: 'Active' },
    ] as CourseEnrolment[];
    expect(hasDuplicateActiveEnrolment(existing, 's1', 'c1', 'b1')).toBe(true);
    expect(hasDuplicateActiveEnrolment(existing, 's1', 'c1', 'b2')).toBe(false);
  });
});

describe('Attendance Calculations', () => {
  it('handles empty records with null (N/A)', () => {
    expect(calculateAttendancePercentage([])).toBeNull();
  });

  it('excludes approved leave and counts late as present by default', () => {
    const records = [
      { status: 'Present' as const },
      { status: 'Late' as const },
      { status: 'Absent' as const },
      { status: 'Approved Leave' as const },
      { status: 'Not Marked' as const },
    ];
    expect(calculateAttendancePercentage(records)).toBe(66.7);
  });
});

describe('Timetable Conflict Detection', () => {
  const existing: TimetableSlot[] = [
    {
      id: 't1',
      createdAt: '',
      updatedAt: '',
      createdBy: '',
      updatedBy: '',
      batchId: 'b1',
      courseId: 'c1',
      subjectId: 's1',
      facultyId: 'f1',
      branchId: 'br1',
      classroomId: 'r1',
      dayOfWeek: 'Mon',
      startTime: '09:00',
      endTime: '11:00',
      sessionType: 'Regular class',
      effectiveFrom: '2026-01-01',
      effectiveTo: '2026-12-31',
      status: 'Active',
    },
  ];

  it('detects faculty, room, and batch overlaps', () => {
    const conflicts = detectTimetableConflicts(
      { dayOfWeek: 'Mon', startTime: '10:00', endTime: '12:00', facultyId: 'f1', classroomId: 'r1', batchId: 'b1' },
      existing
    );
    expect(conflicts.length).toBe(3);
  });

  it('allows non-overlapping slots', () => {
    const conflicts = detectTimetableConflicts(
      { dayOfWeek: 'Mon', startTime: '11:00', endTime: '13:00', facultyId: 'f1', classroomId: 'r1', batchId: 'b1' },
      existing
    );
    expect(conflicts.length).toBe(0);
  });
});

describe('Test Evaluation, Negative Marking & Ranking', () => {
  const snaps: TestQuestionSnapshot[] = [
    {
      questionId: 'q1', version: 1, title: 'Q1', text: 'MCQ', subjectId: 's1', topicName: 'Optics',
      difficulty: 'Easy', type: 'single_mcq', options: [{ id: 'A', text: '1' }, { id: 'B', text: '2' }],
      correctAnswer: 'A', explanation: '', marks: 4, negativeMarks: 1,
    },
    {
      questionId: 'q2', version: 1, title: 'Q2', text: 'Num', subjectId: 's1', topicName: 'Mechanics',
      difficulty: 'Moderate', type: 'numerical', options: [], correctAnswer: '42', numericTolerance: 0.5,
      explanation: '', marks: 4, negativeMarks: 1,
    },
    {
      questionId: 'q3', version: 1, title: 'Q3', text: 'Multi', subjectId: 's1', topicName: 'Optics',
      difficulty: 'Difficult', type: 'multi_mcq', options: [], correctAnswer: 'A,C',
      explanation: '', marks: 4, negativeMarks: 1,
    },
    {
      questionId: 'q4', version: 1, title: 'Q4', text: 'Desc', subjectId: 's1', topicName: 'Essays',
      difficulty: 'Moderate', type: 'descriptive', options: [], correctAnswer: '',
      explanation: '', marks: 10, negativeMarks: 0,
    },
  ];

  it('scores objective, numerical tolerance, multi-correct, and marks descriptive pending', () => {
    const res = evaluateTestAttempt(snaps, { q1: 'B', q2: '42.3', q3: 'C, A', q4: 'My essay' }, true);
    expect(res.correctCount).toBe(2);
    expect(res.incorrectCount).toBe(1);
    expect(res.pendingEvaluationCount).toBe(1);
    expect(res.obtainedMarks).toBe(7); // 4 + 4 - 1
    expect(res.accuracyPercent).toBe(66.7);
  });

  it('supports negative total scores when configured', () => {
    const res = evaluateTestAttempt([snaps[0]], { q1: 'B' }, true);
    expect(res.obtainedMarks).toBe(-1);
  });

  it('computes competition and dense ranks accurately', () => {
    const items = [
      { id: 'a', obtainedMarks: 90 },
      { id: 'b', obtainedMarks: 90 },
      { id: 'c', obtainedMarks: 70 },
    ];
    const comp = calculateRanks(items, 'competition');
    expect(comp.get('a')).toBe(1);
    expect(comp.get('b')).toBe(1);
    expect(comp.get('c')).toBe(3);

    const dense = calculateRanks(items, 'dense');
    expect(dense.get('a')).toBe(1);
    expect(dense.get('b')).toBe(1);
    expect(dense.get('c')).toBe(2);
  });

  it('identifies weak topics below accuracy threshold', () => {
    const weak = identifyWeakTopics([{ responses: { q1: 'B', q2: '42' } }], snaps, 60);
    expect(weak.map((w) => w.topic)).toEqual(['Optics']);
  });
});

describe('Finance, Installments, Marketing & Payroll', () => {
  it('computes net fee demand, outstanding balance, and student credit', () => {
    expect(calculateNetFeeDemand(100000, 10000, 5000)).toBe(85000);
    expect(calculateNetFeeDemand(10000, 12000, 0)).toBe(0);
    expect(calculateOutstandingBalance({ netAmountPaise: 85000, paidAmountPaise: 50000, refundedAmountPaise: 0 })).toEqual({
      outstandingPaise: 35000,
      creditPaise: 0,
    });
    expect(calculateOutstandingBalance({ netAmountPaise: 50000, paidAmountPaise: 60000, refundedAmountPaise: 0 })).toEqual({
      outstandingPaise: 0,
      creditPaise: 10000,
    });
  });

  it('splits installments with rounding remainder in final installment', () => {
    const parts = generateInstallmentAmounts(100000, 3);
    expect(parts).toEqual([33333, 33333, 33334]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(100000);
  });

  it('validates fixed and percentage discounts', () => {
    expect(validateDiscount(100000, 'Percentage', 10)).toEqual({ valid: true, discountPaise: 10000 });
    expect(validateDiscount(100000, 'Percentage', 120).valid).toBe(false);
    expect(validateDiscount(100000, 'Fixed', 150000).valid).toBe(false);
  });

  it('handles marketing CPL/CPA zero denominators and payroll math', () => {
    expect(calculateCostPerLead(500000, 0)).toBeNull();
    expect(calculateCostPerLead(500000, 25)).toBe(20000);
    expect(calculateCostPerAdmission(500000, 5)).toBe(100000);
    expect(
      calculatePayrollNet({ baseEarningsPaise: 3000000, eligibleHours: 10, hourlyRatePaise: 80000, incentivesPaise: 200000, deductionsPaise: 150000 })
    ).toEqual({ hourlyEarningsPaise: 800000, grossPaise: 4000000, netPaise: 3850000 });
  });
});
