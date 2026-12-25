import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  AppSettings,
  AssistanceRecord,
  BankTransaction,
  Beneficiary,
  BeneficiaryApplication,
  BeneficiaryCase,
  Branch,
  Budget,
  Campaign,
  CSRPartner,
  CSRProject,
  CommunicationRecord,
  ComplianceRecord,
  Department,
  Distribution,
  DocumentBlob,
  DocumentRecord,
  Donation,
  DonationPledge,
  DonationReceipt,
  DonationRefund,
  Donor,
  DonorGroup,
  Employee,
  Expense,
  FieldActivity,
  FollowUp,
  Fund,
  FundAllocation,
  FundTransaction,
  Grant,
  Household,
  ImpactIndicator,
  ImpactMeasurement,
  InKindDonation,
  InventoryItem,
  JournalEntry,
  LedgerAccount,
  Meeting,
  Milestone,
  NgoEvent,
  NotificationItem,
  Organization,
  Program,
  Project,
  PurchaseOrder,
  RecurringDonation,
  Reimbursement,
  Sponsorship,
  StockMovement,
  SuccessStory,
  Survey,
  SurveyResponse,
  Task,
  Vendor,
  Volunteer,
  VolunteerAssignment,
  VolunteerAttendance,
  VolunteerCertificate,
  VolunteerTraining,
  Warehouse,
} from '@/types/models';

