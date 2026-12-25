import Dexie, { type Table } from 'dexie';
import type {
  Branch,
  AcademicSession,
  Enquiry,
  FollowUp,
  CounsellingAppointment,
  DemoSession,
  Course,
  CoursePackage,
  CourseModule,
  CourseTopic,
  TechnicalSkill,
  Student,
  CourseEnrollment,
  Batch,
  BatchMembership,
  BatchTransfer,
  WaitingListEntry,
  Trainer,
  Employee,
  ComputerLab,
  ComputerAsset,
  LabReservation,
  WorkstationAllocation,
  SoftwareProduct,
  SoftwareLicenseRecord,
  MaintenanceTicket,
  TrainingSession,
  AttendanceRecord,
  PracticalExercise,
  ExerciseSubmission,
  LearningMaterial,
  Project,
  ProjectMilestone,
  StudentDoubt,
  Question,
  Assessment,
  AssessmentAttempt,
  Certificate,
  FeeDemand,
  Payment,
  Expense,
  PayrollRecord,
  Recruiter,
  JobOpportunity,
  InternshipRecord,
  PlacementOffer,
  CorporateClient,
  MarketingCampaign,
  InventoryItem,
  Vendor,
  PurchaseOrder,
  Announcement,
  ApprovalRequest,
  ActivityLog,
  AppSettings,
} from '@/types/models';

