import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  AppNotification,
  AuditEngagement,
  AuditFinding,
  BankTransaction,
  BookkeepingAssignment,
  Branch,
  Client,
  ClientGroup,
  CommunicationRecord,
  CompanyDirector,
  ComplianceInstance,
  ComplianceTemplate,
  CreditNote,
  DocumentBlob,
  DocumentRecord,
  DocumentRequest,
  Employee,
  Engagement,
  Expense,
  FirmSettings,
  GSTReconciliationRecord,
  GSTRegistration,
  GSTReturn,
  IncomeTaxReturn,
  Invoice,
  JournalEntry,
  KYCRecord,
  Lead,
  LedgerAccount,
  OnboardingChecklist,
  Payment,
  PayrollAssignment,
  Quotation,
  ROCCompliance,
  ServiceItem,
  Task,
  TaxNotice,
  TaxPayment,
  TaxRuleSet,
  TDSReturn,
  TDSTransaction,
  TimesheetEntry,
  Workpaper,
} from '@/types/models';

export const DB_NAME = 'PoeageCAPracticeManagerDB';
export const DB_SCHEMA_VERSION = 1;

export class PoeageCADatabase extends Dexie {
  branches!: Table<Branch, string>;
  employees!: Table<Employee, string>;
  clientGroups!: Table<ClientGroup, string>;
  clients!: Table<Client, string>;
  leads!: Table<Lead, string>;
  onboardingChecklists!: Table<OnboardingChecklist, string>;
  kycRecords!: Table<KYCRecord, string>;
  services!: Table<ServiceItem, string>;
  engagements!: Table<Engagement, string>;
  gstRegistrations!: Table<GSTRegistration, string>;
  gstReturns!: Table<GSTReturn, string>;
  gstReconciliations!: Table<GSTReconciliationRecord, string>;
  incomeTaxReturns!: Table<IncomeTaxReturn, string>;
  taxRuleSets!: Table<TaxRuleSet, string>;
  tdsReturns!: Table<TDSReturn, string>;
  tdsTransactions!: Table<TDSTransaction, string>;
  taxPayments!: Table<TaxPayment, string>;
  taxNotices!: Table<TaxNotice, string>;
  auditEngagements!: Table<AuditEngagement, string>;
  workpapers!: Table<Workpaper, string>;
  auditFindings!: Table<AuditFinding, string>;
  directors!: Table<CompanyDirector, string>;
  rocCompliances!: Table<ROCCompliance, string>;
  ledgerAccounts!: Table<LedgerAccount, string>;
  journalEntries!: Table<JournalEntry, string>;
  bankTransactions!: Table<BankTransaction, string>;
  bookkeepingAssignments!: Table<BookkeepingAssignment, string>;
  payrollAssignments!: Table<PayrollAssignment, string>;
  complianceTemplates!: Table<ComplianceTemplate, string>;
  complianceInstances!: Table<ComplianceInstance, string>;
  tasks!: Table<Task, string>;
  documents!: Table<DocumentRecord, string>;
  documentBlobs!: Table<DocumentBlob, string>;
  documentRequests!: Table<DocumentRequest, string>;
  communications!: Table<CommunicationRecord, string>;
  timesheets!: Table<TimesheetEntry, string>;
  quotations!: Table<Quotation, string>;
  invoices!: Table<Invoice, string>;
  payments!: Table<Payment, string>;
  creditNotes!: Table<CreditNote, string>;
  expenses!: Table<Expense, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;
  settings!: Table<FirmSettings, string>;