export class PoeageNgoDatabase extends Dexie {
  organizations!: Table<Organization, string>;
  branches!: Table<Branch, string>;
  departments!: Table<Department, string>;
  employees!: Table<Employee, string>;
  donorGroups!: Table<DonorGroup, string>;
  donors!: Table<Donor, string>;
  donations!: Table<Donation, string>;
  donationReceipts!: Table<DonationReceipt, string>;
  donationRefunds!: Table<DonationRefund, string>;
  recurringDonations!: Table<RecurringDonation, string>;
  donationPledges!: Table<DonationPledge, string>;
  sponsorships!: Table<Sponsorship, string>;
  campaigns!: Table<Campaign, string>;
  households!: Table<Household, string>;
  beneficiaries!: Table<Beneficiary, string>;
  beneficiaryApplications!: Table<BeneficiaryApplication, string>;
  beneficiaryCases!: Table<BeneficiaryCase, string>;
  assistanceRecords!: Table<AssistanceRecord, string>;
  followUps!: Table<FollowUp, string>;
  volunteers!: Table<Volunteer, string>;
  volunteerAssignments!: Table<VolunteerAssignment, string>;
  volunteerAttendance!: Table<VolunteerAttendance, string>;
  volunteerTrainings!: Table<VolunteerTraining, string>;
  volunteerCertificates!: Table<VolunteerCertificate, string>;
  programs!: Table<Program, string>;
  projects!: Table<Project, string>;
  milestones!: Table<Milestone, string>;
  events!: Table<NgoEvent, string>;
  fieldActivities!: Table<FieldActivity, string>;
  csrPartners!: Table<CSRPartner, string>;
  csrProjects!: Table<CSRProject, string>;
  grants!: Table<Grant, string>;
  funds!: Table<Fund, string>;
  fundTransactions!: Table<FundTransaction, string>;
  fundAllocations!: Table<FundAllocation, string>;
  budgets!: Table<Budget, string>;
  expenses!: Table<Expense, string>;
  reimbursements!: Table<Reimbursement, string>;
  ledgerAccounts!: Table<LedgerAccount, string>;
  journalEntries!: Table<JournalEntry, string>;
  bankTransactions!: Table<BankTransaction, string>;
  warehouses!: Table<Warehouse, string>;
  inventoryItems!: Table<InventoryItem, string>;
  stockMovements!: Table<StockMovement, string>;
  inKindDonations!: Table<InKindDonation, string>;
  vendors!: Table<Vendor, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  distributions!: Table<Distribution, string>;
  impactIndicators!: Table<ImpactIndicator, string>;
  impactMeasurements!: Table<ImpactMeasurement, string>;
  surveys!: Table<Survey, string>;
  surveyResponses!: Table<SurveyResponse, string>;
  successStories!: Table<SuccessStory, string>;
  tasks!: Table<Task, string>;
  meetings!: Table<Meeting, string>;
  complianceRecords!: Table<ComplianceRecord, string>;
  documents!: Table<DocumentRecord, string>;
  documentBlobs!: Table<DocumentBlob, string>;
  communications!: Table<CommunicationRecord, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('PoeageNgoManagerDB');
    this.version(1).stores({
      organizations: 'id, ref, name',
      branches: 'id, ref, district, status, archived',
      departments: 'id, ref, code, status, archived',
      employees: 'id, ref, departmentId, branchId, roleId, status, archived',
      donorGroups: 'id, ref, name, archived',
      donors: 'id, ref, name, category, district, status, email, mobile, groupId, archived',
      donations:
        'id, ref, donorId, donationDate, financialYear, status, campaignId, programId, fundId, transactionRef, archived',
      donationReceipts: 'id, ref, receiptNumber, donationId, donorId, financialYear, status, archived',
      donationRefunds: 'id, ref, donationId, donorId, fundId, refundDate, archived',
      recurringDonations: 'id, ref, donorId, status, frequency, nextExpectedDate, archived',
      donationPledges: 'id, ref, donorId, status, expectedPaymentDate, campaignId, archived',
      sponsorships: 'id, ref, sponsorDonorId, programId, status, archived',
      campaigns: 'id, ref, category, district, status, managerId, fundId, archived',
      households: 'id, ref, district, archived',
      beneficiaries:
        'id, ref, anonymizedCode, category, district, programId, status, householdId, caseManagerId, archived',
      beneficiaryApplications:
        'id, ref, beneficiaryId, programId, stage, priority, reviewerId, archived',
      beneficiaryCases: 'id, ref, beneficiaryId, programId, caseWorkerId, status, priority, archived',
      assistanceRecords:
        'id, ref, beneficiaryId, programId, projectId, category, status, deliveryDate, archived',
      followUps: 'id, ref, entityType, entityId, scheduledDate, status, archived',
      volunteers: 'id, ref, category, district, status, coordinatorId, archived',
      volunteerAssignments:
        'id, ref, volunteerId, programId, eventId, assignmentDate, status, archived',
      volunteerAttendance: 'id, ref, volunteerId, assignmentId, date, status, approved, archived',
      volunteerTrainings: 'id, ref, category, date, status, archived',
      volunteerCertificates: 'id, ref, certificateNumber, volunteerId, status, archived',
      programs: 'id, ref, category, status, managerId, fundId, archived',
      projects: 'id, ref, programId, district, status, managerId, priority, archived',
      milestones: 'id, ref, projectId, dueDate, completed, status, archived',
      events: 'id, ref, category, district, startDate, status, programId, archived',
      fieldActivities: 'id, ref, activityType, programId, district, date, status, archived',
      csrPartners: 'id, ref, companyName, status, relationshipManagerId, archived',
      csrProjects: 'id, ref, partnerId, programId, status, archived',
      grants: 'id, ref, fundingOrg, status, reportingDeadline, programId, fundId, archived',
      funds: 'id, ref, type, status, programId, archived',
      fundTransactions: 'id, ref, fundId, date, type, sourceRefId, archived',
      fundAllocations: 'id, ref, fundId, programId, projectId, status, archived',
      budgets: 'id, ref, type, financialYear, programId, fundId, status, archived',
      expenses:
        'id, ref, date, financialYear, category, fundId, programId, projectId, status, archived',
      reimbursements: 'id, ref, claimantType, claimantId, status, archived',
      ledgerAccounts: 'id, ref, code, category, archived',
      journalEntries: 'id, ref, voucherNumber, date, financialYear, fundId, status, archived',
      bankTransactions: 'id, ref, date, type, reconciled, archived',
      warehouses: 'id, ref, district, status, archived',
      inventoryItems: 'id, ref, itemCode, category, warehouseId, status, expiryDate, archived',
      stockMovements: 'id, ref, itemId, warehouseId, date, type, direction, archived',
      inKindDonations: 'id, ref, donorId, date, category, warehouseId, status, archived',
      vendors: 'id, ref, category, status, archived',
      purchaseOrders: 'id, ref, poNumber, vendorId, status, orderDate, archived',
      distributions: 'id, ref, type, programId, district, warehouseId, date, status, archived',
      impactIndicators: 'id, ref, programId, category, status, archived',
      impactMeasurements: 'id, ref, indicatorId, period, date, archived',
      surveys: 'id, ref, type, programId, status, archived',
      surveyResponses: 'id, ref, surveyId, date, rating, archived',
      successStories: 'id, ref, programId, status, archived',
      tasks: 'id, ref, programId, projectId, assignedEmployeeId, priority, dueDate, status, archived',
      meetings: 'id, ref, type, date, status, archived',
      complianceRecords: 'id, ref, category, status, dueDate, expiryDate, archived',
      documents: 'id, ref, category, financialYear, status, relatedEntityId, archived',
      documentBlobs: 'id, documentId',
      communications: 'id, ref, recipientType, channel, date, status, archived',
      notifications: 'id, eventKey, category, priority, read, createdAt',
      activityLogs: 'id, timestamp, module, action',
      settings: 'id',
    });
  }
}

export const db = new PoeageNgoDatabase();
