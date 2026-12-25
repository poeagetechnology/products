import type {
  ComplianceCategory,
  Department,
  DocumentCategory,
  EntityType,
  PaymentMethod,
  RoleId,
} from '@/constants/branding';

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  isArchived: boolean;
  version?: number;
}

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  city: string;
  state: string;
  address: string;
  phone: string;
  email: string;
  managerId?: string;
  isActive: boolean;
}

export interface Employee extends BaseEntity {
  employeeCode: string;
  fullName: string;
  designation: string;
  department: Department;
  branchId: string;
  email: string;
  mobile: string;
  joiningDate: string;
  reportingManagerId?: string;
  roleId: RoleId;
  weeklyCapacityHours: number;
  hourlyInternalCost: number;
  hourlyBillingRate: number;
  skills: string[];
  isActive: boolean;
}

export interface ClientGroup extends BaseEntity {
  code: string;
  name: string;
  primaryContactName: string;
  description: string;
  branchId: string;
  partnerId: string;
}

export interface Client extends BaseEntity {
  clientCode: string;
  name: string;
  legalBusinessName: string;
  tradeName: string;
  entityType: EntityType;
  groupId?: string;
  dateOfIncorporation?: string;
  dateOfBirth?: string;
  industry: string;
  category: 'Retainer' | 'Premium' | 'Standard' | 'Seasonal' | 'VIP';
  source: string;
  pan: string; // Fictional / demo identifier
  tan?: string;
  gstin?: string;
  cin?: string;
  llpin?: string;
  udyamNo?: string;
  contactPerson: string;
  mobile: string;
  alternateMobile?: string;
  email: string;
  alternateEmail?: string;
  website?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  country: string;
  assignedPartnerId: string;
  assignedManagerId: string;
  assignedExecutiveId: string;
  branchId: string;
  onboardingDate: string;
  selectedServices: string[];
  billingFrequency: 'Monthly' | 'Quarterly' | 'Annual' | 'One-Time';
  agreedAnnualFee: number;
  internalNotes: string;
  status: 'Active' | 'Onboarding' | 'Inactive' | 'On Hold';
}

export interface Lead extends BaseEntity {
  leadCode: string;
  prospectName: string;
  businessName: string;
  entityType: EntityType;
  mobile: string;
  email: string;
  requiredServices: string[];
  source: string;
  estimatedFee: number;
  assignedEmployeeId: string;
  nextFollowUpDate: string;
  stage:
    | 'New Enquiry'
    | 'Contacted'
    | 'Consultation Scheduled'
    | 'Proposal Sent'
    | 'Negotiation'
    | 'Converted'
    | 'Lost';
  notes: string;
  convertedClientId?: string;
  convertedAt?: string;
}

export interface OnboardingChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  completedAt?: string;
  completedBy?: string;
}

export interface OnboardingChecklist extends BaseEntity {
  clientId: string;
  items: OnboardingChecklistItem[];
  assignedEmployeeId: string;
  status: 'In Progress' | 'Completed';
}

export type KYCStatus =
  | 'Not Requested'
  | 'Requested'
  | 'Received'
  | 'Under Review'
  | 'Accepted Internally'
  | 'Rejected'
  | 'Expired'
  | 'Not Applicable';

export interface KYCRecord extends BaseEntity {
  clientId: string;
  documentType: string;
  referenceLabel: string;
  status: KYCStatus;
  reviewerId?: string;
  reviewComments?: string;
  rejectionReason?: string;
  expiryDate?: string;
  documentId?: string;
  required: boolean;
}

export interface ServiceItem extends BaseEntity {
  code: string;
  name: string;
  category: ComplianceCategory | 'Advisory' | 'Registration';
  description: string;
  standardFee: number;
  billingUnit: 'One-Time' | 'Monthly' | 'Quarterly' | 'Annual' | 'Per Assignment' | 'Hourly';
  taxRate: number;
  estimatedHours: number;
  defaultChecklist: string[];
  sacCode: string;
  isActive: boolean;
}

