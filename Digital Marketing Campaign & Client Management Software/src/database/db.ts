import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  AdGroup,
  AdSpendLedgerEntry,
  Advertisement,
  AgencyExpense,
  AppNotification,
  AppSetting,
  ApprovalRecord,
  AttendanceRecord,
  AudiencePlan,
  Branch,
  BrandProfile,
  Campaign,
  CampaignExperiment,
  CampaignLeadRecord,
  Client,
  ClientContact,
  ClientPayment,
  ClientReport,
  ClientSupportRequest,
  ContentCalendarEntry,
  ContentIdea,
  ConversionEventRecord,
  CreativeBrief,
  CreativeDeliverable,
  Department,
  EmailCampaignPlan,
  Employee,
  InfluencerCollaboration,
  Invoice,
  KeywordRecord,
  Lead,
  MarketingBrief,
  MarketingStrategy,
  MonthlyDeliverablePeriod,
  NumberSequence,
  OrganicSocialSnapshot,
  PerformanceSnapshot,
  Proposal,
  ResourceAllocation,
  RevisionRequest,
  SEOProject,
  ServiceAgreement,
  ServicePackage,
  Task,
  TimesheetEntry,
  Vendor,
  VendorPayment,
  WebsiteAnalyticsSnapshot,
} from '@/types/entities';

export class PoeageGrowthDeskDB extends Dexie {
  branches!: Table<Branch, string>;
  departments!: Table<Department, string>;
  employees!: Table<Employee, string>;
  clients!: Table<Client, string>;
  clientContacts!: Table<ClientContact, string>;
  brandProfiles!: Table<BrandProfile, string>;
  leads!: Table<Lead, string>;
  servicePackages!: Table<ServicePackage, string>;
  proposals!: Table<Proposal, string>;
  serviceAgreements!: Table<ServiceAgreement, string>;
  marketingBriefs!: Table<MarketingBrief, string>;
  marketingStrategies!: Table<MarketingStrategy, string>;
  campaigns!: Table<Campaign, string>;
  audiencePlans!: Table<AudiencePlan, string>;
  adGroups!: Table<AdGroup, string>;
  advertisements!: Table<Advertisement, string>;
  performanceSnapshots!: Table<PerformanceSnapshot, string>;
  campaignExperiments!: Table<CampaignExperiment, string>;
  campaignLeadRecords!: Table<CampaignLeadRecord, string>;
  conversionEvents!: Table<ConversionEventRecord, string>;
  contentIdeas!: Table<ContentIdea, string>;
  creativeBriefs!: Table<CreativeBrief, string>;
  creativeDeliverables!: Table<CreativeDeliverable, string>;
  contentCalendar!: Table<ContentCalendarEntry, string>;
  approvals!: Table<ApprovalRecord, string>;
  revisions!: Table<RevisionRequest, string>;
  organicSocial!: Table<OrganicSocialSnapshot, string>;
  seoProjects!: Table<SEOProject, string>;
  keywords!: Table<KeywordRecord, string>;
  websiteAnalytics!: Table<WebsiteAnalyticsSnapshot, string>;
  emailPlans!: Table<EmailCampaignPlan, string>;
  influencers!: Table<InfluencerCollaboration, string>;
  tasks!: Table<Task, string>;
  resourceAllocations!: Table<ResourceAllocation, string>;
  timesheets!: Table<TimesheetEntry, string>;
  attendance!: Table<AttendanceRecord, string>;
  monthlyDeliverablePeriods!: Table<MonthlyDeliverablePeriod, string>;
  clientReports!: Table<ClientReport, string>;
  clientSupportRequests!: Table<ClientSupportRequest, string>;
  adSpendLedger!: Table<AdSpendLedgerEntry, string>;
  invoices!: Table<Invoice, string>;
  clientPayments!: Table<ClientPayment, string>;
  agencyExpenses!: Table<AgencyExpense, string>;
  vendors!: Table<Vendor, string>;
  vendorPayments!: Table<VendorPayment, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;
  sequences!: Table<NumberSequence, string>;
  settings!: Table<AppSetting, string>;

