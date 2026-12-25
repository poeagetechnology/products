import { db } from '@/db/database';
import { uid } from '@/utils/cn';
import type {
  AdmissionApplication,
  AttendanceStatus,
  FeeDemand,
  GradingScheme,
  Payment,
  Student,
  StudentEnrollment,
} from '@/types/erp';

/** Transactional reference number generator */
export async function nextRefNumber(seqId: string): Promise<string> {
  return db.transaction('rw', db.numberSequences, async () => {
    const seq = await db.numberSequences.get(seqId);
    if (!seq) {
      return `${seqId}-${Date.now().toString().slice(-4)}`;
    }
    const year = new Date().getFullYear();
    const num = String(seq.nextNumber).padStart(seq.padLength, '0');
    await db.numberSequences.update(seqId, { nextNumber: seq.nextNumber + 1 });
    return seq.yearPart ? `${seq.prefix}-${year}-${num}` : `${seq.prefix}-${num}`;
  });
}

/** Record an audit log entry */
export async function logAudit(params: {
  action: string;
  entityType: string;
  entityId: string;
  referenceNo?: string;
  summary: string;
  role?: string;
  demoUser?: string;
}) {
  const now = new Date().toISOString();
  await db.auditLogs.add({
    id: uid(),
    timestamp: now,
    demoUser: params.demoUser ?? 'Demo Administrator',
    role: params.role ?? 'super_admin',
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    referenceNo: params.referenceNo,
    summary: params.summary,
    createdAt: now,
    updatedAt: now,
  });
}

/** Pure attendance percentage calculation with configurable weights */
export function calculateAttendancePercentage(
  records: { status: AttendanceStatus }[],
  weights: Partial<Record<AttendanceStatus, number>> = {}
): { percentage: number; earned: number; eligible: number; unmarked: number } {
  const w: Record<AttendanceStatus, number> = {
    Present: weights.Present ?? 1,
    Late: weights.Late ?? 1,
    'Half Day': weights['Half Day'] ?? 0.5,
    Absent: weights.Absent ?? 0,
    'Approved Leave': weights['Approved Leave'] ?? 0,
    'Not Marked': 0,
  };
  let earned = 0;
  let eligible = 0;
  let unmarked = 0;
  for (const r of records) {
    if (r.status === 'Not Marked') {
      unmarked++;
      continue;
    }
    if (r.status === 'Approved Leave' && weights['Approved Leave'] === undefined) {
      continue;
    }
    eligible += 1;
    earned += w[r.status] ?? 0;
  }
  const percentage = eligible === 0 ? 100 : Number(((earned / eligible) * 100).toFixed(1));
  return { percentage, earned, eligible, unmarked };
}

/** Pure grade lookup from grading scheme */
export function computeGradeFromScheme(percentage: number, scheme: GradingScheme): string {
  const sorted = [...scheme.bands].sort((a, b) => b.minPercent - a.minPercent);
  for (const band of sorted) {
    if (percentage >= band.minPercent && percentage <= band.maxPercent) {
      return band.grade;
    }
  }
  return sorted[sorted.length - 1]?.grade ?? 'E';
}

/** Pure library fine calculation */
export function calculateLibraryFinePaise(
  dueDateIso: string,
  returnDateIso: string,
  graceDays = 2,
  dailyFinePaise = 500,
  maxFinePaise = 20000
): number {
  const due = new Date(dueDateIso).getTime();
  const ret = new Date(returnDateIso).getTime();
  const overdueDays = Math.floor((ret - due) / (1000 * 60 * 60 * 24));
  const chargeable = Math.max(0, overdueDays - graceDays);
  return Math.min(maxFinePaise, chargeable * dailyFinePaise);
}

