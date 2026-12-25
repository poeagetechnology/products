import Dexie, { type Table } from 'dexie';
import { BRAND } from '@/config/brand';
import type {
  Branch,
  Enquiry,
  LeadStageHistory,
  FollowUp,
  CounsellingAppointment,
  DemoClass,
  DemoRegistration,
  Course,
  CoursePackage,
  Subject,
  SyllabusTopic,
  Student,
  CourseEnrolment,
  Batch,
  BatchTransfer,
  WaitingListEntry,
  Classroom,
  TimetableSlot,
  ClassSession,
  AttendanceRecord,
  StudentLeave,
  Assignment,
  AssignmentSubmission,
  StudentDoubt,
  StudyMaterial,
  LearningLesson,
  Question,
  TestSeries,
  TestExam,
  TestAttempt,
  FeeStructure,
  FeeDemand,
  Payment,
  DiscountOrScholarship,
  Expense,
  RenewalRequest,
  RefundRecord,
  StaffMember,
  PayrollRecord,
  MarketingCampaign,
  ReferralRecord,
  InventoryItem,
  InventoryTransaction,
  Vendor,
  HostelRoom,
  HostelAllocation,
  SupportTicket,
  CertificateRecord,
  Announcement,
  NotificationItem,
  SimulatedMessage,
  ApprovalRequest,
  ActivityLog,
  InstituteSettings,
  EventRecord,
} from '@/types/entities';

export class PoeageDatabase extends Dexie {
  branches!: Table<Branch, string>;
  enquiries!: Table<Enquiry, string>;
  leadStageHistory!: Table<LeadStageHistory, string>;
  followUps!: Table<FollowUp, string>;
  counselling!: Table<CounsellingAppointment, string>;
  demoClasses!: Table<DemoClass, string>;
  demoRegistrations!: Table<DemoRegistration, string>;
  courses!: Table<Course, string>;
  coursePackages!: Table<CoursePackage, string>;
  subjects!: Table<Subject, string>;
  syllabusTopics!: Table<SyllabusTopic, string>;
  students!: Table<Student, string>;
  enrolments!: Table<CourseEnrolment, string>;
  batches!: Table<Batch, string>;
  batchTransfers!: Table<BatchTransfer, string>;
  waitingList!: Table<WaitingListEntry, string>;
  classrooms!: Table<Classroom, string>;
  timetableSlots!: Table<TimetableSlot, string>;
  classSessions!: Table<ClassSession, string>;
  attendance!: Table<AttendanceRecord, string>;
  studentLeaves!: Table<StudentLeave, string>;
  assignments!: Table<Assignment, string>;
  assignmentSubmissions!: Table<AssignmentSubmission, string>;
  doubts!: Table<StudentDoubt, string>;
  studyMaterials!: Table<StudyMaterial, string>;
  lessons!: Table<LearningLesson, string>;
  questions!: Table<Question, string>;
  testSeries!: Table<TestSeries, string>;
  tests!: Table<TestExam, string>;
  testAttempts!: Table<TestAttempt, string>;
  feeStructures!: Table<FeeStructure, string>;
  feeDemands!: Table<FeeDemand, string>;
  payments!: Table<Payment, string>;
  discounts!: Table<DiscountOrScholarship, string>;
  expenses!: Table<Expense, string>;
  renewals!: Table<RenewalRequest, string>;
  refunds!: Table<RefundRecord, string>;
  staff!: Table<StaffMember, string>;
  payroll!: Table<PayrollRecord, string>;
  campaigns!: Table<MarketingCampaign, string>;
  referrals!: Table<ReferralRecord, string>;
  inventoryItems!: Table<InventoryItem, string>;
  inventoryTx!: Table<InventoryTransaction, string>;
  vendors!: Table<Vendor, string>;
  hostelRooms!: Table<HostelRoom, string>;
  hostelAllocations!: Table<HostelAllocation, string>;
  supportTickets!: Table<SupportTicket, string>;
  certificates!: Table<CertificateRecord, string>;
  announcements!: Table<Announcement, string>;
  notifications!: Table<NotificationItem, string>;
  simulatedMessages!: Table<SimulatedMessage, string>;
  approvals!: Table<ApprovalRequest, string>;
  activityLogs!: Table<ActivityLog, string>;
  settings!: Table<InstituteSettings, string>;
  events!: Table<EventRecord, string>;

