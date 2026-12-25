export type EntityBase = {
  id: string;
  ref: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  archived: boolean;
  version: number;
};

export type RoleId =
  | 'super_admin'
  | 'executive_director'
  | 'trustee'
  | 'program_manager'
  | 'fundraising_manager'
  | 'finance_manager'
  | 'accountant'
  | 'volunteer_coordinator'
  | 'field_officer'
  | 'case_manager'
  | 'csr_manager'
  | 'grant_manager'
  | 'inventory_manager'
  | 'compliance_officer'
  | 'me_officer'
  | 'donor_demo'
  | 'volunteer_demo';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'restore'
  | 'assign'
  | 'review'
  | 'approve'
  | 'export'
  | 'manage_settings';

export interface Organization extends EntityBase {
  name: string;
  shortName: string;
  orgType: 'Charitable Trust' | 'Society' | 'Section 8 Company' | 'Foundation';
  tagline: string;
  registrationRef: string;
  panDemoRef: string;
  reg12ABDemoRef: string;
  reg80GDemoRef: string;
  csr1DemoRef: string;
  fcraDemoRef: string;
  email: string;
  mobile: string;
  website: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  authorizedSignatory: string;
  signatoryDesignation: string;
  financialYear: string;
  receiptPrefix: string;
  receiptFooter: string;
  logoUrl: string;
}

export interface Branch extends EntityBase {
  name: string;
  code: string;
  district: string;
  city: string;
  address: string;
  mobile: string;
  email: string;
  managerId: string;
  status: 'Active' | 'Inactive';
}

export interface Department extends EntityBase {
  name: string;
  code: string;
  headEmployeeId: string;
  description: string;
  status: 'Active' | 'Inactive';
}

export interface Employee extends EntityBase {
  fullName: string;
  designation: string;
  departmentId: string;
  branchId: string;
  mobile: string;
  email: string;
  joiningDate: string;
  reportingManagerId?: string;
  roleId: RoleId;
  assignedProgramIds: string[];
  workingHours: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Consultant';
  status: 'Active' | 'On Leave' | 'Inactive';
}

export type DonorCategory =
  | 'Individual'
  | 'Corporate'
  | 'Foundation'
  | 'Charitable Trust'
  | 'Community Group'
  | 'Government Institution'
  | 'Anonymous Donor'
  | 'International Donor'
  | 'Other';

export type DonorStatus = 'New' | 'Active' | 'Recurring' | 'Inactive' | 'Archived';

export interface DonorGroup extends EntityBase {
  name: string;
  description: string;
  criteria: string;
  donorCount: number;
}

export interface Donor extends EntityBase {
  name: string;
  organizationName?: string;
  category: DonorCategory;
  contactPerson?: string;
  profession?: string;
  joiningDate: string;
  source: string;
  mobile: string;
  alternateMobile?: string;
  email: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  country: string;
  preferredProgramId?: string;
  preferredCampaignId?: string;
  donationFrequency: 'One-Time' | 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Annual';
  communicationPreference: 'Email' | 'Phone' | 'WhatsApp' | 'Post' | 'None';
  anonymousPreference: boolean;
  marketingConsent: boolean;
  acknowledgementPreference: 'Email PDF' | 'Printed Receipt' | 'Both';
  relationshipManagerId?: string;
  followUpDate?: string;
  tags: string[];
  groupId?: string;
  notes?: string;
  status: DonorStatus;
}

export type DonationType =
  | 'General Donation'
  | 'Campaign Donation'
  | 'Program-Specific Donation'
  | 'Restricted Donation'
  | 'Recurring Donation'
  | 'Corporate Donation'
  | 'Sponsorship Donation'
  | 'Anonymous Donation'
  | 'In-Kind Donation';

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Bank Transfer'
  | 'NEFT'
  | 'RTGS'
  | 'IMPS'
  | 'Cheque'
  | 'Demand Draft'
  | 'Other';

export type DonationStatus =
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Failed'
  | 'Cancelled'
  | 'Refunded';