  constructor() {
    super('PoeageGrowthDeskDB');
    this.version(1).stores({
      branches: 'id, &code, status',
      departments: 'id, name',
      employees: 'id, &ref, departmentId, branchId, status',
      clients: 'id, &ref, businessName, category, branchId, accountManagerId, status',
      clientContacts: 'id, clientId, role, isPrimary',
      brandProfiles: 'id, &clientId',
      leads: 'id, &ref, status, stage, assignedExecutiveId, nextFollowUpDate',
      servicePackages: 'id, name, active',
      proposals: 'id, &ref, clientId, leadId, status',
      serviceAgreements: 'id, &ref, clientId, status, endDate',
      marketingBriefs: 'id, &ref, clientId, status',
      marketingStrategies: 'id, clientId, status',
      campaigns: 'id, &ref, clientId, channel, objective, managerId, status, startDate',
      audiencePlans: 'id, campaignId, clientId, status',
      adGroups: 'id, campaignId, clientId, status',
      advertisements: 'id, &ref, campaignId, adGroupId, clientId, status',
      performanceSnapshots: 'id, &scopeKey, clientId, campaignId, reportingLevel, date, channel',
      campaignExperiments: 'id, &ref, clientId, campaignId, status',
      campaignLeadRecords: 'id, clientId, campaignId, status, leadDate',
      conversionEvents: 'id, &eventKey, clientId, campaignId, eventDate',
      contentIdeas: 'id, &ref, clientId, campaignId, status',
      creativeBriefs: 'id, &ref, clientId, campaignId, status',
      creativeDeliverables: 'id, &ref, clientId, campaignId, kind, assignedToId, status, dueDate',
      contentCalendar: 'id, &ref, clientId, campaignId, platform, plannedDate, publishingStatus',
      approvals: 'id, &ref, clientId, deliverableId, status, dueDate',
      revisions: 'id, &ref, clientId, deliverableId, status',
      organicSocial: 'id, clientId, platform, period',
      seoProjects: 'id, clientId, status',
      keywords: 'id, clientId, seoProjectId, keyword',
      websiteAnalytics: 'id, clientId, period',
      emailPlans: 'id, clientId, status, plannedSendDate',
      influencers: 'id, clientId, campaignId, status',
      tasks: 'id, &ref, clientId, campaignId, assignedToId, status, dueDate',
      resourceAllocations: 'id, employeeId, clientId, startDate',
      timesheets: 'id, employeeId, clientId, campaignId, workDate, status',
      attendance: 'id, employeeId, date, status',
      monthlyDeliverablePeriods: 'id, &periodKey, clientId, agreementId, period',
      clientReports: 'id, &ref, clientId, period, status',
      clientSupportRequests: 'id, clientId, status, priority',
      adSpendLedger: 'id, clientId, campaignId, platform, period, fundingArrangement',
      invoices: 'id, &ref, billingPeriodKey, clientId, agreementId, status, dueDate',
      clientPayments: 'id, &ref, clientId, invoiceId, isAdFundDeposit, paymentDate',
      agencyExpenses: 'id, &ref, date, category, clientId, vendorId, status',
      vendors: 'id, name, category, status',
      vendorPayments: 'id, vendorId, expenseId, paymentDate',
      notifications: 'id, &dedupeKey, category, read, dismissed',
      activityLogs: 'id, timestamp, module, recordRef',
      sequences: '&prefix',
      settings: '&key',
    });
  }
}

export const db = new PoeageGrowthDeskDB();

/**
 * Generates persistent unique sequential reference numbers like POEAGE-CLI-0001.
 */
export async function nextRef(prefix: string): Promise<string> {
  return db.transaction('rw', db.sequences, async () => {
    const existing = await db.sequences.get(prefix);
    const nextVal = existing ? existing.nextValue : 1;
    await db.sequences.put({ prefix, nextValue: nextVal + 1 });
    return `Poeage-${prefix}-${String(nextVal).padStart(4, '0')}`;
  });
}

export async function logActivity(params: {
  module: string;
  recordRef: string;
  action: string;
  description: string;
  actorName?: string;
  actorRole?: string;
}) {
  const now = new Date().toISOString();
  await db.activityLogs.add({
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    timestamp: now,
    actorName: params.actorName ?? 'Demo Administrator',
    actorRole: params.actorRole ?? 'Administrator',
    module: params.module,
    recordRef: params.recordRef,
    action: params.action,
    description: params.description,
  });
}