/** Pure timetable conflict detector */
export function detectTimetableConflicts(
  entries: { id?: string; dayOfWeek: string; periodNumber: number; sectionId: string; teacherId: string; classroomId: string }[],
  candidate: { id?: string; dayOfWeek: string; periodNumber: number; sectionId: string; teacherId: string; classroomId: string }
): string[] {
  const conflicts: string[] = [];
  for (const e of entries) {
    if (candidate.id && e.id === candidate.id) continue;
    if (e.dayOfWeek === candidate.dayOfWeek && e.periodNumber === candidate.periodNumber) {
      if (e.sectionId === candidate.sectionId) conflicts.push('Section already has a class in this period.');
      if (e.teacherId === candidate.teacherId) conflicts.push('Teacher is already assigned to another class in this period.');
      if (e.classroomId === candidate.classroomId) conflicts.push('Classroom is already booked in this period.');
    }
  }
  return [...new Set(conflicts)];
}

/** Transactional Admission Confirmation -> creates Guardian, Student, Enrollment, Fee Demand */
export async function confirmAdmission(
  application: AdmissionApplication,
  sectionId: string,
  role: string
): Promise<{ student: Student; enrollment: StudentEnrollment }> {
  if (application.status === 'Admitted' && application.convertedStudentId) {
    throw new Error('This application has already been converted to a student.');
  }
  const section = await db.sections.get(sectionId);
  if (!section) throw new Error('Selected section not found.');

  const currentCount = await db.studentEnrollments
    .where('sectionId')
    .equals(sectionId)
    .and((e) => e.status === 'Active')
    .count();
  if (currentCount >= section.capacity) {
    throw new Error(`Section capacity reached (${currentCount}/${section.capacity}).`);
  }

  const now = new Date().toISOString();
  const admissionNo = await nextRefNumber('ADM');
  const demandNo = await nextRefNumber('FD');

  return db.transaction(
    'rw',
    [db.guardians, db.students, db.studentEnrollments, db.feeStructures, db.feeDemands, db.admissionApplications, db.auditLogs],
    async () => {
      const guardianId = uid();
      await db.guardians.add({
        id: guardianId,
        guardianCode: `GRD-${Date.now().toString().slice(-5)}`,
        fullName: application.guardianName,
        relationship: (application.relationship as 'Father' | 'Mother' | 'Guardian') || 'Guardian',
        phone: application.phone,
        email: application.email,
        address: application.address,
        preferredLanguage: 'English',
        authorizedPickup: true,
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      });

      const student: Student = {
        id: uid(),
        admissionNo,
        fullName: application.studentName,
        dateOfBirth: application.dateOfBirth,
        gender: application.gender,
        admissionDate: now.slice(0, 10),
        campusId: section.campusId,
        primaryGuardianId: guardianId,
        emergencyContact: application.phone,
        address: application.address,
        city: 'Salem',
        district: 'Salem',
        state: 'Tamil Nadu',
        postalCode: '636016',
        previousSchool: application.previousSchool,
        medium: 'English',
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      };
      await db.students.add(student);

      const enrollment: StudentEnrollment = {
        id: uid(),
        studentId: student.id,
        academicYearId: section.academicYearId,
        campusId: section.campusId,
        gradeId: section.gradeId,
        sectionId: section.id,
        rollNo: currentCount + 1,
        enrollmentDate: now.slice(0, 10),
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      };
      await db.studentEnrollments.add(enrollment);

      const feeStruct = await db.feeStructures.where('gradeId').equals(section.gradeId).first();
      if (feeStruct) {
        const demand: FeeDemand = {
          id: uid(),
          demandNo,
          studentId: student.id,
          enrollmentId: enrollment.id,
          academicYearId: section.academicYearId,
          campusId: section.campusId,
          feeCategoryId: 'fc-tui',
          installmentName: 'Initial Admission & Term Fee',
          dueDate: now.slice(0, 10),
          originalPaise: feeStruct.totalPaise,
          concessionPaise: 0,
          adjustmentPaise: 0,
          lateFeePaise: 0,
          paidPaise: 0,
          netPaise: feeStruct.totalPaise,
          balancePaise: feeStruct.totalPaise,
          status: 'Unpaid',
          createdAt: now,
          updatedAt: now,
        };
        await db.feeDemands.add(demand);
      }

      await db.admissionApplications.update(application.id, {
        status: 'Admitted',
        convertedStudentId: student.id,
        updatedAt: now,
      });

      await db.auditLogs.add({
        id: uid(),
        timestamp: now,
        demoUser: 'Demo User',
        role,
        action: 'CONFIRM_ADMISSION',
        entityType: 'Student',
        entityId: student.id,
        referenceNo: admissionNo,
        summary: `Confirmed admission for ${student.fullName} from application ${application.applicationNo}.`,
        createdAt: now,
        updatedAt: now,
      });

      return { student, enrollment };
    }
  );
}