export interface Donation extends EntityBase {
  donorId: string;
  donationDate: string;
  financialYear: string;
  amountPaise: number;
  currency: 'INR';
  type: DonationType;
  campaignId?: string;
  programId?: string;
  fundId: string;
  pledgeId?: string;
  recurringId?: string;
  sponsorshipId?: string;
  purpose: string;
  isRestricted: boolean;
  paymentMethod: PaymentMethod;
  transactionRef: string;
  chequeDetails?: string;
  anonymous: boolean;
  acknowledgementPreference: string;
  status: DonationStatus;
  receiptId?: string;
  receiptStatus: 'None' | 'Draft' | 'Issued' | 'Cancelled' | 'Reissued';
  branchId: string;
  notes?: string;
}

export interface DonationReceipt extends EntityBase {
  receiptNumber: string;
  donationId: string;
  donorId: string;
  donorNameSnapshot: string;
  donorAddressSnapshot: string;
  donationDate: string;
  amountPaise: number;
  amountInWords: string;
  purpose: string;
  paymentMethod: PaymentMethod;
  transactionRef: string;
  financialYear: string;
  issuedDate: string;
  authorizedSignatory: string;
  orgNameSnapshot: string;
  orgAddressSnapshot: string;
  orgRegSnapshot: string;
  status: 'Draft' | 'Issued' | 'Cancelled' | 'Reissued';
  reissueCount: number;
  cancelReason?: string;
}

export interface DonationRefund extends EntityBase {
  donationId: string;
  donorId: string;
  fundId: string;
  amountPaise: number;
  refundDate: string;
  reason: string;
  paymentMethod: PaymentMethod;
  refundRef: string;
  approvedBy: string;
  status: 'Recorded' | 'Completed';
}

export type RecurringFrequency =
  | 'Weekly'
  | 'Monthly'
  | 'Quarterly'
  | 'Half-Yearly'
  | 'Annual'
  | 'Custom';

export interface RecurringDonation extends EntityBase {
  donorId: string;
  amountPaise: number;
  frequency: RecurringFrequency;
  startDate: string;
  endDate?: string;
  nextExpectedDate: string;
  paymentMethod: PaymentMethod;
  campaignId?: string;
  fundId: string;
  programId?: string;
  status: 'Active' | 'Paused' | 'Cancelled' | 'Completed';
  instalmentsGenerated: string[];
  missedCount: number;
  notes?: string;
}

export interface DonationPledge extends EntityBase {
  donorId: string;
  pledgedAmountPaise: number;
  fulfilledAmountPaise: number;
  pledgeDate: string;
  expectedPaymentDate: string;
  campaignId?: string;
  fundId: string;
  assignedEmployeeId?: string;
  status: 'Open' | 'Partially Fulfilled' | 'Fulfilled' | 'Overdue' | 'Cancelled';
  linkedDonationIds: string[];
  notes?: string;
}

export type SponsorshipCategory =
  | 'Child Education'
  | 'Student Scholarship'
  | 'Healthcare Assistance'
  | 'Elderly Care'
  | 'Family Support'
  | 'Skill Development'
  | 'Community Project';

export interface Sponsorship extends EntityBase {
  sponsorDonorId: string;
  beneficiaryRefLabel: string;
  beneficiaryId?: string;
  programId: string;
  fundId: string;
  category: SponsorshipCategory;
  startDate: string;
  endDate?: string;
  agreedAmountPaise: number;
  frequency: RecurringFrequency;
  totalReceivedPaise: number;
  coordinatorId: string;
  reviewDate: string;
  status: 'Active' | 'Renewal Due' | 'Completed' | 'Terminated';
  notes?: string;
}

export type CampaignCategory =
  | 'Education'
  | 'Healthcare'
  | 'Hunger Relief'
  | 'Disaster Relief'
  | 'Women Empowerment'
  | 'Child Welfare'
  | 'Elderly Care'
  | 'Environmental Protection'
  | 'Rural Development'
  | 'Livelihood Development'
  | 'Disability Support'
  | 'Animal Welfare'
  | 'Community Development';

