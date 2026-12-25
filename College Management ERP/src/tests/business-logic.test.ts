import { describe, it, expect } from 'vitest'
import {
  computeMarkOutcome,
  calculateSGPA,
  calculateCGPA,
  computeWeightedInternal,
  shouldCreateArrear,
} from '@/services/grading.service'
import {
  calculateAttendancePercentage,
  isAttendanceShortage,
  sessionsNeededToReachThreshold,
  hasDuplicateAttendanceSession,
} from '@/services/attendance.service'
import {
  calculateFeeBalance,
  isBalancedJournalEntry,
  rupeesToPaise,
} from '@/services/finance.service'
import { calculatePayroll } from '@/services/payroll.service'
import { calculateLibraryFine, canBorrowBook } from '@/services/library.service'
import {
  calculatePlacementRate,
  isStudentEligibleForDrive,
  calculateOccupancyPercentage,
  calculateStockQuantity,
} from '@/services/placement.service'
import { detectTimetableConflicts, detectExamConflicts } from '@/services/timetable.service'
import { validateBackupPayload } from '@/services/backup.service'

describe('Grading & Examination Service', () => {
  it('computes grades accurately across CBCS bands', () => {
    expect(computeMarkOutcome({ internalMarks: 38, externalMarks: 56 }).grade).toBe('O')
    expect(computeMarkOutcome({ internalMarks: 34, externalMarks: 48 }).grade).toBe('A+')
    expect(computeMarkOutcome({ internalMarks: 30, externalMarks: 42 }).grade).toBe('A')
    expect(computeMarkOutcome({ internalMarks: 22, externalMarks: 25 }).resultStatus).toBe('Fail')
  })

  it('respects minimum external pass requirement and absent/withheld flags', () => {
    const extFail = computeMarkOutcome({ internalMarks: 39, externalMarks: 20, minExternalPass: 24 })
    expect(extFail.resultStatus).toBe('Fail')
    expect(shouldCreateArrear(extFail.resultStatus)).toBe(true)
    expect(computeMarkOutcome({ internalMarks: 30, externalMarks: 0, isAbsent: true }).grade).toBe('AB')
    expect(computeMarkOutcome({ internalMarks: 30, externalMarks: 0, isWithheld: true }).grade).toBe('WH')
  })

  it('computes weighted internal marks safely', () => {
    expect(
      computeWeightedInternal([
        { score: 45, maxScore: 50, weight: 20 },
        { score: 40, maxScore: 50, weight: 20 },
      ]),
    ).toBe(34)
    expect(computeWeightedInternal([])).toBe(0)
  })

  it('calculates SGPA and CGPA and returns null on zero denominator', () => {
    expect(calculateSGPA([])).toBeNull()
    expect(
      calculateSGPA([
        { credits: 3, gradePoint: 9, isPass: true },
        { credits: 4, gradePoint: 8, isPass: true },
        { credits: 2, gradePoint: 10, isPass: true, isNonCredit: true },
      ]),
    ).toBe(8.43)
    expect(
      calculateCGPA([
        { subjectCode: 'CS101', attempt: 1, credits: 3, gradePoint: 0, isPass: false },
        { subjectCode: 'CS101', attempt: 2, credits: 3, gradePoint: 8, isPass: true },
      ]),
    ).toBe(8)
  })
})

describe('Attendance Service', () => {
  it('calculates attendance percentage and handles empty lists', () => {
    expect(calculateAttendancePercentage([])).toBeNull()
    expect(calculateAttendancePercentage(['Present', 'Present', 'On Duty', 'Absent'])).toBe(75)
    expect(isAttendanceShortage(74.9, 75)).toBe(true)
    expect(isAttendanceShortage(null, 75)).toBe(false)
    expect(sessionsNeededToReachThreshold(6, 10, 75)).toBe(6)
  })

  it('detects duplicate attendance sessions', () => {
    const existing = [{ sectionId: 'sec-1', subjectId: 'sub-1', date: '2026-12-21', period: 1, status: 'Submitted' }]
    expect(hasDuplicateAttendanceSession(existing, { sectionId: 'sec-1', subjectId: 'sub-1', date: '2026-12-21', period: 1 })).toBe(true)
    expect(hasDuplicateAttendanceSession(existing, { sectionId: 'sec-1', subjectId: 'sub-1', date: '2026-12-21', period: 2 })).toBe(false)
  })
})