export class PoeageErpDatabase extends Dexie {
  branches!: Table<Branch, string>;
  academicSessions!: Table<AcademicSession, string>;
  enquiries!: Table<Enquiry, string>;
  followUps!: Table<FollowUp, string>;
  counselling!: Table<CounsellingAppointment, string>;
  demoSessions!: Table<DemoSession, string>;
  courses!: Table<Course, string>;
  coursePackages!: Table<CoursePackage, string>;
  courseModules!: Table<CourseModule, string>;
  courseTopics!: Table<CourseTopic, string>;
  technicalSkills!: Table<TechnicalSkill, string>;
  students!: Table<Student, string>;
  enrollments!: Table<CourseEnrollment, string>;
  batches!: Table<Batch, string>;
  batchMemberships!: Table<BatchMembership, string>;
  batchTransfers!: Table<BatchTransfer, string>;
  waitingList!: Table<WaitingListEntry, string>;
  trainers!: Table<Trainer, string>;
  employees!: Table<Employee, string>;
  labs!: Table<ComputerLab, string>;
  computers!: Table<ComputerAsset, string>;
  labReservations!: Table<LabReservation, string>;
  workstationAllocations!: Table<WorkstationAllocation, string>;
  softwareProducts!: Table<SoftwareProduct, string>;
  softwareLicenses!: Table<SoftwareLicenseRecord, string>;
  maintenanceTickets!: Table<MaintenanceTicket, string>;
  trainingSessions!: Table<TrainingSession, string>;
  attendance!: Table<AttendanceRecord, string>;
  exercises!: Table<PracticalExercise, string>;
  exerciseSubmissions!: Table<ExerciseSubmission, string>;
  learningMaterials!: Table<LearningMaterial, string>;
  projects!: Table<Project, string>;
  projectMilestones!: Table<ProjectMilestone, string>;
  doubts!: Table<StudentDoubt, string>;
  questions!: Table<Question, string>;
  assessments!: Table<Assessment, string>;
  assessmentAttempts!: Table<AssessmentAttempt, string>;
  certificates!: Table<Certificate, string>;
  feeDemands!: Table<FeeDemand, string>;
  payments!: Table<Payment, string>;
  expenses!: Table<Expense, string>;
  payroll!: Table<PayrollRecord, string>;
  recruiters!: Table<Recruiter, string>;
  jobs!: Table<JobOpportunity, string>;
  internships!: Table<InternshipRecord, string>;
  placementOffers!: Table<PlacementOffer, string>;
  corporateClients!: Table<CorporateClient, string>;
  campaigns!: Table<MarketingCampaign, string>;
  inventoryItems!: Table<InventoryItem, string>;
  vendors!: Table<Vendor, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  announcements!: Table<Announcement, string>;
  approvals!: Table<ApprovalRequest, string>;
  activityLogs!: Table<ActivityLog, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('poeage-techacademy360-db');
    this.version(1).stores({
      branches: 'id, code, status',
      academicSessions: 'id, isCurrent',
      enquiries: 'id, enquiryNo, branchId, status, assignedCounsellorId, interestedCourseId, date',
      followUps: 'id, enquiryId, date',
      counselling: 'id, enquiryId, counsellorId, appointmentDate',
      demoSessions: 'id, courseId, branchId, date, status',
      courses: 'id, code, category, status',
      coursePackages: 'id, code, status',
      courseModules: 'id, courseId, displayOrder',
      courseTopics: 'id, moduleId, courseId',
      technicalSkills: 'id, code, category',
      students: 'id, studentId, branchId, academicStatus, careerStatus, name',
      enrollments: 'id, studentId, courseId, batchId, branchId, status',
      batches: 'id, code, courseId, branchId, trainerId, status',
      batchMemberships: 'id, batchId, enrollmentId, studentId, status',
      batchTransfers: 'id, enrollmentId, studentId, approvalStatus',
      waitingList: 'id, courseId, branchId, status',
      trainers: 'id, trainerId, branchId, status',
      employees: 'id, employeeId, branchId, status',
      labs: 'id, code, branchId, status',
      computers: 'id, assetId, code, labId, branchId, status',
      labReservations: 'id, labId, branchId, batchId, date, approvalStatus',
      workstationAllocations: 'id, labId, computerAssetId, studentId, date, status',
      softwareProducts: 'id, softwareCode, category, status',
      softwareLicenses: 'id, softwareId, status, renewalDate',
      maintenanceTickets: 'id, ticketNo, computerAssetId, labId, branchId, status, priority',
      trainingSessions: 'id, batchId, courseId, branchId, trainerId, date, sessionType, status',
      attendance: 'id, sessionId, batchId, studentId, date, status',
      exercises: 'id, exerciseCode, courseId, language, status',
      exerciseSubmissions: 'id, exerciseId, studentId, status',
      learningMaterials: 'id, courseId, resourceType, status',
      projects: 'id, projectCode, courseId, branchId, status',
      projectMilestones: 'id, projectId, status, dueDate',
      doubts: 'id, studentId, courseId, status',
      questions: 'id, questionCode, courseId, type, status',
      assessments: 'id, examCode, courseId, batchId, branchId, examType, status',
      assessmentAttempts: 'id, assessmentId, studentId, status, published',
      certificates: 'id, certificateNo, studentId, courseId, branchId, status',
      feeDemands: 'id, demandNo, studentId, enrollmentId, branchId, status, dueDate',
      payments: 'id, receiptNo, studentId, enrollmentId, branchId, paymentDate, status',
      expenses: 'id, voucherNo, branchId, date, category, status',
      payroll: 'id, employeeId, branchId, month, status',
      recruiters: 'id, companyName, status',
      jobs: 'id, recruiterId, status',
      internships: 'id, studentId, status',
      placementOffers: 'id, studentId, recruiterId, stage',
      corporateClients: 'id, clientCode, branchId, status',
      campaigns: 'id, code, branchId, channel, status',
      inventoryItems: 'id, sku, category, branchId, status',
      vendors: 'id, vendorCode, status',
      purchaseOrders: 'id, poNo, vendorId, branchId, status',
      announcements: 'id, branchId, publishDate, status',
      approvals: 'id, requestNo, type, branchId, status',
      activityLogs: 'id, timestamp, module, branchId',
      settings: 'id',
    });
  }
}

export const db = new PoeageErpDatabase();