export interface Campaign extends EntityBase {
  name: string;
  category: CampaignCategory;
  description: string;
  objectives: string;
  targetAmountPaise: number;
  startDate: string;
  endDate: string;
  targetBeneficiaries: number;
  geographicArea: string;
  district: string;
  managerId: string;
  programId?: string;
  fundId: string;
  branchId: string;
  status: 'Draft' | 'Scheduled' | 'Active' | 'Paused' | 'Completed' | 'Cancelled';
  notes?: string;
}

export type BeneficiaryCategory =
  | 'Children'
  | 'Students'
  | 'Women'
  | 'Senior Citizens'
  | 'Persons with Disabilities'
  | 'Low-Income Families'
  | 'Unemployed Youth'
  | 'Patients Requiring Assistance'
  | 'Disaster-Affected Families'
  | 'Rural Communities'
  | 'Other Vulnerable Groups';

export type BeneficiaryStatus =
  | 'Application Received'
  | 'Under Review'
  | 'Additional Information Required'
  | 'Approved'
  | 'Waitlisted'
  | 'Active'
  | 'Completed'
  | 'Rejected'
  | 'Archived';

export interface Household extends EntityBase {
  headName: string;
  memberCount: number;
  village: string;
  district: string;
  state: string;
  pinCode: string;
  incomeBracket: string;
  housingType: string;
  primaryNeed: string;
  notes?: string;
}

export interface Beneficiary extends EntityBase {
  name: string;
  anonymizedCode: string;
  ageGroup: '0-5' | '6-12' | '13-17' | '18-25' | '26-40' | '41-60' | '60+';
  gender: 'Female' | 'Male' | 'Other' | 'Prefer not to say';
  householdId?: string;
  category: BeneficiaryCategory;
  occupation: string;
  educationLevel: string;
  village: string;
  town: string;
  district: string;
  state: string;
  pinCode: string;
  requestedAssistance: string;
  programId: string;
  referralSource: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  applicationDate: string;
  caseManagerId: string;
  branchId: string;
  dataConsent: boolean;
  contactConsent: boolean;
  publicationConsent: boolean;
  guardianName?: string;
  consentDate: string;
  reviewNotes?: string;
  status: BeneficiaryStatus;
}

export interface BeneficiaryApplication extends EntityBase {
  beneficiaryId: string;
  programId: string;
  requestedAssistance: string;
  applicationDate: string;
  stage:
    | 'Submitted'
    | 'Initial Screening'
    | 'Document Review'
    | 'Field Verification'
    | 'Human Review'
    | 'Approved'
    | 'Waitlisted'
    | 'Rejected';
  eligibilityChecklist: { label: string; checked: boolean }[];
  reviewerId: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  reviewDeadline: string;
  decision?: 'Approved' | 'Waitlisted' | 'Rejected';
  decisionReason?: string;
  missingDocs?: string;
  comments?: string;
}

export interface BeneficiaryCase extends EntityBase {
  beneficiaryId: string;
  caseWorkerId: string;
  programId: string;
  category:
    | 'Education Assistance'
    | 'Healthcare Assistance'
    | 'Family Support'
    | 'Employment Support'
    | 'Rehabilitation Support'
    | 'Food Assistance'
    | 'Housing Support'
    | 'Emergency Relief';
  description: string;
  identifiedNeeds: string;
  assistancePlan: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  openedDate: string;
  targetCompletionDate: string;
  reviewDate: string;
  status:
    | 'Open'
    | 'Assessment'
    | 'Assistance Planned'
    | 'In Progress'
    | 'Follow-up Required'
    | 'Resolved'
    | 'Closed';
  closureSummary?: string;
  notes: { id: string; date: string; author: string; text: string }[];
}

export interface AssistanceRecord extends EntityBase {
  beneficiaryId: string;
  householdId?: string;
  programId: string;
  projectId?: string;
  category:
    | 'Educational Scholarship'
    | 'School Supplies'
    | 'Food Kits'
    | 'Medical Assistance'
    | 'Clothing'
    | 'Financial Assistance'
    | 'Skill Training'
    | 'Assistive Devices'
    | 'Housing Materials'
    | 'Emergency Relief';
  description: string;
  quantity: number;
  approvedAmountPaise: number;
  actualAmountPaise: number;
  fundId: string;
  inventoryItemId?: string;
  deliveryDate: string;
  assignedOfficerId: string;
  acknowledgementRef?: string;
  status: 'Requested' | 'Approved' | 'Scheduled' | 'Partially Delivered' | 'Delivered' | 'Cancelled';
}

