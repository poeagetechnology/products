/**
 * Strongly typed relational entities for Poeage GrowthDesk.
 * Money values are stored as integer paise (1 INR = 100 paise).
 * Durations are stored as integer minutes.
 */

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  city: string;
  managerName: string;
  status: 'Active' | 'Inactive';
}

export interface Department extends BaseEntity {
  name: string;
  headName: string;
  description: string;
}

export interface Employee extends BaseEntity {
  ref: string; // POEAGE-EMP-0001
  name: string;
  designation: string;
  departmentId: string;
  branchId: string;
  email: string;
  phone: string;
  skills: string[];
  experienceYears: number;
  weeklyCapacityMinutes: number;
  hourlyCostPaise: number;
  status: 'Active' | 'On Leave' | 'Inactive';
  avatarColor: string;
}

export interface Client extends BaseEntity {
  ref: string; // POEAGE-CLI-0001
  businessName: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  website: string;
  city: string;
  billingAddress: string;
  taxReference: string;
  accountManagerId: string;
  branchId: string;
  preferredChannels: string[];
  paymentTermsDays: number;
  status: 'Active' | 'Onboarding' | 'Paused' | 'Archived';
  notes: string;
}

export interface ClientContact extends BaseEntity {
  clientId: string;
  name: string;
  designation: string;
  role: 'Business Owner' | 'Marketing Manager' | 'Creative Reviewer' | 'Advertisement Coordinator' | 'Finance Contact' | 'Authorized Approver';
  phone: string;
  email: string;
  preferredMethod: 'Email' | 'Phone' | 'Meeting';
  isPrimary: boolean;
  notes: string;
}

export interface BrandProfile extends BaseEntity {
  clientId: string;
  displayName: string;
  industry: string;
  description: string;
  targetAudience: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  typography: string;
  brandTone: string;
  preferredLanguage: 'English' | 'Tamil' | 'English & Tamil';
  ctaWording: string;
  campaignMessaging: string;
  restrictions: string;
  approvalContactId?: string;
}

export interface Lead extends BaseEntity {
  ref: string; // POEAGE-LD-0001
  businessName: string;
  contactPerson: string;
  phone: string;
  email: string;
  industry: string;
  city: string;
  onlinePresence: string;
  requiredService: string;
  proposedMonthlyBudgetPaise: number;
  objectives: string;
  source: string;
  assignedExecutiveId: string;
  nextFollowUpDate: string;
  status:
    | 'New'
    | 'Contacted'
    | 'Qualified'
    | 'Discovery Scheduled'
    | 'Proposal Prepared'
    | 'Negotiation'
    | 'Won'
    | 'Lost'
    | 'On Hold';
  stage:
    | 'New Opportunity'
    | 'Discovery'
    | 'Marketing Requirements Recorded'
    | 'Proposal Preparation'
    | 'Proposal Issued'
    | 'Negotiation'
    | 'Won'
    | 'Lost';
  probability: number;
  agreementMonths: number;
  expectedDecisionDate: string;
  convertedClientId?: string;
  notes: string;
}

export interface ServicePackage extends BaseEntity {
  name: string;
  serviceCategory: string;
  durationMonths: number;
  monthlyPosterAllowance: number;
  monthlyReelAllowance: number;
  monthlyCaptionAllowance: number;
  supportedPlatforms: string[];
  adManagementIncluded: boolean;
  reportingIncluded: boolean;
  revisionAllowance: number;
  extraPosterRatePaise: number;
  extraReelRatePaise: number;
  monthlyFeePaise: number;
  exclusions: string;
  active: boolean;
}

export interface Proposal extends BaseEntity {
  ref: string; // POEAGE-PRP-0001
  title: string;
  clientId?: string;
  leadId?: string;
  prospectName: string;
  packageId?: string;
  objectives: string;
  serviceScope: string;
  durationMonths: number;
  monthlyAgencyFeePaise: number;
  proposedAdBudgetPaise: number;
  additionalChargesPaise: number;
  discountPaise: number;
  taxPercent: number;
  validUntil: string;
  revisionPolicy: string;
  paymentTerms: string;
  version: number;
  status: 'Draft' | 'Internal Review' | 'Issued' | 'Negotiation' | 'Approved' | 'Rejected' | 'Expired' | 'Converted';
  notes: string;
}