export interface Engagement extends BaseEntity {
  engagementCode: string;
  clientId: string;
  serviceId: string;
  serviceName: string;
  serviceCategory: string;
  financialYear: string;
  scopeOfWork: string;
  deliverables: string[];
  startDate: string;
  endDate: string;
  renewalDate?: string;
  assignedPartnerId: string;
  assignedManagerId: string;
  teamIds: string[];
  agreedFee: number;
  billingSchedule: 'Monthly' | 'Quarterly' | 'Annual' | 'One-Time' | 'Milestone';
  status:
    | 'Draft'
    | 'Proposed'
    | 'Accepted'
    | 'Active'
    | 'On Hold'
    | 'Completed'
    | 'Terminated'
    | 'Renewal Due';
  terms: string;
  notes: string;
}

export type FilingWorkflowStatus =
  | 'Not Started'
  | 'Documents Requested'
  | 'Documents Received'
  | 'Preparation In Progress'
  | 'Reconciliation Pending'
  | 'Prepared'
  | 'Under Review'
  | 'Corrections Required'
  | 'Approved Internally'
  | 'Ready for Filing'
  | 'Filing Recorded'
  | 'Completed';

export interface GSTRegistration extends BaseEntity {
  clientId: string;
  gstin: string;
  legalName: string;
  tradeName: string;
  registrationDate: string;
  state: string;
  registrationType: 'Regular' | 'Composition' | 'Casual' | 'ISD';
  filingFrequency: 'Monthly' | 'QRMP' | 'Quarterly';
  status: 'Active' | 'Suspended' | 'Cancelled';
  assignedEmployeeId: string;
}

export interface GSTReturn extends BaseEntity {
  referenceNo: string;
  clientId: string;
  gstRegistrationId?: string;
  gstin: string;
  returnType: 'GSTR-1' | 'GSTR-3B' | 'GSTR-9' | 'GSTR-9C' | 'CMP-08' | 'GSTR-4';
  financialYear: string;
  taxPeriod: string;
  dueDate: string;
  taxableTurnover: number;
  exemptTurnover: number;
  nilRatedTurnover: number;
  igst: number;
  cgst: number;
  sgst: number;
  cess: number;
  eligibleItc: number;
  reverseCharge: number;
  interest: number;
  lateFee: number;
  estimatedPayable: number;
  paymentRef?: string;
  filingAckNo?: string;
  filingRecordedDate?: string;
  assignedEmployeeId: string;
  reviewerId?: string;
  reviewStatus: 'Pending' | 'Under Review' | 'Changes Requested' | 'Approved Internally';
  status: FilingWorkflowStatus;
  remarks: string;
}

export interface GSTReconciliationRecord extends BaseEntity {
  clientId: string;
  period: string;
  supplierGstin: string;
  invoiceNo: string;
  invoiceDate: string;
  booksTaxableValue: number;
  booksTax: number;
  gstr2bTaxableValue: number;
  gstr2bTax: number;
  matchStatus: 'Matched' | 'Value Mismatch' | 'Missing in 2B' | 'Missing in Books' | 'Duplicate';
  reviewed: boolean;
  notes: string;
}

export interface IncomeTaxReturn extends BaseEntity {
  referenceNo: string;
  clientId: string;
  financialYear: string;
  assessmentYear: string;
  returnCategory: 'ITR-1' | 'ITR-2' | 'ITR-3' | 'ITR-4' | 'ITR-5' | 'ITR-6' | 'ITR-7';
  residentialStatus: 'Resident' | 'RNOR' | 'Non-Resident';
  taxRegime: 'New' | 'Old';
  dueDate: string;
  incomeSalary: number;
  incomeHouseProperty: number;
  incomeBusiness: number;
  incomeCapitalGains: number;
  incomeOtherSources: number;
  grossTotalIncome: number;
  deductions: number;
  taxableIncome: number;
  estimatedTaxLiability: number;
  tdsCredit: number;
  tcsCredit: number;
  advanceTaxPaid: number;
  selfAssessmentTaxPaid: number;
  estimatedRefundOrPayable: number;
  filingAckNo?: string;
  filingRecordedDate?: string;
  eVerificationStatus: 'Pending' | 'Recorded Internally' | 'Not Applicable';
  assignedEmployeeId: string;
  reviewerId?: string;
  reviewStatus: 'Pending' | 'Under Review' | 'Changes Requested' | 'Approved Internally';
  status: FilingWorkflowStatus;
  notes: string;
}

