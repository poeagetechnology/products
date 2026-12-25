import Dexie, { type Table } from 'dexie';
import type {
  Branch,
  Program,
  Classroom,
  Child,
  Guardian,
  ChildGuardian,
  EmergencyContact,
  PickupAuthorization,
  ConsentRecord,
  Enquiry,
  CentreVisit,
  WaitingListEntry,
  AttendanceSession,
  DailyCareEvent,
  MealRecord,
  NapRecord,
  HygieneRecord,
  MoodObservation,
  DailyReport,
  DailyRoutine,
  LearningTheme,
  LearningActivity,
  DevelopmentObservation,
  PortfolioItem,
  ParentMeeting,
  WellnessRecord,
  IncidentReport,
  SafeguardingRecord,
  Message,
  Announcement,
  MediaAlbum,
  ParentRequest,
  DaycareEnrollment,
  ExtendedCareRecord,
  FeeStructure,
  FeeDemand,
  PaymentRecord,
  ExpenseRecord,
  StaffMember,
  PayrollRecord,
  MealPlanItem,
  TransportRoute,
  TransportEvent,
  SchoolEvent,
  InventoryItem,
  MaintenanceTask,
  VisitorRecord,
  ApprovalRequest,
  NotificationItem,
  ActivityLog,
  InstitutionSettings,
} from '@/types';

export class PoeageDatabase extends Dexie {
  branches!: Table<Branch, string>;
  programs!: Table<Program, string>;
  classrooms!: Table<Classroom, string>;
  children!: Table<Child, string>;
  guardians!: Table<Guardian, string>;
  childGuardians!: Table<ChildGuardian, string>;
  emergencyContacts!: Table<EmergencyContact, string>;
  pickupAuthorizations!: Table<PickupAuthorization, string>;
  consentRecords!: Table<ConsentRecord, string>;
  enquiries!: Table<Enquiry, string>;
  centreVisits!: Table<CentreVisit, string>;
  waitingList!: Table<WaitingListEntry, string>;
  attendanceSessions!: Table<AttendanceSession, string>;
  dailyCareEvents!: Table<DailyCareEvent, string>;
  mealRecords!: Table<MealRecord, string>;
  napRecords!: Table<NapRecord, string>;
  hygieneRecords!: Table<HygieneRecord, string>;
  moodObservations!: Table<MoodObservation, string>;
  dailyReports!: Table<DailyReport, string>;
  dailyRoutines!: Table<DailyRoutine, string>;
  learningThemes!: Table<LearningTheme, string>;
  learningActivities!: Table<LearningActivity, string>;
  developmentObservations!: Table<DevelopmentObservation, string>;
  portfolioItems!: Table<PortfolioItem, string>;
  parentMeetings!: Table<ParentMeeting, string>;
  wellnessRecords!: Table<WellnessRecord, string>;
  incidentReports!: Table<IncidentReport, string>;
  safeguardingRecords!: Table<SafeguardingRecord, string>;
  messages!: Table<Message, string>;
  announcements!: Table<Announcement, string>;
  mediaAlbums!: Table<MediaAlbum, string>;
  parentRequests!: Table<ParentRequest, string>;
  daycareEnrollments!: Table<DaycareEnrollment, string>;
  extendedCareRecords!: Table<ExtendedCareRecord, string>;
  feeStructures!: Table<FeeStructure, string>;
  feeDemands!: Table<FeeDemand, string>;
  payments!: Table<PaymentRecord, string>;
  expenses!: Table<ExpenseRecord, string>;
  staff!: Table<StaffMember, string>;
  payroll!: Table<PayrollRecord, string>;
  mealPlanItems!: Table<MealPlanItem, string>;
  transportRoutes!: Table<TransportRoute, string>;
  transportEvents!: Table<TransportEvent, string>;
  schoolEvents!: Table<SchoolEvent, string>;
  inventory!: Table<InventoryItem, string>;
  maintenanceTasks!: Table<MaintenanceTask, string>;
  visitors!: Table<VisitorRecord, string>;
  approvals!: Table<ApprovalRequest, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;
  settings!: Table<InstitutionSettings, string>;

  constructor() {
    super('poeage-littlesteps360-db');
    this.version(1).stores({
      branches: 'id, code, status',
      programs: 'id, code, careModel, status',
      classrooms: 'id, code, branchId, programId, status',
      children: 'id, childCode, branchId, programId, classroomId, enrollmentStatus',
      guardians: 'id, guardianCode, branchId, status',
      childGuardians: 'id, childId, guardianId, isPrimary',
      emergencyContacts: 'id, childId, status',
      pickupAuthorizations: 'id, authCode, childId, authorizationType, status',
      consentRecords: 'id, childId, guardianId, category, decision, status',
      enquiries: 'id, enquiryCode, preferredBranchId, preferredProgramId, status',
      centreVisits: 'id, enquiryId, branchId, visitDate, status',
      waitingList: 'id, branchId, programId, status',
      attendanceSessions: 'id, childId, branchId, classroomId, date, status, [childId+date]',
      dailyCareEvents: 'id, childId, classroomId, branchId, date, eventType, visibility',
      mealRecords: 'id, childId, classroomId, date, mealType',
      napRecords: 'id, childId, classroomId, date, restStatus',
      hygieneRecords: 'id, childId, classroomId, date, careType',
      moodObservations: 'id, childId, classroomId, date, mood',
      dailyReports: 'id, childId, classroomId, branchId, date, status, [childId+date]',
      dailyRoutines: 'id, classroomId, startTime',
      learningThemes: 'id, code, programId, status',
      learningActivities: 'id, activityCode, themeId, classroomId, plannedDate, status',
      developmentObservations: 'id, childId, classroomId, date, learningArea',
      portfolioItems: 'id, childId, learningArea, date, status',
      parentMeetings: 'id, childId, guardianId, teacherId, meetingDate, status',
      wellnessRecords: 'id, childId, recordType, status',
      incidentReports: 'id, incidentCode, childId, branchId, date, status',
      safeguardingRecords: 'id, concernCode, childId, branchId, status',
      messages: 'id, conversationId, childId, sentAt, read',
      announcements: 'id, branchId, category, status, publishDate',
      mediaAlbums: 'id, branchId, classroomId, status',
      parentRequests: 'id, requestCode, childId, guardianId, branchId, status',
      daycareEnrollments: 'id, childId, branchId, status',
      extendedCareRecords: 'id, childId, branchId, date, approvalStatus',
      feeStructures: 'id, code, programId, branchId, status',
      feeDemands: 'id, invoiceNumber, childId, branchId, dueDate, status',
      payments: 'id, receiptNumber, childId, feeDemandId, branchId, paymentDate, status',
      expenses: 'id, voucherNumber, branchId, date, category',
      staff: 'id, staffCode, branchId, classroomId, role, employmentStatus',
      payroll: 'id, staffId, branchId, monthLabel, status',
      mealPlanItems: 'id, branchId, dayOfWeek, mealType',
      transportRoutes: 'id, routeCode, branchId, status',
      transportEvents: 'id, routeId, childId, date, eventType',
      schoolEvents: 'id, eventCode, branchId, date, status',
      inventory: 'id, itemCode, branchId, category, status',
      maintenanceTasks: 'id, taskCode, branchId, scheduledDate, status',
      visitors: 'id, visitorCode, branchId, date, status',
      approvals: 'id, requestCode, branchId, module, status',
      notifications: 'id, branchId, category, read',
      activityLogs: 'id, branchId, module, createdAt',
      settings: 'id',
    });
  }
}

export const db = new PoeageDatabase();