export interface ServiceAgreement extends BaseEntity {
  ref: string; // POEAGE-AGR-0001
  clientId: string;
  proposalId?: string;
  packageId?: string;
  packageSnapshot: {
    name: string;
    serviceCategory: string;
    monthlyPosterAllowance: number;
    monthlyReelAllowance: number;
    monthlyCaptionAllowance: number;
    revisionAllowance: number;
    monthlyFeePaise: number;
  };
  startDate: string;
  endDate: string;
  billingFrequency: 'Monthly' | 'Quarterly' | 'Annual';
  agencyFeePaise: number;
  adBudgetArrangement: 'Client Paid Directly' | 'Agency Paid on Client Behalf — Demo' | 'Client Advance' | 'Not Included';
  monthlyAdBudgetPaise: number;
  supportedChannels: string[];
  accountManagerId: string;
  renewalReminderDate: string;
  status: 'Draft' | 'Review Pending' | 'Issued' | 'Recorded Accepted' | 'Active' | 'Suspended' | 'Completed' | 'Expired' | 'Cancelled';
  notes: string;
}

export interface MarketingBrief extends BaseEntity {
  ref: string; // POEAGE-CB-0001
  clientId: string;
  title: string;
  objective: string;
  productOrService: string;
  targetAudience: string;
  geographicMarket: string;
  platforms: string[];
  keyMessaging: string;
  promotionalOffer: string;
  creativeDirection: string;
  language: string;
  budgetPaise: number;
  deadline: string;
  version: number;
  status: 'Draft' | 'Submitted' | 'Clarification Required' | 'Under Review' | 'Approved' | 'Converted to Campaign';
  notes: string;
}

export interface MarketingStrategy extends BaseEntity {
  clientId: string;
  title: string;
  businessObjectives: string;
  brandPositioning: string;
  customerJourney: string;
  selectedPlatforms: string[];
  contentPillars: string[];
  paidMediaObjectives: string;
  kpiTargets: string;
  budgetAllocationNotes: string;
  risksAndAssumptions: string;
  status: 'Draft' | 'Active' | 'Completed';
}

export interface Campaign extends BaseEntity {
  ref: string; // POEAGE-CAM-0001
  name: string;
  clientId: string;
  briefId?: string;
  category: 'Integrated' | 'Paid Media' | 'Social Media' | 'SEO' | 'Branding' | 'Content' | 'Email' | 'Influencer';
  objective: string;
  channel: string;
  managerId: string;
  startDate: string;
  endDate: string;
  approvedBudgetPaise: number;
  targetLeads: number;
  targetConversions: number;
  audienceSummary: string;
  destinationPlaceholder: string;
  status:
    | 'Draft'
    | 'Planning'
    | 'Creative Production'
    | 'Awaiting Approval'
    | 'Ready — Demo Record'
    | 'Active — Demo Record'
    | 'Paused — Demo Record'
    | 'Completed'
    | 'Cancelled';
  notes: string;
}

export interface AudiencePlan extends BaseEntity {
  campaignId: string;
  clientId: string;
  name: string;
  geographicMarket: string;
  interests: string;
  journeyStage: 'Awareness' | 'Consideration' | 'Decision' | 'Retention';
  language: string;
  exclusionNotes: string;
  estimatedSizeFictional: number;
  status: 'Draft' | 'Active' | 'Archived';
}

export interface AdGroup extends BaseEntity {
  campaignId: string;
  clientId: string;
  name: string;
  channel: string;
  audienceId?: string;
  placements: string[];
  budgetPaise: number;
  startDate: string;
  endDate: string;
  optimizationLabel: string;
  ownerId: string;
  status: 'Draft' | 'Ready — Demo Record' | 'Active — Demo Record' | 'Paused — Demo Record' | 'Completed';
}

export interface Advertisement extends BaseEntity {
  ref: string; // POEAGE-AD-0001
  campaignId: string;
  adGroupId: string;
  clientId: string;
  name: string;
  format: string;
  deliverableId?: string;
  creativeVersion: number;
  primaryText: string;
  headline: string;
  description: string;
  ctaLabel: string;
  destinationPlaceholder: string;
  status: 'Draft' | 'Awaiting Creative' | 'Awaiting Review' | 'Ready — Demo Record' | 'Active — Demo Record' | 'Paused — Demo Record' | 'Completed' | 'Archived';
}

export interface PerformanceSnapshot extends BaseEntity {
  scopeKey: string; // unique key: level|entityId|date|channel
  clientId: string;
  campaignId: string;
  adGroupId?: string;
  advertisementId?: string;
  reportingLevel: 'campaign' | 'ad_group' | 'advertisement';
  date: string;
  channel: string;
  impressions: number;
  reach: number;
  clicks: number;
  linkClicks: number;
  videoViews: number;
  engagements: number;
  leads: number;
  conversions: number;
  attributedValuePaise: number;
  spendPaise: number;
  dataSourceLabel: string;
}

