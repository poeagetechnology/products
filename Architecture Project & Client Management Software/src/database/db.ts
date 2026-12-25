import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  AdditionalService,
  ApprovalRequest,
  ArchitecturalDrawing,
  ArchitecturalService,
  AreaStatement,
  AttendanceRecord,
  AuthorityComment,
  BIMModel,
  BOQItem,
  Branch,
  Client,
  ClientAgreement,
  ClientContact,
  ClientInvoice,
  ClientPayment,
  ClientRequirement,
  Consultant,
  ConsultantAppointment,
  ConsultantBill,
  ConsultantDeliverable,
  Consultation,
  Contractor,
  ContractorBid,
  CoordinationIssue,
  CoordinationMeeting,
  DefectItem,
  DesignConcept,
  DesignDecision,
  DesignReview,
  DesignStage,
  DrawingMarkup,
  DrawingRevision,
  DrawingTransmittal,
  Employee,
  Enquiry,
  FeasibilityStudy,
  FeeBillingMilestone,
  FeeEstimate,
  FeeRate,
  FollowUp,
  LeaveRequest,
  MaterialApproval,
  MaterialSpecification,
  NotificationItem,
  NumberSequence,
  PracticeExpense,
  PracticeProfile,
  PresentationBoard,
  Project,
  ProjectBrief,
  ProjectBuilding,
  ProjectDeliverable,
  ProjectDocument,
  ProjectFloor,
  ProjectMilestone,
  ProjectSite,
  ProjectSpace,
  ProjectTask,
  ReimbursableExpense,
  ResourceAllocation,
  RFI,
  SalaryRecord,
  SiteAnalysis,
  SiteInstruction,
  SiteObservationReport,
  SiteSurvey,
  SiteVisit,
  StatutoryApplication,
  SubmissionChecklistItem,
  TechnicalSubmittal,
  TenderPackage,
  TimesheetEntry,
  VariationAssessment,
} from '@/types/entities';

export class PoeageArchStudioDB extends Dexie {
  practiceProfile!: Table<PracticeProfile, string>;
  branches!: Table<Branch, string>;
  numberSequences!: Table<NumberSequence, [string, number]>;
  enquiries!: Table<Enquiry, string>;
  clients!: Table<Client, string>;
  clientContacts!: Table<ClientContact, string>;
  consultations!: Table<Consultation, string>;
  followUps!: Table<FollowUp, string>;
  clientRequirements!: Table<ClientRequirement, string>;
  projectBriefs!: Table<ProjectBrief, string>;
  services!: Table<ArchitecturalService, string>;
  feeRates!: Table<FeeRate, string>;
  feeEstimates!: Table<FeeEstimate, string>;
  proposals!: Table<import('@/types/entities').Proposal, string>;
  agreements!: Table<ClientAgreement, string>;
  additionalServices!: Table<AdditionalService, string>;
  projects!: Table<Project, string>;
  buildings!: Table<ProjectBuilding, string>;
  floors!: Table<ProjectFloor, string>;
  spaces!: Table<ProjectSpace, string>;
  designStages!: Table<DesignStage, string>;
  milestones!: Table<ProjectMilestone, string>;
  deliverables!: Table<ProjectDeliverable, string>;
  tasks!: Table<ProjectTask, string>;
  sites!: Table<ProjectSite, string>;
  surveys!: Table<SiteSurvey, string>;
  siteAnalyses!: Table<SiteAnalysis, string>;
  feasibilityStudies!: Table<FeasibilityStudy, string>;
  areaStatements!: Table<AreaStatement, string>;
  designConcepts!: Table<DesignConcept, string>;
  presentationBoards!: Table<PresentationBoard, string>;
  designReviews!: Table<DesignReview, string>;
  designDecisions!: Table<DesignDecision, string>;
  approvalRequests!: Table<ApprovalRequest, string>;
  specifications!: Table<MaterialSpecification, string>;
  drawings!: Table<ArchitecturalDrawing, string>;
  drawingRevisions!: Table<DrawingRevision, string>;
  drawingMarkups!: Table<DrawingMarkup, string>;
  transmittals!: Table<DrawingTransmittal, string>;
  documents!: Table<ProjectDocument, string>;
  bimModels!: Table<BIMModel, string>;
  coordinationIssues!: Table<CoordinationIssue, string>;
  consultants!: Table<Consultant, string>;
  consultantAppointments!: Table<ConsultantAppointment, string>;
  consultantDeliverables!: Table<ConsultantDeliverable, string>;
  coordinationMeetings!: Table<CoordinationMeeting, string>;
  statutoryApplications!: Table<StatutoryApplication, string>;
  submissionChecklists!: Table<SubmissionChecklistItem, string>;
  authorityComments!: Table<AuthorityComment, string>;
  tenderPackages!: Table<TenderPackage, string>;
  boqItems!: Table<BOQItem, string>;
  contractors!: Table<Contractor, string>;
  contractorBids!: Table<ContractorBid, string>;
  siteVisits!: Table<SiteVisit, string>;
  siteObservations!: Table<SiteObservationReport, string>;
  rfis!: Table<RFI, string>;
  submittals!: Table<TechnicalSubmittal, string>;
  materialApprovals!: Table<MaterialApproval, string>;
  siteInstructions!: Table<SiteInstruction, string>;
  variations!: Table<VariationAssessment, string>;
  defects!: Table<DefectItem, string>;
  employees!: Table<Employee, string>;
  resourceAllocations!: Table<ResourceAllocation, string>;
  timesheets!: Table<TimesheetEntry, string>;
  attendance!: Table<AttendanceRecord, string>;
  leaveRequests!: Table<LeaveRequest, string>;
  salaryRecords!: Table<SalaryRecord, string>;
  billingMilestones!: Table<FeeBillingMilestone, string>;
  invoices!: Table<ClientInvoice, string>;
  clientPayments!: Table<ClientPayment, string>;
  consultantBills!: Table<ConsultantBill, string>;
  reimbursableExpenses!: Table<ReimbursableExpense, string>;
  practiceExpenses!: Table<PracticeExpense, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;

