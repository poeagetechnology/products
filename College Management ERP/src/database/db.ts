import Dexie, { type Table } from 'dexie'
import type {
  Institution, Campus, Department, DegreeProgram, AcademicYear, AcademicRegulation,
  Section, Subject, Student, AdmissionApplication, Faculty, Employee, LessonPlan,
  TimetableSlot, AttendanceSession, AttendanceRecord, AcademicCalendarEvent,
  Examination, ExamSchedule, ExamMark, ArrearRecord, RevaluationRequest,
  FeeStructure, FeeDemand, FeePayment, ScholarshipAward, FinancialTransaction,
  LeaveRequest, PayrollRecord, Book, BookCopy, BookIssue, Recruiter, PlacementDrive,
  PlacementApplication, Internship, Hostel, HostelRoom, HostelBed, Vehicle,
  TransportRoute, Facility, Asset, Vendor, PurchaseOrder, ResearchProject,
  Publication, CertificateRequest, Grievance, QualityInitiative, Survey,
  Announcement, ApprovalRequest, ActivityLog, AppSettings,
} from '@/types/erp'

export class PoeageCampusDatabase extends Dexie {
  institutions!: Table<Institution, string>
  campuses!: Table<Campus, string>
  departments!: Table<Department, string>
  programs!: Table<DegreeProgram, string>
  academicYears!: Table<AcademicYear, string>
  regulations!: Table<AcademicRegulation, string>
  sections!: Table<Section, string>
  subjects!: Table<Subject, string>
  students!: Table<Student, string>
  admissions!: Table<AdmissionApplication, string>
  faculty!: Table<Faculty, string>
  employees!: Table<Employee, string>
  lessonPlans!: Table<LessonPlan, string>
  timetableSlots!: Table<TimetableSlot, string>
  attendanceSessions!: Table<AttendanceSession, string>
  attendanceRecords!: Table<AttendanceRecord, string>
  calendarEvents!: Table<AcademicCalendarEvent, string>
  examinations!: Table<Examination, string>
  examSchedules!: Table<ExamSchedule, string>
  examMarks!: Table<ExamMark, string>
  arrears!: Table<ArrearRecord, string>
  revaluations!: Table<RevaluationRequest, string>
  feeStructures!: Table<FeeStructure, string>
  feeDemands!: Table<FeeDemand, string>
  feePayments!: Table<FeePayment, string>
  scholarships!: Table<ScholarshipAward, string>
  financialTransactions!: Table<FinancialTransaction, string>
  leaveRequests!: Table<LeaveRequest, string>
  payrollRecords!: Table<PayrollRecord, string>
  books!: Table<Book, string>
  bookCopies!: Table<BookCopy, string>
  bookIssues!: Table<BookIssue, string>
  recruiters!: Table<Recruiter, string>
  placementDrives!: Table<PlacementDrive, string>
  placementApplications!: Table<PlacementApplication, string>
  internships!: Table<Internship, string>
  hostels!: Table<Hostel, string>
  hostelRooms!: Table<HostelRoom, string>
  hostelBeds!: Table<HostelBed, string>
  vehicles!: Table<Vehicle, string>
  transportRoutes!: Table<TransportRoute, string>
  facilities!: Table<Facility, string>
  assets!: Table<Asset, string>
  vendors!: Table<Vendor, string>
  purchaseOrders!: Table<PurchaseOrder, string>
  researchProjects!: Table<ResearchProject, string>
  publications!: Table<Publication, string>
  certificateRequests!: Table<CertificateRequest, string>
  grievances!: Table<Grievance, string>
  qualityInitiatives!: Table<QualityInitiative, string>
  surveys!: Table<Survey, string>
  announcements!: Table<Announcement, string>
  approvalRequests!: Table<ApprovalRequest, string>
  activityLogs!: Table<ActivityLog, string>
  appSettings!: Table<AppSettings, string>