export interface CampaignExperiment extends BaseEntity {
  ref: string; // POEAGE-EXP-0001
  clientId: string;
  campaignId: string;
  name: string;
  hypothesis: string;
  testedVariable: string;
  controlAdName: string;
  variantAdName: string;
  primaryMetric: string;
  controlImpressions: number;
  controlConversions: number;
  controlSpendPaise: number;
  variantImpressions: number;
  variantConversions: number;
  variantSpendPaise: number;
  startDate: string;
  endDate: string;
  observations: string;
  status: 'Draft' | 'Planned' | 'Running — Demo Record' | 'Review Pending' | 'Recorded Complete' | 'Inconclusive' | 'Cancelled';
}

export interface CampaignLeadRecord extends BaseEntity {
  clientId: string;
  campaignId: string;
  channel: string;
  adRef?: string;
  leadCode: string;
  leadDate: string;
  contactPlaceholder: string;
  requirement: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Follow-up' | 'Converted' | 'Not Interested' | 'Invalid' | 'Duplicate';
  outcomeNotes: string;
}

export interface ConversionEventRecord extends BaseEntity {
  eventKey: string; // unique dedupe key
  clientId: string;
  campaignId: string;
  campaignLeadId?: string;
  eventType:
    | 'Lead Submitted'
    | 'Qualified Lead'
    | 'Phone Enquiry Recorded'
    | 'Appointment Recorded'
    | 'Purchase Recorded'
    | 'Booking Recorded'
    | 'Form Completion Record'
    | 'Custom Demonstration Event';
  eventDate: string;
  valuePaise: number;
  attributionSource: string;
  notes: string;
}

export interface ContentIdea extends BaseEntity {
  ref: string; // POEAGE-IDEA-0001
  clientId: string;
  campaignId?: string;
  pillar: string;
  title: string;
  format: string;
  platform: string;
  objective: string;
  hook: string;
  cta: string;
  description: string;
  assignedCreatorId: string;
  priority: 'Low' | 'Medium' | 'High';
  proposedDate: string;
  status: 'Idea' | 'Shortlisted' | 'Approved' | 'Converted to Brief' | 'Deferred' | 'Rejected';
}

export interface CreativeBrief extends BaseEntity {
  ref: string; // POEAGE-CRB-0001
  clientId: string;
  campaignId?: string;
  contentIdeaId?: string;
  title: string;
  category: string;
  platform: string;
  dimensions: string;
  language: string;
  keyMessage: string;
  approvedOffer: string;
  cta: string;
  assignedToId: string;
  dueDate: string;
  revisionAllowance: number;
  status: 'Draft' | 'Submitted' | 'In Production' | 'Approved' | 'Completed';
  notes: string;
}

export interface CreativeDeliverable extends BaseEntity {
  ref: string; // POEAGE-CRT-0001
  clientId: string;
  campaignId?: string;
  briefId?: string;
  title: string;
  kind: 'Poster' | 'Carousel' | 'Reel' | 'Short Video' | 'Story' | 'Banner' | 'Ad Creative' | 'Thumbnail' | 'Copy';
  dimensions: string;
  durationSec?: number;
  language: string;
  assignedToId: string;
  dueDate: string;
  currentVersion: number;
  revisionCount: number;
  revisionAllowance: number;
  isOriginalDeliverable: boolean;
  isChargeableExtra: boolean;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  previewColor: string;
  caption: string;
  hashtags: string;
  scriptText?: string;
  reviewNotes: string;
  status:
    | 'Brief Received'
    | 'Assigned'
    | 'In Production'
    | 'Internal Review'
    | 'Client Review'
    | 'Revision Required'
    | 'Approved'
    | 'Completed';
}

export interface ContentCalendarEntry extends BaseEntity {
  ref: string; // POEAGE-CNT-0001
  clientId: string;
  campaignId?: string;
  deliverableId?: string;
  title: string;
  category: string;
  platform: string;
  accountLabel: string;
  plannedDate: string;
  plannedTime: string;
  assignedManagerId: string;
  approvalStatus: 'Pending' | 'Approved' | 'Changes Requested';
  publishingStatus:
    | 'Draft'
    | 'Awaiting Creative'
    | 'Awaiting Approval'
    | 'Planned'
    | 'Scheduled — Local Demo'
    | 'Recorded Published — Demo'
    | 'Rescheduled'
    | 'Cancelled'
    | 'Recorded Issue';
  captionSummary: string;
}