export interface FollowUp extends EntityBase {
  entityType: 'donor' | 'beneficiary' | 'case' | 'grant' | 'csr';
  entityId: string;
  title: string;
  scheduledDate: string;
  assignedToId: string;
  outcome?: string;
  status: 'Scheduled' | 'Completed' | 'Overdue' | 'Cancelled';
  notes?: string;
}

export type VolunteerCategory =
  | 'Student Volunteer'
  | 'Professional Volunteer'
  | 'Corporate Volunteer'
  | 'Community Volunteer'
  | 'Remote Volunteer'
  | 'Event Volunteer'
  | 'Skilled Volunteer';

export interface Volunteer extends EntityBase {
  fullName: string;
  category: VolunteerCategory;
  ageGroup: '18-25' | '26-35' | '36-45' | '46-60' | '60+';
  email: string;
  mobile: string;
  district: string;
  occupation: string;
  education: string;
  skills: string[];
  languages: string[];
  preferredActivities: string[];
  preferredProgramIds: string[];
  availableDays: string[];
  availableSlots: string;
  emergencyContact: string;
  joiningDate: string;
  coordinatorId: string;
  branchId: string;
  trainingCompleted: boolean;
  consentStatus: boolean;
  notes?: string;
  status: 'Applied' | 'Under Review' | 'Approved' | 'Active' | 'Unavailable' | 'Inactive' | 'Archived';
}

export interface VolunteerAssignment extends EntityBase {
  volunteerId: string;
  programId: string;
  projectId?: string;
  eventId?: string;
  activity: string;
  location: string;
  assignmentDate: string;
  startTime: string;
  endTime: string;
  coordinatorId: string;
  requiredSkills: string[];
  status: 'Assigned' | 'Accepted' | 'Declined' | 'In Progress' | 'Completed' | 'Cancelled';
  notes?: string;
}

export interface VolunteerAttendance extends EntityBase {
  volunteerId: string;
  assignmentId: string;
  date: string;
  checkIn: string;
  checkOut: string;
  breakMinutes: number;
  totalMinutes: number;
  status: 'Present' | 'Absent' | 'Late' | 'Excused' | 'Pending Approval';
  approved: boolean;
  approvedBy?: string;
  notes?: string;
}

export interface VolunteerTraining extends EntityBase {
  title: string;
  category:
    | 'NGO Orientation'
    | 'Field Safety'
    | 'Community Engagement'
    | 'Event Management'
    | 'First Aid Awareness'
    | 'Child Safeguarding Awareness'
    | 'Environmental Awareness'
    | 'Role-Specific Training';
  trainer: string;
  date: string;
  durationHours: number;
  location: string;
  description: string;
  participantIds: string[];
  completedIds: string[];
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
}

export interface VolunteerCertificate extends EntityBase {
  certificateNumber: string;
  volunteerId: string;
  programId?: string;
  activityTitle: string;
  approvedHours: number;
  issueDate: string;
  authorizedSignatory: string;
  status: 'Issued' | 'Reissued' | 'Revoked';
  revokeReason?: string;
}

export type ProgramCategory =
  | 'Education Development'
  | 'Healthcare'
  | 'Hunger Relief'
  | 'Women Empowerment'
  | 'Rural Development'
  | 'Environmental Protection'
  | 'Elderly Welfare'
  | 'Disability Inclusion'
  | 'Youth Development'
  | 'Skill Development'
  | 'Disaster Response';