  constructor() {
    super('PoeageCampus360DB')
    this.version(1).stores({
      institutions: 'id, code',
      campuses: 'id, code, status',
      departments: 'id, campusId, code, status',
      programs: 'id, departmentId, campusId, code, degreeType, status',
      academicYears: 'id, code, isCurrent, status',
      regulations: 'id, code, status',
      sections: 'id, campusId, departmentId, programId, semester, batch',
      subjects: 'id, code, departmentId, programId, semester, category, status',
      students: 'id, admissionNumber, registerNumber, campusId, departmentId, programId, sectionId, batch, currentSemester, status',
      admissions: 'id, applicationNumber, departmentId, programId, academicYearId, status, applicationDate',
      faculty: 'id, employeeId, campusId, departmentId, designation, status',
      employees: 'id, employeeId, campusId, departmentId, category, status',
      lessonPlans: 'id, subjectId, facultyId, semester, status',
      timetableSlots: 'id, academicYearId, campusId, departmentId, sectionId, facultyId, day, period, roomNo',
      attendanceSessions: 'id, academicYearId, departmentId, sectionId, subjectId, facultyId, date, period',
      attendanceRecords: 'id, sessionId, studentId, subjectId, date, status',
      calendarEvents: 'id, campusId, departmentId, category, startDate, status',
      examinations: 'id, code, academicYearId, semester, examType, status',
      examSchedules: 'id, examinationId, departmentId, programId, semester, subjectId, date',
      examMarks: 'id, examinationId, studentId, subjectId, departmentId, semester, resultStatus, approvalStatus',
      arrears: 'id, studentId, subjectId, status',
      revaluations: 'id, requestNumber, studentId, examinationId, subjectId, status',
      feeStructures: 'id, academicYearId, departmentId, programId, semester, category',
      feeDemands: 'id, demandNumber, studentId, departmentId, academicYearId, semester, status, dueDate',
      feePayments: 'id, receiptNumber, demandId, studentId, departmentId, paymentDate, status',
      scholarships: 'id, studentId, departmentId, academicYearId, status',
      financialTransactions: 'id, voucherNumber, type, date, category, departmentId, status',
      leaveRequests: 'id, applicantType, applicantId, departmentId, status, startDate',
      payrollRecords: 'id, employeeId, departmentId, month, status',
      books: 'id, isbn, category, departmentId, status',
      bookCopies: 'id, bookId, accessionNumber, barcode, status',
      bookIssues: 'id, bookId, copyId, memberId, memberType, status, dueDate',
      recruiters: 'id, companyName, industry, status',
      placementDrives: 'id, driveCode, recruiterId, driveDate, status',
      placementApplications: 'id, driveId, studentId, departmentId, stage, status',
      internships: 'id, studentId, departmentId, status',
      hostels: 'id, code, campusId, category, status',
      hostelRooms: 'id, hostelId, roomNumber, status',
      hostelBeds: 'id, hostelId, roomId, studentId, status',
      vehicles: 'id, registrationNumber, campusId, routeId, status',
      transportRoutes: 'id, code, vehicleId, status',
      facilities: 'id, code, campusId, facilityType, departmentId, status',
      assets: 'id, assetTag, category, campusId, departmentId, status',
      vendors: 'id, vendorCode, category, status',
      purchaseOrders: 'id, poNumber, vendorId, departmentId, status',
      researchProjects: 'id, projectCode, departmentId, status',
      publications: 'id, departmentId, pubType, publicationDate, status',
      certificateRequests: 'id, requestNumber, studentId, departmentId, certificateType, status',
      grievances: 'id, grievanceCode, studentRef, departmentId, category, priority, status',
      qualityInitiatives: 'id, initiativeCode, departmentId, framework, status',
      surveys: 'id, feedbackType, status',
      announcements: 'id, category, publishedDate, isPinned, status',
      approvalRequests: 'id, requestCode, module, status, requestDate',
      activityLogs: 'id, timestamp, module, action, role',
      appSettings: 'id',
    })
  }
}

export const db = new PoeageCampusDatabase()

export async function logActivity(params: {
  user: string
  role: string
  module: string
  action: string
  relatedRecord: string
  description: string
}) {
  try {
    await db.activityLogs.add({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      ...params,
    })
  } catch {
    // non-fatal in demo
  }
}
