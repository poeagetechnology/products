import Dexie, { type Table } from 'dexie'
import type {
  Branch,
  Studio,
  DemoUser,
  Enquiry,
  TrialRegistration,
  Student,
  StudentGroup,
  StudentFollowUp,
  Referral,
  SubscriptionPlan,
  Subscription,
  SubscriptionRenewal,
  SubscriptionFreeze,
  SubscriptionChange,
  ClassCreditTransaction,
  YogaClass,
  Batch,
  ClassOccurrence,
  ClassReservation,
  WaitingListEntry,
  ClassAttendance,
  MakeupEntitlement,
  PrivateSessionPackage,
  PrivateSession,
  CorporateClient,
  CorporateProgram,
  Workshop,
  WorkshopRegistration,
  RetreatProgram,
  Instructor,
  InstructorSubstitution,
  StaffMember,
  StaffAttendance,
  LeaveRequest,
  InstructorCompensation,
  StaffPayment,
  Equipment,
  ResourceAllocation,
  CleaningTask,
  MaintenanceRecord,
  Invoice,
  StudentPayment,
  RefundRecord,
  Offer,
  CashClosing,
  Expense,
  Product,
  Supplier,
  PurchaseOrder,
  GoodsReceipt,
  StockTransfer,
  SupplierBill,
  SupplierPayment,
  AppNotification,
  StudioDocument,
  ActivityLog,
  AppSettings,
  SequenceCounter,
} from '@/types/models'

export class PoeageYogaDB extends Dexie {
  branches!: Table<Branch, string>
  studios!: Table<Studio, string>
  demoUsers!: Table<DemoUser, string>
  enquiries!: Table<Enquiry, string>
  trialRegistrations!: Table<TrialRegistration, string>
  students!: Table<Student, string>
  studentGroups!: Table<StudentGroup, string>
  studentFollowUps!: Table<StudentFollowUp, string>
  referrals!: Table<Referral, string>
  subscriptionPlans!: Table<SubscriptionPlan, string>
  subscriptions!: Table<Subscription, string>
  subscriptionRenewals!: Table<SubscriptionRenewal, string>
  subscriptionFreezes!: Table<SubscriptionFreeze, string>
  subscriptionChanges!: Table<SubscriptionChange, string>
  classCreditTransactions!: Table<ClassCreditTransaction, string>
  yogaClasses!: Table<YogaClass, string>
  batches!: Table<Batch, string>
  classOccurrences!: Table<ClassOccurrence, string>
  classReservations!: Table<ClassReservation, string>
  classWaitingList!: Table<WaitingListEntry, string>
  classAttendance!: Table<ClassAttendance, string>
  makeupEntitlements!: Table<MakeupEntitlement, string>
  privateSessionPackages!: Table<PrivateSessionPackage, string>
  privateSessions!: Table<PrivateSession, string>
  corporateClients!: Table<CorporateClient, string>
  corporatePrograms!: Table<CorporateProgram, string>
  workshops!: Table<Workshop, string>
  workshopRegistrations!: Table<WorkshopRegistration, string>
  retreatPrograms!: Table<RetreatProgram, string>
  instructors!: Table<Instructor, string>
  instructorSubstitutions!: Table<InstructorSubstitution, string>
  staffMembers!: Table<StaffMember, string>
  staffAttendance!: Table<StaffAttendance, string>
  leaveRequests!: Table<LeaveRequest, string>
  instructorCompensation!: Table<InstructorCompensation, string>
  staffPayments!: Table<StaffPayment, string>
  equipment!: Table<Equipment, string>
  resourceAllocations!: Table<ResourceAllocation, string>
  cleaningTasks!: Table<CleaningTask, string>
  maintenanceRecords!: Table<MaintenanceRecord, string>
  invoices!: Table<Invoice, string>
  studentPayments!: Table<StudentPayment, string>
  refunds!: Table<RefundRecord, string>
  offers!: Table<Offer, string>
  cashClosings!: Table<CashClosing, string>
  expenses!: Table<Expense, string>
  products!: Table<Product, string>
  suppliers!: Table<Supplier, string>
  purchaseOrders!: Table<PurchaseOrder, string>
  goodsReceipts!: Table<GoodsReceipt, string>
  stockTransfers!: Table<StockTransfer, string>
  supplierBills!: Table<SupplierBill, string>
  supplierPayments!: Table<SupplierPayment, string>
  notifications!: Table<AppNotification, string>
  documents!: Table<StudioDocument, string>
  activityLogs!: Table<ActivityLog, string>
  settings!: Table<AppSettings, string>
  sequenceCounters!: Table<SequenceCounter, string>