export interface Program extends EntityBase {
  name: string;
  category: ProgramCategory;
  description: string;
  objectives: string;
  targetPopulation: string;
  targetBeneficiaries: number;
  districts: string[];
  startDate: string;
  endDate?: string;
  managerId: string;
  teamIds: string[];
  approvedBudgetPaise: number;
  fundId: string;
  branchId: string;
  status: 'Planning' | 'Scheduled' | 'Active' | 'On Hold' | 'Completed' | 'Cancelled';
}

export interface Project extends EntityBase {
  name: string;
  programId: string;
  description: string;
  objectives: string;
  district: string;
  village: string;
  startDate: string;
  targetCompletionDate: string;
  managerId: string;
  assignedEmployeeIds: string[];
  assignedVolunteerIds: string[];
  fundId: string;
  approvedBudgetPaise: number;
  targetBeneficiaries: number;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  branchId: string;
  status:
    | 'Draft'
    | 'Approved'
    | 'Planning'
    | 'In Progress'
    | 'Delayed'
    | 'On Hold'
    | 'Completed'
    | 'Cancelled';
}

export interface Milestone extends EntityBase {
  projectId: string;
  title: string;
  dueDate: string;
  weight: number;
  completed: boolean;
  completedDate?: string;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Delayed';
}

export interface NgoEvent extends EntityBase {
  title: string;
  category:
    | 'Fundraising Event'
    | 'Food Distribution'
    | 'Medical Awareness Camp'
    | 'Education Workshop'
    | 'Blood Donation Awareness'
    | 'Environmental Campaign'
    | 'Tree Plantation'
    | 'Volunteer Orientation'
    | 'Community Outreach'
    | 'CSR Event'
    | 'Charity Awareness Event';
  description: string;
  programId?: string;
  projectId?: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  district: string;
  organizerId: string;
  expectedParticipants: number;
  registeredParticipants: number;
  volunteerRequired: number;
  assignedVolunteerIds: string[];
  budgetPaise: number;
  branchId: string;
  status:
    | 'Draft'
    | 'Scheduled'
    | 'Registration Open'
    | 'In Progress'
    | 'Completed'
    | 'Postponed'
    | 'Cancelled';
}

export interface FieldActivity extends EntityBase {
  activityType:
    | 'Beneficiary Assessment'
    | 'Household Visit'
    | 'Community Survey'
    | 'Assistance Distribution'
    | 'Program Monitoring'
    | 'Project Inspection'
    | 'Awareness Activity'
    | 'Volunteer Coordination';
  programId: string;
  projectId?: string;
  beneficiaryId?: string;
  fieldOfficerId: string;
  date: string;
  village: string;
  district: string;
  plannedActivity: string;
  observations: string;
  outcome: string;
  followUpDate?: string;
  status: 'Planned' | 'In Progress' | 'Completed' | 'Follow-up Required' | 'Cancelled';
}

export interface CSRPartner extends EntityBase {
  companyName: string;
  industry: string;
  contactPerson: string;
  designation: string;
  email: string;
  mobile: string;
  address: string;
  focusAreas: string[];
  partnershipStartDate: string;
  annualCommitmentPaise: number;
  relationshipManagerId: string;
  status:
    | 'Prospect'
    | 'Discussion'
    | 'Proposal Submitted'
    | 'Approved'
    | 'Active'
    | 'Renewal Due'
    | 'Closed';
  notes?: string;
}

export interface CSRProject extends EntityBase {
  partnerId: string;
  programId: string;
  projectId?: string;
  title: string;
  scope: string;
  approvedFundingPaise: number;
  receivedFundingPaise: number;
  reportingSchedule: string;
  targetBeneficiaries: number;
  managerId: string;
  fundId: string;
  status: 'Proposal' | 'Approved' | 'Active' | 'Completed' | 'Closed';
}

export interface Grant extends EntityBase {
  title: string;
  fundingOrg: string;
  category:
    | 'Foundation'
    | 'Corporate Foundation'
    | 'Government Program'
    | 'Institutional Donor'
    | 'International Foundation'
    | 'Community Organization'
    | 'Other';
  applicationDate: string;
  requestedAmountPaise: number;
  approvedAmountPaise: number;
  receivedAmountPaise: number;
  purpose: string;
  startDate: string;
  endDate: string;
  reportingDeadline: string;
  programId: string;
  projectId?: string;
  fundId: string;
  managerId: string;
  restrictions?: string;
  status:
    | 'Identified'
    | 'Application Draft'
    | 'Submitted Record'
    | 'Under Review'
    | 'Approved'
    | 'Rejected'
    | 'Active'
    | 'Reporting Due'
    | 'Completed'
    | 'Closed';
}