describe('Finance & Accounting Service', () => {
  it('calculates fee balances, waivers, partial payments, and overpayment credit', () => {
    const partial = calculateFeeBalance({
      grossDemandPaise: rupeesToPaise(50000),
      scholarshipPaise: rupeesToPaise(10000),
      postedPaymentsPaise: rupeesToPaise(25000),
    })
    expect(partial.netDemandPaise).toBe(rupeesToPaise(40000))
    expect(partial.outstandingPaise).toBe(rupeesToPaise(15000))
    expect(partial.status).toBe('Partial')

    const overpaid = calculateFeeBalance({
      grossDemandPaise: rupeesToPaise(10000),
      postedPaymentsPaise: rupeesToPaise(12000),
    })
    expect(overpaid.outstandingPaise).toBe(0)
    expect(overpaid.accountCreditPaise).toBe(rupeesToPaise(2000))
    expect(overpaid.status).toBe('Paid')
  })

  it('validates balanced double-entry journal entries', () => {
    expect(isBalancedJournalEntry([{ debitPaise: 5000, creditPaise: 0 }, { debitPaise: 0, creditPaise: 5000 }])).toBe(true)
    expect(isBalancedJournalEntry([{ debitPaise: 5000, creditPaise: 0 }, { debitPaise: 0, creditPaise: 4000 }])).toBe(false)
  })
})

describe('Payroll, Library, Placement, Hostel & Inventory Services', () => {
  it('computes payroll gross, unpaid leave deduction, and net salary', () => {
    const out = calculatePayroll({
      basicRupees: 30000, hraRupees: 6000, daRupees: 4500, taRupees: 2500, specialAllowanceRupees: 3000,
      pfRupees: 3600, esiRupees: 0, professionalTaxRupees: 200, unpaidLeaveDays: 2, workingDaysInMonth: 30,
    })
    expect(out.grossPaise).toBe(4600000)
    expect(out.leaveDeductionPaise).toBe(200000)
    expect(out.netPaise).toBe(4020000)
  })

  it('computes library overdue fines with grace period and cap', () => {
    const fine = calculateLibraryFine({
      dueDate: '2026-12-01', returnDate: '2026-12-11', dailyFinePaise: 500, graceDays: 2, maxFinePaise: 3000,
    })
    expect(fine.overdueDays).toBe(10)
    expect(fine.chargeableDays).toBe(8)
    expect(fine.finePaise).toBe(3000)
    expect(canBorrowBook({ activeIssuesCount: 4, borrowingLimit: 4, copyStatus: 'Available' }).allowed).toBe(false)
  })

  it('computes unique placement rate and drive eligibility', () => {
    expect(calculatePlacementRate(['s1', 's1', 's2'], 4)).toBe(50)
    expect(calculatePlacementRate(['s1'], 0)).toBeNull()
    expect(isStudentEligibleForDrive(
      { departmentId: 'dept-cse', cgpa: 7.5, activeArrears: 0, batch: '2023-2027' },
      { eligibleDepartmentIds: ['dept-cse'], minCgpa: 7.0, maxArrears: 0 },
    ).eligible).toBe(true)
    expect(calculateOccupancyPercentage(180, 250)).toBe(72)
    expect(calculateStockQuantity([
      { type: 'Opening Stock', quantity: 10 },
      { type: 'Purchase Receipt', quantity: 5 },
      { type: 'Issue', quantity: 4 },
    ])).toBe(11)
  })

  it('detects timetable and exam conflicts', () => {
    const tt = detectTimetableConflicts(
      [{ day: 'Monday', period: 1, facultyId: 'f1', roomNo: 'A101', sectionId: 's1' }],
      { day: 'Monday', period: 1, facultyId: 'f1', roomNo: 'A101', sectionId: 's2' },
    )
    expect(tt.hasConflict).toBe(true)
    expect(tt.reasons.length).toBeGreaterThanOrEqual(2)

    const ex = detectExamConflicts(
      [{ date: '2026-12-25', startTime: '09:30', roomNo: 'H1', semester: 5, departmentId: 'd1' }],
      { date: '2026-12-25', startTime: '09:30', roomNo: 'H1', semester: 3, departmentId: 'd2' },
    )
    expect(ex.hasConflict).toBe(true)
  })

  it('validates backup payload schema', () => {
    expect(validateBackupPayload({ format: 'wrong' }).valid).toBe(false)
    expect(validateBackupPayload({ format: 'poeage-campus360-backup', schemaVersion: 1, data: {} }).valid).toBe(true)
  })
})