  constructor() {
    super('PoeageYogaManagerDB')
    this.version(1).stores({
      branches: 'id, ref, city, status',
      studios: 'id, ref, branchId, type, status',
      demoUsers: 'id, roleKey, branchId',
      enquiries: 'id, ref, branchId, status, nextFollowUp, source',
      trialRegistrations: 'id, ref, branchId, classOccurrenceId, scheduledDate, status',
      students: 'id, ref, branchId, status, category, preferredBatchId',
      studentGroups: 'id, ref, branchId, groupType, status',
      studentFollowUps: 'id, ref, branchId, studentId, status, scheduledDate, category',
      referrals: 'id, ref, branchId, referringStudentId, status',
      subscriptionPlans: 'id, ref, code, model, status',
      subscriptions: 'id, ref, branchId, studentId, planId, batchId, status, activationDate, expiryDate',
      subscriptionRenewals: 'id, ref, branchId, subscriptionId, studentId, status, expiryDate',
      subscriptionFreezes: 'id, ref, branchId, subscriptionId, studentId, status, startDate, endDate',
      subscriptionChanges: 'id, ref, branchId, subscriptionId, studentId, changeType, status',
      classCreditTransactions: 'id, ref, branchId, studentId, subscriptionId, type, issueDate',
      yogaClasses: 'id, ref, category, status',
      batches: 'id, ref, branchId, yogaClassId, instructorId, studioId, status',
      classOccurrences: 'id, ref, branchId, batchId, yogaClassId, date, instructorId, studioId, status',
      classReservations: 'id, ref, branchId, classOccurrenceId, studentId, subscriptionId, status',
      classWaitingList: 'id, ref, branchId, classOccurrenceId, studentId, status, queuePosition',
      classAttendance: 'id, ref, branchId, classOccurrenceId, studentId, date, attendanceStatus',
      makeupEntitlements: 'id, ref, branchId, studentId, originalClassOccurrenceId, status, expiryDate',
      privateSessionPackages: 'id, ref, status',
      privateSessions: 'id, ref, branchId, studentId, instructorId, studioId, date, status',
      corporateClients: 'id, ref, branchId, status',
      corporatePrograms: 'id, ref, branchId, clientId, instructorId, status',
      workshops: 'id, ref, branchId, date, instructorId, status',
      workshopRegistrations: 'id, ref, branchId, workshopId, studentId, status',
      retreatPrograms: 'id, ref, branchId, startDate, status',
      instructors: 'id, ref, branchId, category, status',
      instructorSubstitutions: 'id, ref, branchId, classOccurrenceId, originalInstructorId, substituteInstructorId, status',
      staffMembers: 'id, ref, branchId, department, status',
      staffAttendance: 'id, ref, branchId, staffId, date, attendanceStatus',
      leaveRequests: 'id, ref, branchId, staffId, status, startDate',
      instructorCompensation: 'id, ref, branchId, instructorId, date, status, approvalStatus',
      staffPayments: 'id, ref, branchId, payeeId, period, status',
      equipment: 'id, ref, branchId, category, status',
      resourceAllocations: 'id, ref, branchId, classOccurrenceId, equipmentId, date, status',
      cleaningTasks: 'id, ref, branchId, studioId, scheduledDate, status',
      maintenanceRecords: 'id, ref, branchId, studioId, priority, status',
      invoices: 'id, ref, branchId, studentId, corporateClientId, invoiceType, issueDate, status',
      studentPayments: 'id, ref, branchId, studentId, invoiceId, paymentDate, method, status',
      refunds: 'id, ref, branchId, studentId, invoiceId, status',
      offers: 'id, ref, couponCode, offerType, status',
      cashClosings: 'id, ref, branchId, closingDate, status',
      expenses: 'id, ref, branchId, date, category, status',
      products: 'id, ref, branchId, sku, category, isConsumable, status',
      suppliers: 'id, ref, branchId, status',
      purchaseOrders: 'id, ref, branchId, supplierId, orderDate, status',
      goodsReceipts: 'id, ref, branchId, purchaseOrderId, receiptDate',
      stockTransfers: 'id, ref, productId, sourceBranchId, destinationBranchId, status',
      supplierBills: 'id, ref, branchId, supplierId, dueDate, status',
      supplierPayments: 'id, ref, branchId, supplierId, billId, paymentDate',
      notifications: 'id, ref, branchId, category, priority, isRead, createdAt',
      documents: 'id, ref, branchId, category, status',
      activityLogs: 'id, timestamp, module, recordRef, branchId',
      settings: 'id',
      sequenceCounters: 'key',
    })
  }
}

export const db = new PoeageYogaDB()

export async function nextRef(key: string, prefix: string): Promise<string> {
  return db.transaction('rw', db.sequenceCounters, async () => {
    const existing = await db.sequenceCounters.get(key)
    const nextVal = existing ? existing.value + 1 : 1
    await db.sequenceCounters.put({ key, prefix, value: nextVal })
    const year = new Date().getFullYear()
    const padded = String(nextVal).padStart(4, '0')
    if (['STU', 'PLN', 'BAT', 'INS', 'EMP', 'EQP', 'PRD', 'SUP', 'BRN', 'STD'].includes(prefix)) {
      return `${prefix}-${padded}`
    }
    return `${prefix}-${year}-${padded}`
  })
}

export async function logActivity(entry: {
  userName: string
  module: string
  recordRef: string
  action: string
  summary: string
  branchId: string
}) {
  await db.activityLogs.put({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    ...entry,
  })
}