export interface Fund extends EntityBase {
  name: string;
  type:
    | 'General Fund'
    | 'Restricted Fund'
    | 'Program Fund'
    | 'Campaign Fund'
    | 'Grant Fund'
    | 'CSR Fund'
    | 'Emergency Relief Fund'
    | 'Endowment Fund'
    | 'Other Designated Fund';
  fundingSource: string;
  programId?: string;
  projectId?: string;
  openingBalancePaise: number;
  restrictions?: string;
  effectiveDate: string;
  expiryDate?: string;
  managerId: string;
  status: 'Active' | 'Restricted' | 'Closed';
}

export interface FundTransaction extends EntityBase {
  fundId: string;
  date: string;
  type: 'Receipt' | 'Refund' | 'Expense' | 'Transfer In' | 'Transfer Out' | 'Adjustment';
  amountPaise: number;
  sourceRefType: string;
  sourceRefId: string;
  description: string;
}

export interface FundAllocation extends EntityBase {
  fundId: string;
  programId?: string;
  projectId?: string;
  budgetId?: string;
  amountPaise: number;
  allocationDate: string;
  approvedBy: string;
  purpose: string;
  status: 'Draft' | 'Approved' | 'Utilized' | 'Released';
}

export interface Budget extends EntityBase {
  name: string;
  type:
    | 'Annual Organization Budget'
    | 'Program Budget'
    | 'Project Budget'
    | 'Event Budget'
    | 'Campaign Budget'
    | 'Grant Budget'
    | 'Branch Budget';
  financialYear: string;
  programId?: string;
  projectId?: string;
  fundId: string;
  category: string;
  plannedAmountPaise: number;
  approvedAmountPaise: number;
  committedAmountPaise: number;
  managerId: string;
  status: 'Draft' | 'Approved' | 'Revised' | 'Closed';
}

export interface Expense extends EntityBase {
  date: string;
  financialYear: string;
  category:
    | 'Beneficiary Assistance'
    | 'Program Activities'
    | 'Salaries'
    | 'Volunteer Support'
    | 'Travel'
    | 'Training'
    | 'Procurement'
    | 'Rent'
    | 'Utilities'
    | 'Administration'
    | 'Fundraising'
    | 'Emergency Relief';
  description: string;
  amountPaise: number;
  vendorId?: string;
  paymentMethod: PaymentMethod;
  fundId: string;
  programId?: string;
  projectId?: string;
  campaignId?: string;
  eventId?: string;
  budgetId?: string;
  branchId: string;
  submittedById: string;
  approvedById?: string;
  paymentRef?: string;
  status:
    | 'Draft'
    | 'Submitted'
    | 'Under Review'
    | 'Approved'
    | 'Rejected'
    | 'Payment Recorded'
    | 'Cancelled';
}

export interface Reimbursement extends EntityBase {
  claimantType: 'Employee' | 'Volunteer';
  claimantId: string;
  date: string;
  description: string;
  claimedAmountPaise: number;
  approvedAmountPaise: number;
  programId?: string;
  fundId: string;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Paid' | 'Rejected';
  paymentDate?: string;
  paymentRef?: string;
}

export interface LedgerAccount extends EntityBase {
  code: string;
  name: string;
  category: 'Assets' | 'Liabilities' | 'Fund Balances' | 'Income' | 'Expenses';
  openingBalancePaise: number;
  isSystem: boolean;
}

export interface JournalLine {
  accountId: string;
  debitPaise: number;
  creditPaise: number;
  memo?: string;
}

export interface JournalEntry extends EntityBase {
  voucherNumber: string;
  date: string;
  financialYear: string;
  fundId: string;
  narration: string;
  sourceRef?: string;
  lines: JournalLine[];
  status: 'Draft' | 'Posted' | 'Reversed';
}