/** Transactional Fee Payment & Allocation */
export async function recordFeePayment(params: {
  studentId: string;
  enrollmentId: string;
  academicYearId: string;
  campusId: string;
  amountPaise: number;
  method: Payment['method'];
  referenceNo?: string;
  accountId: string;
  receivedBy: string;
  allocations: { feeDemandId: string; amountPaise: number }[];
  notes?: string;
  role: string;
}): Promise<Payment> {
  if (params.amountPaise <= 0) throw new Error('Payment amount must be greater than zero.');
  const allocTotal = params.allocations.reduce((s, a) => s + a.amountPaise, 0);
  if (allocTotal !== params.amountPaise) {
    throw new Error('Allocated amounts must equal total payment amount.');
  }

  const receiptNo = await nextRefNumber('REC');
  const now = new Date().toISOString();

  return db.transaction('rw', [db.payments, db.feeDemands, db.financialAccounts, db.auditLogs], async () => {
    for (const alloc of params.allocations) {
      const demand = await db.feeDemands.get(alloc.feeDemandId);
      if (!demand) throw new Error('Fee demand not found.');
      if (alloc.amountPaise > demand.balancePaise) {
        throw new Error(`Allocation exceeds balance on ${demand.demandNo}.`);
      }
      const newPaid = demand.paidPaise + alloc.amountPaise;
      const newBalance = demand.netPaise - newPaid;
      await db.feeDemands.update(demand.id, {
        paidPaise: newPaid,
        balancePaise: newBalance,
        status: newBalance === 0 ? 'Paid' : 'Partially Paid',
        updatedAt: now,
      });
    }

    const payment: Payment = {
      id: uid(),
      receiptNo,
      studentId: params.studentId,
      enrollmentId: params.enrollmentId,
      academicYearId: params.academicYearId,
      campusId: params.campusId,
      paymentDate: now.slice(0, 10),
      amountPaise: params.amountPaise,
      method: params.method,
      referenceNo: params.referenceNo,
      accountId: params.accountId,
      receivedBy: params.receivedBy,
      notes: params.notes,
      allocations: params.allocations,
      status: 'Completed',
      createdAt: now,
      updatedAt: now,
    };
    await db.payments.add(payment);

    const acc = await db.financialAccounts.get(params.accountId);
    if (acc) {
      await db.financialAccounts.update(acc.id, {
        currentBalancePaise: acc.currentBalancePaise + params.amountPaise,
        updatedAt: now,
      });
    }

    await db.auditLogs.add({
      id: uid(),
      timestamp: now,
      demoUser: params.receivedBy,
      role: params.role,
      action: 'COLLECT_FEE',
      entityType: 'Payment',
      entityId: payment.id,
      referenceNo: receiptNo,
      summary: `Collected ₹${(params.amountPaise / 100).toLocaleString('en-IN')} via ${params.method}.`,
      createdAt: now,
      updatedAt: now,
    });

    return payment;
  });
}