  constructor() {
    super('poeage-archstudio');

    this.version(1).stores({
      practiceProfile: 'id',
      branches: 'id, code, status',
      numberSequences: '[prefix+year]',
      enquiries: 'id, enquiryNumber, status, assignedArchitectId, branchId, nextFollowUpDate',
      clients: 'id, clientCode, name, clientType, city, status',
      clientContacts: 'id, clientId',
      consultations: 'id, consultationNumber, clientId, date, status',
      followUps: 'id, clientId, enquiryId, dueDate, status',
      clientRequirements: 'id, requirementNumber, clientId, approvalStatus',
      projectBriefs: 'id, briefNumber, clientId, projectId, approvalStatus',
      services: 'id, serviceCode, category, status',
      feeRates: 'id, rateCode, designation, status',
      feeEstimates: 'id, estimateNumber, status',
      proposals: 'id, proposalNumber, baseNumber, clientId, status, isCurrentVersion',
      agreements: 'id, agreementNumber, clientId, projectId, status',
      additionalServices: 'id, authorizationNumber, projectId, clientId, status',
      projects: 'id, projectCode, clientId, status, buildingType, branchId, isFavourite',
      buildings: 'id, projectId, buildingCode',
      floors: 'id, projectId, buildingId, floorCode',
      spaces: 'id, projectId, buildingId, floorId, spaceCategory',
      designStages: 'id, projectId, stageCode, sequence, status',
      milestones: 'id, projectId, designStage, status, plannedDate',
      deliverables: 'id, deliverableNumber, projectId, designStage, discipline, status',
      tasks: 'id, taskNumber, projectId, assignedTo, status, priority, dueDate',
      sites: 'id, siteCode, projectId, status',
      surveys: 'id, surveyRef, projectId, surveyType, status',
      siteAnalyses: 'id, projectId, category, priority',
      feasibilityStudies: 'id, studyRef, projectId, status',
      areaStatements: 'id, statementRef, projectId, areaCategory, verificationStatus',
      designConcepts: 'id, conceptRef, projectId, approvalStatus',
      presentationBoards: 'id, boardRef, projectId, boardType, approvalStatus',
      designReviews: 'id, reviewRef, projectId, status',
      designDecisions: 'id, decisionRef, projectId, status',
      approvalRequests: 'id, approvalRef, projectId, approvalType, status',
      specifications: 'id, specCode, category, status',
      drawings: 'id, drawingNumber, projectId, disciplineCode, typeCode, status, currentRevision',
      drawingRevisions: 'id, drawingId, drawingNumber, projectId, revision, status',
      drawingMarkups: 'id, drawingId, revision, status',
      transmittals: 'id, transmittalNumber, projectId, issueDate, status',
      documents: 'id, documentNumber, projectId, category, discipline',
      bimModels: 'id, modelRef, projectId, discipline, reviewStatus',
      coordinationIssues: 'id, issueNumber, projectId, primaryDiscipline, priority, status',
      consultants: 'id, consultantCode, discipline, city, status',
      consultantAppointments: 'id, appointmentNumber, projectId, consultantId, arrangement, status',
      consultantDeliverables: 'id, deliverableRef, projectId, consultantId, reviewStatus',
      coordinationMeetings: 'id, meetingRef, projectId, date, status',
      statutoryApplications: 'id, approvalRef, projectId, category, status',
      submissionChecklists: 'id, projectId, applicationId, status',
      authorityComments: 'id, commentRef, projectId, applicationId, status',
      tenderPackages: 'id, tenderRef, projectId, workCategory, status',
      boqItems: 'id, boqRef, projectId, tenderId, section',
      contractors: 'id, contractorCode, workCategory, city, status',
      contractorBids: 'id, bidRef, tenderId, contractorId, status',
      siteVisits: 'id, visitRef, projectId, scheduledDate, status',
      siteObservations: 'id, reportNumber, projectId, observationDate, status',
      rfis: 'id, rfiNumber, projectId, discipline, priority, status',
      submittals: 'id, submittalNumber, projectId, category, status',
      materialApprovals: 'id, approvalRef, projectId, category, status',
      siteInstructions: 'id, instructionNumber, projectId, category, status',
      variations: 'id, variationRef, projectId, status',
      defects: 'id, defectNumber, projectId, priority, status',
      employees: 'id, employeeCode, designation, department, roleId, status',
      resourceAllocations: 'id, projectId, employeeId',
      timesheets: 'id, timesheetRef, projectId, employeeId, workDate, status',
      attendance: 'id, employeeId, date, status',
      leaveRequests: 'id, employeeId, startDate, status',
      salaryRecords: 'id, employeeId, payrollMonth, status',
      billingMilestones: 'id, projectId, clientId, status, dueDate',
      invoices: 'id, invoiceNumber, clientId, projectId, status, dueDate',
      clientPayments: 'id, paymentRef, clientId, projectId, invoiceId, status',
      consultantBills: 'id, billRef, consultantId, projectId, arrangement, status',
      reimbursableExpenses: 'id, expenseRef, projectId, clientId, status',
      practiceExpenses: 'id, expenseNumber, category, branchId, status',
      notifications: 'id, category, priority, isRead, projectId',
      activityLogs: 'id, entityType, entityId, projectId, createdAt',
    });
  }
}