export interface ApprovalRecord extends BaseEntity {
  ref: string; // POEAGE-APR-0001
  clientId: string;
  contactId?: string;
  deliverableId: string;
  deliverableTitle: string;
  versionNumber: number;
  submittedDate: string;
  dueDate: string;
  assignedManagerId: string;
  feedback: string;
  status: 'Draft' | 'Submitted — Demo Record' | 'Awaiting Review' | 'Changes Requested' | 'Recorded Approved' | 'Rejected' | 'Withdrawn';
}

export interface RevisionRequest extends BaseEntity {
  ref: string; // POEAGE-REV-0001
  clientId: string;
  deliverableId: string;
  deliverableTitle: string;
  previousVersion: number;
  revisionNumber: number;
  requestedChanges: string;
  requestedDate: string;
  dueDate: string;
  assignedToId: string;
  isChargeable: boolean;
  resolutionNotes: string;
  status: 'Requested' | 'Assigned' | 'In Progress' | 'Submitted for Review' | 'Approved Record' | 'Closed' | 'Cancelled';
}

export interface OrganicSocialSnapshot extends BaseEntity {
  clientId: string;
  platform: string;
  accountLabel: string;
  period: string; // YYYY-MM
  followersStart: number;
  followersEnd: number;
  impressions: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  videoViews: number;
  linkClicks: number;
  postsCount: number;
}

export interface SEOProject extends BaseEntity {
  clientId: string;
  website: string;
  objective: string;
  targetPages: string;
  category: string;
  assignedExecutiveId: string;
  startDate: string;
  reviewFrequency: 'Weekly' | 'Biweekly' | 'Monthly';
  tasksCompleted: number;
  tasksTotal: number;
  status: 'Active' | 'Paused' | 'Completed';
  notes: string;
}

export interface KeywordRecord extends BaseEntity {
  clientId: string;
  seoProjectId: string;
  keyword: string;
  targetPage: string;
  location: string;
  previousPosition: number | null;
  currentPosition: number | null;
  recordDate: string;
  illustrativeVolume: number;
  notes: string;
}

export interface WebsiteAnalyticsSnapshot extends BaseEntity {
  clientId: string;
  period: string; // YYYY-MM
  sessions: number;
  users: number;
  pageViews: number;
  formCompletions: number;
  conversions: number;
  attributedValuePaise: number;
  primarySource: string;
}

export interface EmailCampaignPlan extends BaseEntity {
  clientId: string;
  title: string;
  subject: string;
  preheader: string;
  audienceDescription: string;
  plannedSendDate: string;
  cta: string;
  bodyDraft: string;
  assignedWriterId: string;
  status: 'Draft' | 'Internal Review' | 'Client Review' | 'Approved' | 'Scheduled — Local Demo' | 'Recorded Completed';
}

export interface InfluencerCollaboration extends BaseEntity {
  creatorName: string;
  clientId: string;
  campaignId?: string;
  platform: string;
  category: string;
  deliverablesSummary: string;
  commercialFeePaise: number;
  plannedDate: string;
  disclosureRequirement: string;
  status: 'Proposed' | 'Negotiation' | 'Approved Record' | 'In Production' | 'Review Pending' | 'Recorded Delivered' | 'Completed' | 'Cancelled';
}

export interface Task extends BaseEntity {
  ref: string; // POEAGE-TSK-0001
  clientId: string;
  campaignId?: string;
  deliverableId?: string;
  title: string;
  category: string;
  assignedToId: string;
  estimatedMinutes: number;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  startDate: string;
  dueDate: string;
  status: 'Backlog' | 'To Do' | 'In Progress' | 'Internal Review' | 'Client Review' | 'Revision Required' | 'Blocked' | 'Done' | 'Cancelled';
  description: string;
}

export interface ResourceAllocation extends BaseEntity {
  employeeId: string;
  clientId: string;
  campaignId?: string;
  workCategory: string;
  plannedMinutes: number;
  startDate: string;
  endDate: string;
  priority: 'Low' | 'Medium' | 'High';
}

export interface TimesheetEntry extends BaseEntity {
  employeeId: string;
  clientId: string;
  campaignId?: string;
  taskId?: string;
  workDate: string;
  durationMinutes: number;
  description: string;
  billable: boolean;
  hourlyCostSnapshotPaise: number;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Rejected';
}

export interface AttendanceRecord extends BaseEntity {
  employeeId: string;
  date: string;
  checkIn: string;
  checkOut: string;
  recordedMinutes: number;
  status: 'Present' | 'Work From Home' | 'Half Day' | 'Leave' | 'Absent';
}