  constructor() {
    super(DB_NAME);
    this.version(DB_SCHEMA_VERSION).stores({
      branches: 'id, code, city, isActive, isArchived',
      employees: 'id, employeeCode, department, branchId, roleId, isActive, isArchived',
      clientGroups: 'id, code, branchId, partnerId, isArchived',
      clients: 'id, clientCode, entityType, pan, gstin, branchId, assignedPartnerId, status, isArchived',
      leads: 'id, leadCode, stage, assignedEmployeeId, isArchived',
      onboardingChecklists: 'id, clientId, status, isArchived',
      kycRecords: 'id, clientId, status, documentType, isArchived',
      services: 'id, code, category, isActive, isArchived',
      engagements: 'id, engagementCode, clientId, serviceId, financialYear, status, isArchived',
      gstRegistrations: 'id, clientId, gstin, status, isArchived',
      gstReturns: 'id, referenceNo, clientId, gstin, returnType, financialYear, taxPeriod, dueDate, status, isArchived',
      gstReconciliations: 'id, clientId, period, matchStatus, isArchived',
      incomeTaxReturns: 'id, referenceNo, clientId, financialYear, assessmentYear, returnCategory, dueDate, status, isArchived',
      taxRuleSets: 'id, assessmentYear, regime, isArchived',
      tdsReturns: 'id, referenceNo, clientId, returnCategory, financialYear, quarter, dueDate, status, isArchived',
      tdsTransactions: 'id, clientId, tdsReturnId, section, paymentDate, isArchived',
      taxPayments: 'id, clientId, taxCategory, financialYear, dueDate, isArchived',
      taxNotices: 'id, noticeRef, clientId, category, priority, responseDeadline, status, isArchived',
      auditEngagements: 'id, auditCode, clientId, auditType, financialYear, status, isArchived',
      workpapers: 'id, workpaperRef, clientId, auditEngagementId, category, status, isArchived',
      auditFindings: 'id, findingRef, auditEngagementId, clientId, severity, status, isArchived',
      directors: 'id, din, status, isArchived',
      rocCompliances: 'id, referenceNo, clientId, complianceType, financialYear, dueDate, status, isArchived',
      ledgerAccounts: 'id, clientId, code, accountType, isActive, isArchived',
      journalEntries: 'id, clientId, financialYear, voucherNo, date, status, isArchived',
      bankTransactions: 'id, clientId, date, matched, isArchived',
      bookkeepingAssignments: 'id, referenceNo, clientId, financialYear, status, isArchived',
      payrollAssignments: 'id, referenceNo, clientId, payrollMonth, status, isArchived',
      complianceTemplates: 'id, code, category, frequency, isActive, isArchived',
      complianceInstances: 'id, complianceCode, clientId, templateId, category, financialYear, originalDueDate, status, &uniqueKey, isArchived',
      tasks: 'id, taskCode, clientId, engagementId, assignedEmployeeId, priority, dueDate, status, isArchived',
      documents: 'id, documentCode, clientId, financialYear, category, reviewStatus, fileHash, isArchived',
      documentBlobs: 'id',
      documentRequests: 'id, requestCode, clientId, financialYear, dueDate, status, isArchived',
      communications: 'id, clientId, type, date, employeeId, isArchived',
      timesheets: 'id, employeeId, date, clientId, engagementId, approvalStatus, isArchived',
      quotations: 'id, quotationNo, clientId, leadId, status, isArchived',
      invoices: 'id, invoiceNo, clientId, engagementId, financialYear, date, dueDate, status, isArchived',
      payments: 'id, receiptNo, clientId, date, status, isArchived',
      creditNotes: 'id, creditNoteNo, clientId, invoiceId, status, isArchived',
      expenses: 'id, expenseRef, category, date, clientId, branchId, approvalStatus, isArchived',
      notifications: 'id, &eventKey, category, isRead, isDismissed, createdAt',
      activityLogs: 'id, timestamp, module, entityType, entityId',
      settings: 'id',
    });
  }
}

export const db = new PoeageCADatabase();

export async function logActivity(entry: Omit<ActivityLog, 'id' | 'timestamp'>): Promise<void> {
  try {
    await db.activityLogs.add({
      ...entry,
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      timestamp: new Date().toISOString(),
    });
  } catch {
    // Non-blocking audit log write
  }
}

export async function getStorageEstimate(): Promise<{ usage: number; quota: number }> {
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      return { usage: est.usage ?? 0, quota: est.quota ?? 0 };
    } catch {
      return { usage: 0, quota: 0 };
    }
  }
  return { usage: 0, quota: 0 };
}