export interface BankTransaction extends EntityBase {
  date: string;
  description: string;
  reference: string;
  type: 'Credit' | 'Debit';
  amountPaise: number;
  reconciled: boolean;
  matchedJournalId?: string;
}

export interface Warehouse extends EntityBase {
  name: string;
  district: string;
  address: string;
  managerId: string;
  capacityNotes: string;
  status: 'Active' | 'Inactive';
}

export interface InventoryItem extends EntityBase {
  itemCode: string;
  name: string;
  category: string;
  unit: string;
  warehouseId: string;
  availableStock: number;
  reservedStock: number;
  minimumStock: number;
  unitValuePaise: number;
  batchNumber?: string;
  expiryDate?: string;
  status: 'Active' | 'Inactive';
}

export interface StockMovement extends EntityBase {
  itemId: string;
  warehouseId: string;
  date: string;
  type:
    | 'Donation Receipt'
    | 'Purchase Receipt'
    | 'Warehouse Transfer'
    | 'Beneficiary Distribution'
    | 'Event Consumption'
    | 'Return'
    | 'Approved Adjustment'
    | 'Damage'
    | 'Expiry Write-off';
  quantity: number;
  direction: 'IN' | 'OUT';
  referenceId?: string;
  notes?: string;
}

export interface InKindDonation extends EntityBase {
  donorId: string;
  date: string;
  itemName: string;
  category: string;
  quantity: number;
  unit: string;
  condition: 'New' | 'Good' | 'Fair';
  batchNumber?: string;
  expiryDate?: string;
  estimatedValuePaise: number;
  valuationBasis: string;
  warehouseId: string;
  programId?: string;
  receivedById: string;
  status: 'Received' | 'Quality Reviewed' | 'Stocked';
}

export interface Vendor extends EntityBase {
  name: string;
  contactPerson: string;
  mobile: string;
  email: string;
  address: string;
  category: string;
  paymentTerms: string;
  status: 'Active' | 'Inactive';
}

export interface PurchaseOrder extends EntityBase {
  poNumber: string;
  vendorId: string;
  programId?: string;
  fundId: string;
  orderDate: string;
  expectedDeliveryDate: string;
  itemSummary: string;
  quantity: number;
  unitCostPaise: number;
  totalAmountPaise: number;
  receivedQuantity: number;
  status: 'Requested' | 'Approved' | 'Ordered' | 'Partially Received' | 'Received' | 'Cancelled';
}

export interface Distribution extends EntityBase {
  type:
    | 'Food Kit Distribution'
    | 'Clothing Distribution'
    | 'School Kit Distribution'
    | 'Disaster Relief Distribution'
    | 'Medical Supply Distribution'
    | 'Community Assistance';
  programId: string;
  projectId?: string;
  campaignId?: string;
  date: string;
  location: string;
  district: string;
  warehouseId: string;
  itemId: string;
  coordinatorId: string;
  beneficiaryCount: number;
  quantityPerBeneficiary: number;
  totalPlannedQty: number;
  deliveredQty: number;
  status:
    | 'Planned'
    | 'Approved'
    | 'Stock Reserved'
    | 'In Progress'
    | 'Partially Completed'
    | 'Completed'
    | 'Cancelled';
}

export interface ImpactIndicator extends EntityBase {
  name: string;
  programId: string;
  projectId?: string;
  category: 'Output' | 'Outcome' | 'Quantitative' | 'Qualitative';
  definition: string;
  unit: string;
  baselineValue: number;
  targetValue: number;
  currentValue: number;
  frequency: 'Monthly' | 'Quarterly' | 'Annual';
  dataSource: string;
  responsibleOfficerId: string;
  measurementDate: string;
  status: 'Active' | 'On Track' | 'At Risk' | 'Achieved';
}

export interface ImpactMeasurement extends EntityBase {
  indicatorId: string;
  period: string;
  measuredValue: number;
  date: string;
  countingMethod: string;
  notes?: string;
}