export interface MonthlyDeliverablePeriod extends BaseEntity {
  periodKey: string; // unique: agreementId|YYYY-MM
  clientId: string;
  agreementId: string;
  period: string; // YYYY-MM
  contractedPosters: number;
  contractedReels: number;
  contractedCaptions: number;
  completedPosters: number;
  completedReels: number;
  completedCaptions: number;
  platformPlacements: number;
  additionalApproved: number;
  revisionsUsed: number;
  revisionAllowance: number;
}

export interface ClientReport extends BaseEntity {
  ref: string; // POEAGE-RPT-0001
  clientId: string;
  title: string;
  period: string; // YYYY-MM
  sections: string[];
  executiveSummary: string;
  observations: string;
  recommendations: string;
  nextMonthPlan: string;
  snapshotMetrics: {
    impressions: number;
    clicks: number;
    leads: number;
    conversions: number;
    adSpendPaise: number;
    deliverablesCompleted: number;
  };
  status: 'Draft' | 'Generated — Demo';
}

export interface ClientSupportRequest extends BaseEntity {
  clientId: string;
  campaignId?: string;
  category: 'Creative Request' | 'Content Correction' | 'Campaign Concern' | 'Reporting Request' | 'Billing Enquiry' | 'Additional Service Request' | 'General Account Support';
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  assignedManagerId: string;
  dueDate: string;
  resolutionNotes: string;
  status: 'Open' | 'In Progress' | 'Waiting Client' | 'Resolved' | 'Closed';
}

export interface AdSpendLedgerEntry extends BaseEntity {
  clientId: string;
  campaignId: string;
  platform: string;
  period: string;
  spendPaise: number;
  fundingArrangement: 'Client Paid Directly' | 'Agency Paid on Client Behalf — Demo' | 'Recorded Client Advance' | 'Other';
  paymentRef: string;
  sourceLabel: string;
  recordedDate: string;
  notes: string;
}

export interface Invoice extends BaseEntity {
  ref: string; // POEAGE-INV-0001
  billingPeriodKey?: string; // unique for retainer invoices: clientId|agreementId|YYYY-MM
  clientId: string;
  agreementId?: string;
  campaignId?: string;
  billingPeriod: string;
  invoiceDate: string;
  dueDate: string;
  items: { description: string; qty: number; unitPricePaise: number }[];
  subtotalPaise: number;
  discountPaise: number;
  taxPercent: number;
  taxPaise: number;
  reimbursableAdSpendPaise: number;
  totalPaise: number;
  allocatedPaidPaise: number;
  status: 'Draft' | 'Issued' | 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Voided';
  notes: string;
}

export interface ClientPayment extends BaseEntity {
  ref: string; // POEAGE-PAY-0001
  clientId: string;
  paymentDate: string;
  amountPaise: number;
  method: 'Bank Transfer (Demo)' | 'UPI (Demo)' | 'Cheque (Demo)' | 'Cash (Demo)';
  invoiceId?: string;
  isAdFundDeposit: boolean;
  transactionRef: string;
  notes: string;
}

export interface AgencyExpense extends BaseEntity {
  ref: string; // POEAGE-AEX-0001
  date: string;
  category: string;
  vendorId?: string;
  clientId?: string;
  campaignId?: string;
  amountPaise: number;
  description: string;
  paymentMethod: string;
  status: 'Draft' | 'Posted' | 'Voided';
}

export interface Vendor extends BaseEntity {
  name: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  paymentTermsDays: number;
  taxReference: string;
  status: 'Active' | 'Inactive';
  notes: string;
}

export interface VendorPayment extends BaseEntity {
  vendorId: string;
  expenseId?: string;
  paymentDate: string;
  amountPaise: number;
  method: string;
  reference: string;
  notes: string;
}

export interface AppNotification extends BaseEntity {
  dedupeKey: string;
  category: 'Approvals' | 'Campaigns' | 'Budget' | 'Finance' | 'Deliverables' | 'Renewals' | 'Team' | 'Leads';
  title: string;
  message: string;
  linkPath: string;
  severity: 'info' | 'warning' | 'critical';
  read: boolean;
  dismissed: boolean;
}

export interface ActivityLog extends BaseEntity {
  timestamp: string;
  actorName: string;
  actorRole: string;
  module: string;
  recordRef: string;
  action: string;
  description: string;
}

export interface NumberSequence {
  prefix: string;
  nextValue: number;
}

export interface AppSetting {
  key: string;
  value: unknown;
}