export interface TaxRuleSet extends BaseEntity {
  assessmentYear: string;
  regime: 'New' | 'Old';
  standardDeduction: number;
  slabs: Array<{ upTo: number | null; rate: number }>;
  cessRate: number;
  rebateLimit: number;
  sourceLabel: string;
  isDemoConfig: boolean;
}

export interface TDSReturn extends BaseEntity {
  referenceNo: string;
  clientId: string;
  tan: string;
  returnCategory: '24Q' | '26Q' | '27Q' | '27EQ';
  financialYear: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  deductionAmount: number;
  depositAmount: number;
  dueDate: string;
  assignedEmployeeId: string;
  status: FilingWorkflowStatus;
  acknowledgementNo?: string;
  remarks: string;
}

export interface TDSTransaction extends BaseEntity {
  clientId: string;
  tdsReturnId?: string;
  deducteeName: string;
  deducteePan: string;
  section: string;
  paymentCategory: string;
  paymentDate: string;
  grossAmount: number;
  rate: number;
  deductionAmount: number;
  depositDate?: string;
  challanRef?: string;
  remarks: string;
}

export interface TaxPayment extends BaseEntity {
  clientId: string;
  taxCategory: 'Advance Tax' | 'Self-Assessment Tax' | 'GST' | 'TDS' | 'TCS' | 'ROC Fee';
  financialYear: string;
  assessmentYear?: string;
  instalment: string;
  estimatedLiability: number;
  expectedPayment: number;
  actualPayment: number;
  paymentDate?: string;
  dueDate: string;
  challanRef?: string;
  remarks: string;
}

export interface TaxNotice extends BaseEntity {
  noticeRef: string;
  clientId: string;
  authority: string;
  category: 'GST Notice' | 'Income Tax Notice' | 'TDS Notice' | 'ROC Notice' | 'Other Regulatory Notice';
  section: string;
  description: string;
  receivedDate: string;
  responseDeadline: string;
  hearingDate?: string;
  assignedPartnerId: string;
  assignedEmployeeId: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status:
    | 'Received'
    | 'Under Review'
    | 'Documents Required'
    | 'Response Preparation'
    | 'Pending Approval'
    | 'Response Recorded'
    | 'Hearing Scheduled'
    | 'Resolved'
    | 'Closed';
  responseNotes: string;
}

export interface AuditEngagement extends BaseEntity {
  auditCode: string;
  clientId: string;
  engagementId?: string;
  auditType:
    | 'Tax Audit'
    | 'Statutory Audit'
    | 'Internal Audit'
    | 'GST Assurance'
    | 'Stock Audit'
    | 'Bank Audit'
    | 'Special Audit';
  financialYear: string;
  framework: string;
  scope: string;
  materialityAmount: number;
  riskClassification: 'Low' | 'Medium' | 'High' | 'Critical';
  partnerId: string;
  managerId: string;
  teamIds: string[];
  plannedHours: number;
  actualHours: number;
  professionalFee: number;
  startDate: string;
  targetCompletionDate: string;
  completionPercent: number;
  independenceConfirmed: boolean;
  formType?: '3CA/3CD' | '3CB/3CD' | 'Audit Report';
  status:
    | 'Engagement Created'
    | 'Planning'
    | 'Document Collection'
    | 'Fieldwork'
    | 'Findings Preparation'
    | 'Manager Review'
    | 'Partner Review'
    | 'Corrections Required'
    | 'Final Review'
    | 'Completed';
  notes: string;
}

export interface Workpaper extends BaseEntity {
  workpaperRef: string;
  clientId: string;
  auditEngagementId: string;
  financialYear: string;
  category:
    | 'Permanent File'
    | 'Current Year File'
    | 'Audit Planning'
    | 'Cash and Bank'
    | 'Revenue'
    | 'Purchases'
    | 'Inventory'
    | 'Fixed Assets'
    | 'Receivables'
    | 'Payables'
    | 'Taxation'
    | 'Financial Statements'
    | 'Completion';
  title: string;
  objective: string;
  procedurePerformed: string;
  evidenceRefs: string;
  findings: string;
  conclusion: string;
  preparedById: string;
  reviewedById?: string;
  preparationDate: string;
  reviewDate?: string;
  status: 'Draft' | 'Prepared' | 'Under Review' | 'Corrections Required' | 'Approved Internally';
  versionNumber: number;
  previousVersions?: Array<{ versionNumber: number; updatedAt: string; summary: string }>;
}