/** Transactional Library Book Issue */
export async function issueLibraryBook(params: {
  bookCopyId: string;
  memberId: string;
  memberName: string;
  memberType: 'Student' | 'Employee';
  dueDate: string;
  role: string;
}) {
  const now = new Date().toISOString();
  return db.transaction('rw', [db.bookCopies, db.bookTitles, db.libraryLoans, db.auditLogs], async () => {
    const copy = await db.bookCopies.get(params.bookCopyId);
    if (!copy || copy.status !== 'Available') throw new Error('Selected book copy is not available.');
    const title = await db.bookTitles.get(copy.bookTitleId);
    if (!title) throw new Error('Book title not found.');

    const activeLoans = await db.libraryLoans
      .where('memberId')
      .equals(params.memberId)
      .and((l) => l.status === 'Active' || l.status === 'Overdue')
      .count();
    const limit = params.memberType === 'Employee' ? 5 : 3;
    if (activeLoans >= limit) throw new Error(`Borrowing limit reached (${activeLoans}/${limit}).`);

    await db.bookCopies.update(copy.id, { status: 'Issued', updatedAt: now });
    await db.bookTitles.update(title.id, {
      availableCopies: Math.max(0, title.availableCopies - 1),
      updatedAt: now,
    });

    const loanId = uid();
    await db.libraryLoans.add({
      id: loanId,
      bookCopyId: copy.id,
      bookTitleId: title.id,
      memberType: params.memberType,
      memberId: params.memberId,
      memberName: params.memberName,
      issueDate: now.slice(0, 10),
      dueDate: params.dueDate,
      returnDate: null,
      renewCount: 0,
      finePaise: 0,
      finePaid: false,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    });

    await db.auditLogs.add({
      id: uid(),
      timestamp: now,
      demoUser: 'Librarian',
      role: params.role,
      action: 'ISSUE_BOOK',
      entityType: 'LibraryLoan',
      entityId: loanId,
      referenceNo: copy.accessionNo,
      summary: `Issued "${title.title}" (${copy.accessionNo}) to ${params.memberName}.`,
      createdAt: now,
      updatedAt: now,
    });
  });
}

/** Transactional Library Return */
export async function returnLibraryBook(loanId: string, role: string) {
  const now = new Date().toISOString();
  return db.transaction('rw', [db.bookCopies, db.bookTitles, db.libraryLoans, db.auditLogs], async () => {
    const loan = await db.libraryLoans.get(loanId);
    if (!loan || loan.status === 'Returned') throw new Error('Loan is already returned or not found.');

    const fine = calculateLibraryFinePaise(loan.dueDate, now.slice(0, 10));
    await db.libraryLoans.update(loanId, {
      returnDate: now.slice(0, 10),
      finePaise: fine,
      status: 'Returned',
      updatedAt: now,
    });
    await db.bookCopies.update(loan.bookCopyId, { status: 'Available', updatedAt: now });
    const title = await db.bookTitles.get(loan.bookTitleId);
    if (title) {
      await db.bookTitles.update(title.id, {
        availableCopies: Math.min(title.totalCopies, title.availableCopies + 1),
        updatedAt: now,
      });
    }
    await db.auditLogs.add({
      id: uid(),
      timestamp: now,
      demoUser: 'Librarian',
      role,
      action: 'RETURN_BOOK',
      entityType: 'LibraryLoan',
      entityId: loanId,
      summary: `Returned loan for ${loan.memberName}. Computed fine: ₹${(fine / 100).toFixed(0)}.`,
      createdAt: now,
      updatedAt: now,
    });
  });
}

/** Export complete database backup as JSON */
export async function exportDatabaseBackup(): Promise<string> {
  const collections: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    collections[table.name] = await table.toArray();
  }
  return JSON.stringify(
    {
      app: 'Poeage School Management ERP',
      schemaVersion: db.verno,
      exportedAt: new Date().toISOString(),
      collections,
    },
    null,
    2
  );
}

/** Restore validated JSON backup transactionally */
export async function restoreDatabaseBackup(jsonText: string): Promise<{ restoredTables: number; totalRecords: number }> {
  const parsed = JSON.parse(jsonText) as { schemaVersion?: number; collections?: Record<string, unknown[]> };
  if (!parsed || typeof parsed !== 'object' || !parsed.collections) {
    throw new Error('Invalid backup format: missing collections.');
  }
  const tableNames = db.tables.map((t) => t.name);
  let totalRecords = 0;
  let restoredTables = 0;

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      if (Array.isArray(parsed.collections?.[table.name])) {
        await table.clear();
        const rows = parsed.collections[table.name] as never[];
        if (rows.length > 0) {
          await table.bulkAdd(rows);
          totalRecords += rows.length;
        }
        restoredTables++;
      }
    }
  });
  return { restoredTables: Math.min(restoredTables, tableNames.length), totalRecords };
}