  constructor() {
    super(BRAND.dbName);
    this.version(BRAND.dbVersion).stores({
      branches: 'id, code, status',
      enquiries: 'id, enquiryNo, branchId, courseId, stage, status, assignedCounsellor, leadSource, nextFollowUpDate',
      leadStageHistory: 'id, enquiryId, toStage',
      followUps: 'id, enquiryId, branchId, assignedCounsellor, followUpDate, status',
      counselling: 'id, enquiryId, branchId, appointmentDate, counsellor, status',
      demoClasses: 'id, demoCode, branchId, courseId, date, status',
      demoRegistrations: 'id, demoClassId, enquiryId, attendanceStatus',
      courses: 'id, code, category, status',
      coursePackages: 'id, courseId, status',
      subjects: 'id, code, courseId, status',
      syllabusTopics: 'id, courseId, subjectId, status',
      students: 'id, studentNo, branchId, status, admissionDate, phone',
      enrolments: 'id, enrolmentNo, studentId, courseId, batchId, branchId, status',
      batches: 'id, code, courseId, branchId, status, category',
      batchTransfers: 'id, enrolmentId, studentId, fromBatchId, toBatchId, status',
      waitingList: 'id, branchId, courseId, preferredBatchId, status',
      classrooms: 'id, code, branchId, status',
      timetableSlots: 'id, batchId, facultyId, classroomId, branchId, dayOfWeek',
      classSessions: 'id, sessionCode, batchId, subjectId, facultyId, branchId, date, status',
      attendance: 'id, sessionId, batchId, studentId, date, status',
      studentLeaves: 'id, studentId, branchId, status',
      assignments: 'id, assignmentCode, batchId, courseId, subjectId, dueDate, status',
      assignmentSubmissions: 'id, assignmentId, studentId, batchId, status',
      doubts: 'id, doubtCode, studentId, subjectId, assignedFacultyId, status',
      studyMaterials: 'id, code, courseId, subjectId, type, status',
      lessons: 'id, courseId, subjectId, displayOrder, status',
      questions: 'id, code, courseId, subjectId, difficulty, type, reviewStatus, status',
      testSeries: 'id, code, courseId, status',
      tests: 'id, code, courseId, testSeriesId, mode, status',
      testAttempts: 'id, testId, studentId, batchId, status, resultStatus',
      feeStructures: 'id, code, courseId, branchId, category, status',
      feeDemands: 'id, invoiceNo, studentId, enrolmentId, branchId, courseId, status, dueDate',
      payments: 'id, receiptNo, studentId, feeDemandId, branchId, paymentDate, method, reversed',
      discounts: 'id, code, kind, studentId, courseId, status',
      expenses: 'id, voucherNo, branchId, category, date, status',
      renewals: 'id, studentId, courseId, branchId, status',
      refunds: 'id, refundNo, studentId, branchId, status',
      staff: 'id, employeeNo, kind, branchId, status',
      payroll: 'id, payrollNo, staffId, branchId, monthLabel, status',
      campaigns: 'id, code, channel, branchId, courseId, status',
      referrals: 'id, referralCode, branchId, courseId, admissionStatus, rewardStatus',
      inventoryItems: 'id, code, category, branchId, status',
      inventoryTx: 'id, itemId, branchId, type, date',
      vendors: 'id, code, status',
      hostelRooms: 'id, hostelName, branchId, roomNo, status',
      hostelAllocations: 'id, studentId, roomId, branchId, status',
      supportTickets: 'id, ticketNo, studentId, branchId, category, status',
      certificates: 'id, certificateNo, studentId, courseId, branchId, status',
      announcements: 'id, branchId, audience, status, publishedDate',
      notifications: 'id, category, read, branchId',
      simulatedMessages: 'id, channel, sentAt',
      approvals: 'id, requestNo, module, branchId, status',
      activityLogs: 'id, timestamp, module, branchId',
      settings: 'id',
      events: 'id, code, branchId, category, status',
    });
  }
}

export const db = new PoeageDatabase();