export interface AuditFinding extends BaseEntity {
  findingRef: string;
  auditEngagementId: string;
  clientId: string;
  area: string;
  description: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  financialImpact: number;
  recommendation: string;
  managementResponse: string;
  responsibleEmployeeId: string;
  targetResolutionDate: string;
  status: 'Open' | 'In Progress' | 'Management Responded' | 'Resolved' | 'Closed';
}

export interface CompanyDirector extends BaseEntity {
  name: string;
  din: string; // Fictional / masked
  designation: string;
  appointmentDate: string;
  resignationDate?: string;
  mobile: string;
  email: string;
  clientIds: string[];
  status: 'Active' | 'Resigned' | 'Disqualified';
}

export interface ROCCompliance extends BaseEntity {
  referenceNo: string;
  clientId: string;
  cinOrLlpin: string;
  complianceType:
    | 'AOC-4'
    | 'MGT-7'
    | 'MGT-7A'
    | 'ADT-1'
    | 'DIR-3 KYC'
    | 'DPT-3'
    | 'MSME-1'
    | 'LLP Form 8'
    | 'LLP Form 11'
    | 'Board Meeting'
    | 'AGM'
    | 'Event-Based';
  financialYear: string;
  filingPeriod: string;
  dueDate: string;
  assignedEmployeeId: string;
  reviewStatus: 'Pending' | 'Under Review' | 'Approved Internally';
  status: FilingWorkflowStatus;
  acknowledgementNo?: string;
  notes: string;
}

export interface LedgerAccount extends BaseEntity {
  clientId: string;
  code: string;
  name: string;
  group: string;
  accountType: 'Assets' | 'Liabilities' | 'Equity' | 'Income' | 'Expenses';
  openingBalance: number;
  isActive: boolean;
}

export interface JournalLine {
  accountId: string;
  accountName: string;
  debit: number;
  credit: number;
}

export interface JournalEntry extends BaseEntity {
  clientId: string;
  financialYear: string;
  voucherNo: string;
  voucherType: 'Journal' | 'Sales' | 'Purchase' | 'Receipt' | 'Payment' | 'Reversal';
  date: string;
  lines: JournalLine[];
  totalDebit: number;
  totalCredit: number;
  narration: string;
  status: 'Draft' | 'Posted' | 'Reversed';
  reversedEntryId?: string;
}

export interface BankTransaction extends BaseEntity {
  clientId: string;
  date: string;
  description: string;
  reference: string;
  amount: number;
  type: 'Credit' | 'Debit';
  matched: boolean;
  matchedVoucherNo?: string;
}

export interface BookkeepingAssignment extends BaseEntity {
  referenceNo: string;
  clientId: string;
  financialYear: string;
  period: string;
  frequency: 'Monthly' | 'Quarterly';
  assignedEmployeeId: string;
  reviewerId?: string;
  transactionsCount: number;
  bankReconciled: boolean;
  status: 'Not Started' | 'In Progress' | 'Under Review' | 'Completed';
  notes: string;
}

export interface PayrollAssignment extends BaseEntity {
  referenceNo: string;
  clientId: string;
  payrollMonth: string; // e.g., 2026-11
  employeeCount: number;
  grossPayroll: number;
  pfContribution: number;
  esiContribution: number;
  professionalTax: number;
  salaryTds: number;
  netPayroll: number;
  dueDate: string;
  assignedEmployeeId: string;
  reviewStatus: 'Pending' | 'Under Review' | 'Approved Internally';
  status: 'Pending' | 'Prepared' | 'Filed Internally' | 'Completed';
  notes: string;
}

