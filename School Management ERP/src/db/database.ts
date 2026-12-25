import Dexie, { type Table } from 'dexie';
import type {
  AcademicTerm,
  AcademicYear,
  AdmissionApplication,
  AdmissionEnquiry,
  AdmissionFollowUp,
  AlumniRecord,
  Announcement,
  Asset,
  AttendanceCorrection,
  AuditLog,
  BookCopy,
  BookTitle,
  Budget,
  CalendarEvent,
  Campus,
  Certificate,
  Classroom,
  CommunicationLog,
  CommunicationTemplate,
  CurriculumChapter,
  Department,
  Designation,
  Employee,
  EmployeeAttendance,
  EmployeeLeave,
  ExamGroup,
  ExamSchedule,
  ExamType,
  ExpenseRecord,
  FeeCategory,
  FeeConcession,
  FeeDemand,
  FeeStructure,
  FinancialAccount,
  GatePass,
  Grade,
  GradingScheme,
  Guardian,
  Homework,
  Hostel,
  HostelAllocation,
  HostelLeave,
  HostelRoom,
  InventoryItem,
  LessonPlan,
  LibraryLoan,
  LibraryReservation,
  MarksCorrection,
  MarksRecord,
  NotificationItem,
  NumberSequence,
  ParentMeeting,
  Payment,
  PayrollEntry,
  PayrollRun,
  PurchaseOrder,
  Refund,
  ResultRecord,
  SchoolClub,
  SchoolHouse,
  SchoolProfile,
  Section,
  StockTransaction,
  Student,
  StudentAttendance,
  StudentEnrollment,
  StudentLeave,
  StudentTransfer,
  StudyMaterial,
  Subject,
  Substitution,
  Supplier,
  SupportTicket,
  TaskItem,
  TeacherAssignment,
  TimetableEntry,
  TransportAllocation,
  TransportRoute,
  Vehicle,
  VehicleMaintenance,
  Visitor,
  WelfareRecord,
} from '@/types/erp';

export class PoeageSchoolDB extends Dexie {
  schoolProfiles!: Table<SchoolProfile, string>;
  campuses!: Table<Campus, string>;
  academicYears!: Table<AcademicYear, string>;
  academicTerms!: Table<AcademicTerm, string>;
  grades!: Table<Grade, string>;
  sections!: Table<Section, string>;
  subjects!: Table<Subject, string>;
  classrooms!: Table<Classroom, string>;
  teacherAssignments!: Table<TeacherAssignment, string>;
  timetableEntries!: Table<TimetableEntry, string>;
  substitutions!: Table<Substitution, string>;
  curriculumChapters!: Table<CurriculumChapter, string>;
  lessonPlans!: Table<LessonPlan, string>;
  homeworks!: Table<Homework, string>;
  studyMaterials!: Table<StudyMaterial, string>;

  admissionEnquiries!: Table<AdmissionEnquiry, string>;
  admissionFollowUps!: Table<AdmissionFollowUp, string>;
  admissionApplications!: Table<AdmissionApplication, string>;
  visitors!: Table<Visitor, string>;
  gatePasses!: Table<GatePass, string>;
  supportTickets!: Table<SupportTicket, string>;

  guardians!: Table<Guardian, string>;
  students!: Table<Student, string>;
  studentEnrollments!: Table<StudentEnrollment, string>;
  certificates!: Table<Certificate, string>;
  studentTransfers!: Table<StudentTransfer, string>;
  alumni!: Table<AlumniRecord, string>;

  studentAttendance!: Table<StudentAttendance, string>;
  attendanceCorrections!: Table<AttendanceCorrection, string>;
  studentLeaves!: Table<StudentLeave, string>;

  examTypes!: Table<ExamType, string>;
  examGroups!: Table<ExamGroup, string>;
  examSchedules!: Table<ExamSchedule, string>;
  gradingSchemes!: Table<GradingScheme, string>;
  marksRecords!: Table<MarksRecord, string>;
  marksCorrections!: Table<MarksCorrection, string>;
  resultRecords!: Table<ResultRecord, string>;