export const db = new PoeageArchStudioDB();

export async function nextReference(prefix: string, year = new Date().getFullYear()): Promise<string> {
  return db.transaction('rw', db.numberSequences, async () => {
    const key: [string, number] = [prefix, year];
    const existing = await db.numberSequences.get(key);
    const nextNum = existing ? existing.lastNumber + 1 : 1;
    await db.numberSequences.put({ prefix, year, lastNumber: nextNum });
    return `${prefix}-${year}-${String(nextNum).padStart(4, '0')}`;
  });
}

export async function exportDatabaseBackup(): Promise<string> {
  const data: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    data[table.name] = await table.toArray();
  }
  return JSON.stringify(
    {
      schemaVersion: 1,
      app: 'Poeage ArchStudio',
      exportedAt: new Date().toISOString(),
      tables: data,
    },
    null,
    2,
  );
}

export async function restoreDatabaseBackup(jsonText: string): Promise<{ restoredTables: number; totalRecords: number }> {
  const parsed = JSON.parse(jsonText);
  if (!parsed || parsed.app !== 'Poeage ArchStudio' || !parsed.tables || typeof parsed.tables !== 'object') {
    throw new Error('Invalid backup file format. Expected a Poeage ArchStudio JSON backup.');
  }

  let restoredTables = 0;
  let totalRecords = 0;

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const rows = parsed.tables[table.name];
      if (Array.isArray(rows)) {
        await table.clear();
        if (rows.length > 0) {
          await table.bulkPut(rows);
        }
        restoredTables++;
        totalRecords += rows.length;
      }
    }
  });

  return { restoredTables, totalRecords };
}