export interface ComplianceTemplate extends BaseEntity {
  code: string;
  name: string;
  category: ComplianceCategory;
  formType: string;
  applicableEntityTypes: EntityType[];
  frequency: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Annual' | 'Event-Based' | 'Custom';
  dueDay: number; // Illustrative day of next month
  effectiveFrom: string;
  effectiveUntil?: string;
  sourceReference: string;
  verificationStatus: 'Demo Schedule' | 'Needs Review' | 'Configured';
  isActive: boolean;
}

export interface ComplianceInstance extends BaseEntity {
  complianceCode: string;
  clientId: string;
  templateId: string;
  templateName: string;
  category: ComplianceCategory;
  formType: string;
  registrationRef?: string;
  financialYear: string;
  filingPeriod: string;
  originalDueDate: string;
  revisedDueDate?: string;
  revisionReason?: string;
  assignedEmployeeId: string;
  reviewerId?: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status:
    | 'Pending'
    | 'In Progress'
    | 'Documents Pending'
    | 'Under Review'
    | 'Approved Internally'
    | 'Filing Recorded'
    | 'Completed'
    | 'Overdue';
  linkedEntityType?: 'gst' | 'itr' | 'tds' | 'roc' | 'audit' | 'payroll';
  linkedEntityId?: string;
  uniqueKey: string; // Prevents duplicates: clientId|reg|templateId|period
  notes: string;
}

export interface TaskChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface Task extends BaseEntity {
  taskCode: string;
  title: string;
  description: string;
  clientId?: string;
  engagementId?: string;
  complianceInstanceId?: string;
  module: string;
  assignedEmployeeId: string;
  reviewerId?: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  startDate: string;
  dueDate: string;
  estimatedHours: number;
  actualHours: number;
  status:
    | 'To Do'
    | 'In Progress'
    | 'Waiting for Client'
    | 'Waiting for Documents'
    | 'Blocked'
    | 'Under Review'
    | 'Corrections Required'
    | 'Approved'
    | 'Completed'
    | 'Cancelled';
  checklist: TaskChecklistItem[];
  comments: TaskComment[];
  isRecurring?: boolean;
  recurrenceRule?: string;
}

export interface DocumentRecord extends BaseEntity {
  documentCode: string;
  name: string;
  title: string;
  description: string;
  clientId: string;
  financialYear: string;
  category: DocumentCategory;
  fileType: string;
  mimeType: string;
  fileSize: number;
  versionNumber: number;
  fileHash?: string;
  uploadedById: string;
  uploadDate: string;
  expiryDate?: string;
  tags: string[];
  linkedEntityType?: string;
  linkedEntityId?: string;
  reviewStatus: 'Pending' | 'Under Review' | 'Accepted Internally' | 'Rejected';
  reviewNotes?: string;
  hasBlob: boolean;
}

export interface DocumentBlob {
  id: string; // matches DocumentRecord.id
  blob: Blob;
  mimeType: string;
  size: number;
  updatedAt: string;
}

export interface DocumentRequestItem {
  id: string;
  name: string;
  required: boolean;
  status: 'Pending' | 'Received' | 'Accepted Internally' | 'Rejected';
  documentId?: string;
  rejectionComment?: string;
}

export interface DocumentRequest extends BaseEntity {
  requestCode: string;
  clientId: string;
  relatedService: string;
  financialYear: string;
  requestDate: string;
  dueDate: string;
  assignedEmployeeId: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  items: DocumentRequestItem[];
  status:
    | 'Draft'
    | 'Requested'
    | 'Partially Received'
    | 'Received'
    | 'Under Review'
    | 'Correction Required'
    | 'Completed'
    | 'Cancelled';
  notes: string;
}

export interface CommunicationRecord extends BaseEntity {
  clientId: string;
  type:
    | 'Phone Call'
    | 'Email Draft'
    | 'WhatsApp Draft'
    | 'Meeting'
    | 'Office Visit'
    | 'Document Request'
    | 'Follow-up'
    | 'Internal Note';
  subject: string;
  message: string;
  date: string;
  employeeId: string;
  relatedEngagementId?: string;
  followUpDate?: string;
  outcome: string;
  status: 'Draft Created' | 'Copied' | 'Manually Recorded' | 'Simulated' | 'Completed';
}