  feeCategories!: Table<FeeCategory, string>;
  feeStructures!: Table<FeeStructure, string>;
  feeDemands!: Table<FeeDemand, string>;
  payments!: Table<Payment, string>;
  feeConcessions!: Table<FeeConcession, string>;
  refunds!: Table<Refund, string>;
  financialAccounts!: Table<FinancialAccount, string>;
  expenses!: Table<ExpenseRecord, string>;
  budgets!: Table<Budget, string>;

  departments!: Table<Department, string>;
  designations!: Table<Designation, string>;
  employees!: Table<Employee, string>;
  employeeAttendance!: Table<EmployeeAttendance, string>;
  employeeLeaves!: Table<EmployeeLeave, string>;
  payrollRuns!: Table<PayrollRun, string>;
  payrollEntries!: Table<PayrollEntry, string>;

  bookTitles!: Table<BookTitle, string>;
  bookCopies!: Table<BookCopy, string>;
  libraryLoans!: Table<LibraryLoan, string>;
  libraryReservations!: Table<LibraryReservation, string>;

  vehicles!: Table<Vehicle, string>;
  transportRoutes!: Table<TransportRoute, string>;
  transportAllocations!: Table<TransportAllocation, string>;
  vehicleMaintenance!: Table<VehicleMaintenance, string>;

  hostels!: Table<Hostel, string>;
  hostelRooms!: Table<HostelRoom, string>;
  hostelAllocations!: Table<HostelAllocation, string>;
  hostelLeaves!: Table<HostelLeave, string>;

  welfareRecords!: Table<WelfareRecord, string>;
  schoolHouses!: Table<SchoolHouse, string>;
  schoolClubs!: Table<SchoolClub, string>;

  inventoryItems!: Table<InventoryItem, string>;
  stockTransactions!: Table<StockTransaction, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  assets!: Table<Asset, string>;

  announcements!: Table<Announcement, string>;
  communicationTemplates!: Table<CommunicationTemplate, string>;
  communicationLogs!: Table<CommunicationLog, string>;
  parentMeetings!: Table<ParentMeeting, string>;
  calendarEvents!: Table<CalendarEvent, string>;
  tasks!: Table<TaskItem, string>;
  notifications!: Table<NotificationItem, string>;
  auditLogs!: Table<AuditLog, string>;
  numberSequences!: Table<NumberSequence, string>;

  meta!: Table<{ key: string; value: string }, string>;