export interface Survey extends EntityBase {
  title: string;
  type:
    | 'Beneficiary Needs Assessment'
    | 'Community Feedback'
    | 'Program Evaluation'
    | 'Volunteer Feedback'
    | 'Post-Training Assessment'
    | 'Event Satisfaction'
    | 'Household Survey';
  programId?: string;
  questionCount: number;
  responseCount: number;
  startDate: string;
  endDate: string;
  status: 'Draft' | 'Active' | 'Closed';
}

export interface SurveyResponse extends EntityBase {
  surveyId: string;
  date: string;
  rating: number;
  summary: string;
  anonymous: boolean;
}

export interface SuccessStory extends EntityBase {
  title: string;
  programId: string;
  projectId?: string;
  anonymizedRef: string;
  initialSituation: string;
  assistanceProvided: string;
  documentedOutcome: string;
  outcomeDate: string;
  publicationConsent: boolean;
  status: 'Draft' | 'Under Review' | 'Approved' | 'Published (Demo)';
}

export interface Task extends EntityBase {
  title: string;
  description: string;
  programId?: string;
  projectId?: string;
  eventId?: string;
  assignedEmployeeId?: string;
  assignedVolunteerId?: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  startDate: string;
  dueDate: string;
  status:
    | 'To Do'
    | 'In Progress'
    | 'Waiting for Information'
    | 'Blocked'
    | 'Under Review'
    | 'Approved'
    | 'Completed'
    | 'Cancelled';
}

export interface Meeting extends EntityBase {
  title: string;
  type: 'Board Meeting' | 'Program Review' | 'Donor Briefing' | 'Volunteer Huddle' | 'CSR Sync' | 'Compliance Review';
  date: string;
  time: string;
  location: string;
  organizerId: string;
  agenda: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
}

export interface ComplianceRecord extends EntityBase {
  category: string;
  registrationRef: string;
  applicableOrgType: string;
  issuingAuthority: string;
  effectiveDate: string;
  expiryDate?: string;
  dueDate: string;
  responsibleOfficerId: string;
  sourceReference: string;
  status:
    | 'Not Applicable'
    | 'Pending'
    | 'In Progress'
    | 'Under Review'
    | 'Submission Recorded'
    | 'Completed'
    | 'Renewal Due'
    | 'Expired';
  notes?: string;
}

export interface DocumentRecord extends EntityBase {
  fileName: string;
  category: string;
  description: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  financialYear: string;
  fileType: string;
  fileSizeBytes: number;
  uploadedBy: string;
  uploadDate: string;
  expiryDate?: string;
  hasBlob: boolean;
  tags: string[];
  status: 'Active' | 'Under Review' | 'Expired' | 'Archived';
}

export interface DocumentBlob {
  id: string;
  documentId: string;
  mimeType: string;
  blob: Blob;
  createdAt: string;
}

export interface CommunicationRecord extends EntityBase {
  category: string;
  recipientType: 'Donor' | 'Volunteer' | 'Beneficiary' | 'CSR Partner' | 'Grant Agency' | 'Internal';
  recipientName: string;
  subject: string;
  message: string;
  channel: 'Email' | 'WhatsApp' | 'SMS' | 'Internal Note';
  date: string;
  assignedEmployeeId: string;
  followUpDate?: string;
  status: 'Draft Created' | 'Copied' | 'Manually Recorded' | 'Simulated';
}

export interface NotificationItem {
  id: string;
  eventKey: string;
  category: string;
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  createdAt: string;
  read: boolean;
  route: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  module: string;
  entityRef?: string;
  summary: string;
}

export interface AppSettings {
  id: 'default';
  theme: 'light' | 'dark' | 'system';
  tableDensity: 'compact' | 'comfortable';
  dateFormat: 'dd MMM yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd';
  activeFinancialYear: string;
  lowStockThreshold: number;
  expiryReminderDays: number;
  budgetAlertPercent: number;
  enableDonationReminders: boolean;
  enableVolunteerReminders: boolean;
  enableComplianceReminders: boolean;
  enableInventoryAlerts: boolean;
}