export interface TimesheetEntry extends BaseEntity {
  employeeId: string;
  date: string;
  clientId?: string;
  engagementId?: string;
  taskId?: string;
  description: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  billable: boolean;
  hourlyCost: number;
  hourlyBillingRate: number;
  approvalStatus: 'Draft' | 'Submitted' | 'Approved' | 'Rejected';
}

export interface InvoiceLine {
  id: string;
  serviceId?: string;
  description: string;
  sacCode: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  taxRate: number;
  taxableAmount: number;
  taxAmount: number;
  lineTotal: number;
}

export interface Quotation extends BaseEntity {
  quotationNo: string;
  clientId?: string;
  leadId?: string;
  recipientName: string;
  date: string;
  validUntil: string;
  lines: InvoiceLine[];
  taxableTotal: number;
  taxTotal: number;
  grandTotal: number;
  status: 'Draft' | 'Issued Internally' | 'Accepted' | 'Rejected' | 'Expired' | 'Converted';
  convertedEngagementId?: string;
  convertedInvoiceId?: string;
  terms: string;
  notes: string;
}

export interface Invoice extends BaseEntity {
  invoiceNo: string;
  clientId: string;
  engagementId?: string;
  financialYear: string;
  date: string;
  dueDate: string;
  // Snapshot of billing details so historical invoices remain immutable when client changes
  billingName: string;
  billingAddress: string;
  billingGstin?: string;
  placeOfSupply: string;
  lines: InvoiceLine[];
  taxableTotal: number;
  taxTotal: number;
  invoiceTotal: number;
  amountPaid: number;
  creditAdjusted: number;
  outstandingBalance: number;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled';
  terms: string;
  notes: string;
}

export interface PaymentAllocation {
  invoiceId: string;
  invoiceNo: string;
  allocatedAmount: number;
}

export interface Payment extends BaseEntity {
  receiptNo: string;
  clientId: string;
  date: string;
  amount: number;
  allocatedTotal: number;
  unallocatedAdvance: number;
  method: PaymentMethod;
  reference: string;
  allocations: PaymentAllocation[];
  status: 'Received' | 'Reversed';
  notes: string;
}

export interface CreditNote extends BaseEntity {
  creditNoteNo: string;
  clientId: string;
  invoiceId: string;
  invoiceNo: string;
  date: string;
  reason: string;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
  status: 'Draft' | 'Approved Internally' | 'Issued' | 'Applied';
}

export interface Expense extends BaseEntity {
  expenseRef: string;
  category:
    | 'Office Rent'
    | 'Employee Expenses'
    | 'Travel'
    | 'Printing'
    | 'Internet'
    | 'Software'
    | 'Utilities'
    | 'Professional Expenses'
    | 'Client-Reimbursable Expenses'
    | 'Other';
  date: string;
  amount: number;
  vendor: string;
  clientId?: string;
  engagementId?: string;
  branchId: string;
  paymentMethod: PaymentMethod;
  reimbursable: boolean;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  notes: string;
}

export interface AppNotification {
  id: string;
  eventKey: string; // Deduplication key
  category: 'Compliance' | 'Documents' | 'Tasks' | 'Billing' | 'Audits' | 'Notices' | 'System';
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  actionRoute: string;
  createdAt: string;
  isRead: boolean;
  isDismissed: boolean;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  action: string;
  module: string;
  entityType: string;
  entityId: string;
  summary: string;
}

export interface FirmSettings {
  id: 'default';
  firmName: string;
  registrationRef: string;
  address: string;
  email: string;
  mobile: string;
  website: string;
  gstin: string;
  pan: string;
  bankDetails: string;
  authorizedSignatory: string;
  invoiceFooter: string;
  defaultFinancialYear: string;
  defaultGstRate: number;
  currency: 'INR';
  prefixes: {
    client: string;
    engagement: string;
    invoice: string;
    receipt: string;
    task: string;
    audit: string;
    quotation: string;
    creditNote: string;
  };
  reminders: {
    complianceDaysBefore: number;
    invoiceOverdueAlerts: boolean;
    documentPendingAlerts: boolean;
    taskDueAlerts: boolean;
  };
  documentMaxSizeMb: number;
  dateFormat: string;
  tableDensity: 'compact' | 'comfortable';
  updatedAt: string;
}