  constructor(name = 'PoeageSchool360DB') {
    super(name);
    this.version(1).stores({
      schoolProfiles: 'id, schoolCode',
      campuses: 'id, code, status',
      academicYears: 'id, name, isCurrent, status',
      academicTerms: 'id, academicYearId, code, status',
      grades: 'id, campusId, code, displayOrder, level',
      sections: 'id, campusId, academicYearId, gradeId, classTeacherId, status',
      subjects: 'id, code, category, status',
      classrooms: 'id, campusId, code, type, status',
      teacherAssignments: 'id, campusId, academicYearId, teacherId, sectionId, subjectId',
      timetableEntries: 'id, campusId, academicYearId, sectionId, dayOfWeek, periodNumber, teacherId, classroomId',
      substitutions: 'id, campusId, date, absentTeacherId, substituteTeacherId, status',
      curriculumChapters: 'id, academicYearId, gradeId, subjectId, status',
      lessonPlans: 'id, academicYearId, teacherId, sectionId, subjectId, status',
      homeworks: 'id, academicYearId, campusId, sectionId, subjectId, dueDate, status',
      studyMaterials: 'id, gradeId, subjectId, materialType, status',

      admissionEnquiries: 'id, enquiryNo, campusId, academicYearId, requestedGradeId, status, source',
      admissionFollowUps: 'id, enquiryId, followUpDate, status',
      admissionApplications: 'id, applicationNo, enquiryId, campusId, academicYearId, requestedGradeId, status',
      visitors: 'id, visitorRef, campusId, status, checkInTime',
      gatePasses: 'id, passNo, campusId, studentId, date, status',
      supportTickets: 'id, ticketNo, campusId, category, priority, status',

      guardians: 'id, guardianCode, phone, status',
      students: 'id, admissionNo, fullName, campusId, primaryGuardianId, status',
      studentEnrollments: 'id, studentId, academicYearId, campusId, gradeId, sectionId, rollNo, status, [studentId+academicYearId]',
      certificates: 'id, certificateNo, type, studentId, status',
      studentTransfers: 'id, studentId, enrollmentId, status',
      alumni: 'id, alumniCode, studentId, graduationYear',

      studentAttendance: 'id, campusId, academicYearId, enrollmentId, studentId, sectionId, date, status, [enrollmentId+date]',
      attendanceCorrections: 'id, attendanceId, studentId, date, status',
      studentLeaves: 'id, studentId, campusId, startDate, status',

      examTypes: 'id, code, status',
      examGroups: 'id, code, academicYearId, termId, status',
      examSchedules: 'id, examGroupId, academicYearId, campusId, gradeId, subjectId, examDate, status',
      gradingSchemes: 'id, isDefault, status',
      marksRecords: 'id, examGroupId, examScheduleId, enrollmentId, studentId, sectionId, subjectId, [examScheduleId+enrollmentId]',
      marksCorrections: 'id, marksRecordId, studentId, examGroupId, status',
      resultRecords: 'id, examGroupId, enrollmentId, studentId, sectionId, academicYearId, status, [examGroupId+enrollmentId]',

      feeCategories: 'id, code, status',
      feeStructures: 'id, academicYearId, campusId, gradeId, status',
      feeDemands: 'id, demandNo, studentId, enrollmentId, academicYearId, campusId, feeCategoryId, dueDate, status',
      payments: 'id, receiptNo, studentId, enrollmentId, academicYearId, campusId, paymentDate, method, status',
      feeConcessions: 'id, studentId, academicYearId, feeCategoryId, status',
      refunds: 'id, refundNo, paymentId, studentId, status',
      financialAccounts: 'id, campusId, type, status',
      expenses: 'id, expenseNo, date, campusId, category, status',
      budgets: 'id, academicYearId, campusId, department, status',

      departments: 'id, code, campusId, status',
      designations: 'id, code, category, status',
      employees: 'id, employeeCode, fullName, employeeType, departmentId, campusId, status',
      employeeAttendance: 'id, employeeId, campusId, date, status, [employeeId+date]',
      employeeLeaves: 'id, employeeId, startDate, status',
      payrollRuns: 'id, periodKey, campusId, status',
      payrollEntries: 'id, payrollRunId, periodKey, employeeId, status, [periodKey+employeeId]',

      bookTitles: 'id, title, author, category, language, status',
      bookCopies: 'id, bookTitleId, accessionNo, status',
      libraryLoans: 'id, bookCopyId, bookTitleId, memberId, dueDate, status',
      libraryReservations: 'id, bookTitleId, memberId, status',

      vehicles: 'id, code, registrationNo, campusId, status',
      transportRoutes: 'id, code, campusId, vehicleId, status',
      transportAllocations: 'id, studentId, enrollmentId, routeId, status',
      vehicleMaintenance: 'id, vehicleId, scheduledDate, status',

      hostels: 'id, campusId, status',
      hostelRooms: 'id, hostelId, roomNo, status',
      hostelAllocations: 'id, studentId, enrollmentId, hostelId, roomId, status',
      hostelLeaves: 'id, studentId, hostelId, status',

      welfareRecords: 'id, recordType, studentId, date, status',
      schoolHouses: 'id, name, status',
      schoolClubs: 'id, name, category, status',

      inventoryItems: 'id, code, category, campusId, status',
      stockTransactions: 'id, itemId, campusId, type, date',
      suppliers: 'id, code, category, status',
      purchaseOrders: 'id, poNo, supplierId, campusId, status',
      assets: 'id, assetCode, category, campusId, status',

      announcements: 'id, category, audience, publishDate, status',
      communicationTemplates: 'id, channel, language, status',
      communicationLogs: 'id, status, createdAt',
      parentMeetings: 'id, academicYearId, campusId, date, status',
      calendarEvents: 'id, category, campusId, startDate, status',
      tasks: 'id, module, assignedRole, priority, dueDate, status',
      notifications: 'id, type, priority, read, dedupKey',
      auditLogs: 'id, timestamp, role, action, entityType, entityId',
      numberSequences: 'id',
      meta: 'key',
    });
  }
}

export const db = new PoeageSchoolDB();
