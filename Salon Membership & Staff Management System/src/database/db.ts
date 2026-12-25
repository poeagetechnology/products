import Dexie, { type EntityTable } from 'dexie';
import type {
  ActivityLog,
  Appointment,
  AttendanceRecord,
  Branch,
  CashClosing,
  CommissionPlan,
  CommissionRecord,
  CreditTransaction,
  Customer,
  CustomerFeedback,
  CustomerFollowUp,
  CustomerPackage,
  CustomerPayment,
  DocumentRecord,
  Employee,
  EmployeeShift,
  EmployeeSkill,
  Equipment,
  Expense,
  GiftVoucher,
  GoodsReceipt,
  Invoice,
  LeaveRequest,
  LoyaltyTransaction,
  MaintenanceTask,
  MemberCheckIn,
  Membership,
  MembershipBeneficiary,
  MembershipChange,
  MembershipFreeze,
  MembershipPlan,
  MembershipRenewal,
  NotificationItem,
  Offer,
  PlanBenefit,
  Product,
  ProductBatch,
  ProductConsumption,
  PurchaseOrder,
  RefundRecord,
  SalonService,
  SequenceCounter,
  ServicePackage,
  SettingItem,
  ShiftSwap,
  StaffPayment,
  StaffTarget,
  Station,
  StockMovement,
  StockTransfer,
  Supplier,
  SupplierBill,
  SupplierPayment,
  TrainingProgram,
  WalkInItem,
} from '@/types/models';

export class PoeageSalonDatabase extends Dexie {
  branches!: EntityTable<Branch, 'id'>;
  membershipPlans!: EntityTable<MembershipPlan, 'id'>;
  planBenefits!: EntityTable<PlanBenefit, 'id'>;
  memberships!: EntityTable<Membership, 'id'>;
  membershipRenewals!: EntityTable<MembershipRenewal, 'id'>;
  membershipChanges!: EntityTable<MembershipChange, 'id'>;
  membershipFreezes!: EntityTable<MembershipFreeze, 'id'>;
  membershipBeneficiaries!: EntityTable<MembershipBeneficiary, 'id'>;
  creditTransactions!: EntityTable<CreditTransaction, 'id'>;
  memberCheckIns!: EntityTable<MemberCheckIn, 'id'>;
  customers!: EntityTable<Customer, 'id'>;
  customerFollowUps!: EntityTable<CustomerFollowUp, 'id'>;
  customerFeedback!: EntityTable<CustomerFeedback, 'id'>;
  services!: EntityTable<SalonService, 'id'>;
  servicePackages!: EntityTable<ServicePackage, 'id'>;
  customerPackages!: EntityTable<CustomerPackage, 'id'>;
  appointments!: EntityTable<Appointment, 'id'>;
  walkInQueue!: EntityTable<WalkInItem, 'id'>;
  employees!: EntityTable<Employee, 'id'>;
  employeeSkills!: EntityTable<EmployeeSkill, 'id'>;
  employeeShifts!: EntityTable<EmployeeShift, 'id'>;
  attendance!: EntityTable<AttendanceRecord, 'id'>;
  leaveRequests!: EntityTable<LeaveRequest, 'id'>;
  shiftSwaps!: EntityTable<ShiftSwap, 'id'>;
  staffTargets!: EntityTable<StaffTarget, 'id'>;
  trainingPrograms!: EntityTable<TrainingProgram, 'id'>;
  commissionPlans!: EntityTable<CommissionPlan, 'id'>;
  commissionRecords!: EntityTable<CommissionRecord, 'id'>;
  staffPayments!: EntityTable<StaffPayment, 'id'>;
  invoices!: EntityTable<Invoice, 'id'>;
  customerPayments!: EntityTable<CustomerPayment, 'id'>;
  refunds!: EntityTable<RefundRecord, 'id'>;
  giftVouchers!: EntityTable<GiftVoucher, 'id'>;
  offers!: EntityTable<Offer, 'id'>;
  loyaltyTransactions!: EntityTable<LoyaltyTransaction, 'id'>;
  cashClosings!: EntityTable<CashClosing, 'id'>;
  products!: EntityTable<Product, 'id'>;
  productBatches!: EntityTable<ProductBatch, 'id'>;
  stockMovements!: EntityTable<StockMovement, 'id'>;
  stockTransfers!: EntityTable<StockTransfer, 'id'>;
  productConsumption!: EntityTable<ProductConsumption, 'id'>;
  suppliers!: EntityTable<Supplier, 'id'>;
  purchaseOrders!: EntityTable<PurchaseOrder, 'id'>;
  goodsReceipts!: EntityTable<GoodsReceipt, 'id'>;
  stations!: EntityTable<Station, 'id'>;
  equipment!: EntityTable<Equipment, 'id'>;
  maintenanceTasks!: EntityTable<MaintenanceTask, 'id'>;
  expenses!: EntityTable<Expense, 'id'>;
  supplierBills!: EntityTable<SupplierBill, 'id'>;
  supplierPayments!: EntityTable<SupplierPayment, 'id'>;
  documents!: EntityTable<DocumentRecord, 'id'>;
  notifications!: EntityTable<NotificationItem, 'id'>;
  activityLogs!: EntityTable<ActivityLog, 'id'>;
  settings!: EntityTable<SettingItem, 'key'>;
  sequenceCounters!: EntityTable<SequenceCounter, 'prefix'>;

  constructor() {
    super('poeage-salon-performance-club-db');
    this.version(1).stores({
      branches: 'id, refNumber, city, status',
      membershipPlans: 'id, refNumber, code, category, status',
      planBenefits: 'id, refNumber, planId, benefitType, status',
      memberships: 'id, refNumber, customerId, planId, branchId, status, expiryDate, renewalStatus, paymentStatus',
      membershipRenewals: 'id, refNumber, membershipId, customerId, branchId, status, expiryDate',
      membershipChanges: 'id, refNumber, membershipId, customerId, branchId, status',
      membershipFreezes: 'id, refNumber, membershipId, customerId, branchId, status, startDate, endDate',
      membershipBeneficiaries: 'id, refNumber, membershipId, status',
      creditTransactions: 'id, refNumber, membershipId, customerId, branchId, txType, cycleKey, appointmentId',
      memberCheckIns: 'id, refNumber, membershipId, customerId, branchId, checkInTime, status',
      customers: 'id, refNumber, branchId, segment, name, status',
      customerFollowUps: 'id, refNumber, customerId, membershipId, branchId, assignedEmployeeId, scheduledDate, status',
      customerFeedback: 'id, refNumber, customerId, branchId, employeeId, overallRating, status',
      services: 'id, refNumber, category, status',
      servicePackages: 'id, refNumber, status',
      customerPackages: 'id, refNumber, customerId, packageId, branchId, status, expiryDate',
      appointments: 'id, refNumber, customerId, membershipId, branchId, employeeId, stationId, date, status',
      walkInQueue: 'id, refNumber, customerId, branchId, status, queueNumber',
      employees: 'id, refNumber, branchId, department, designation, dutyStatus, status',
      employeeSkills: 'id, refNumber, employeeId, skillCategory, level, status',
      employeeShifts: 'id, refNumber, employeeId, branchId, date, status',
      attendance: 'id, refNumber, employeeId, branchId, date, status',
      leaveRequests: 'id, refNumber, employeeId, branchId, startDate, endDate, status',
      shiftSwaps: 'id, refNumber, originalEmployeeId, replacementEmployeeId, branchId, status',
      staffTargets: 'id, refNumber, employeeId, branchId, category, status',
      trainingPrograms: 'id, refNumber, branchId, status, scheduledDate',
      commissionPlans: 'id, refNumber, status',
      commissionRecords: 'id, refNumber, employeeId, branchId, sourceRef, status, period',
      staffPayments: 'id, refNumber, employeeId, branchId, period, status',
      invoices: 'id, refNumber, customerId, membershipId, branchId, invoiceType, invoiceDate, status',
      customerPayments: 'id, refNumber, customerId, invoiceId, membershipId, branchId, paymentDate, status',
      refunds: 'id, refNumber, customerId, membershipId, branchId, status',
      giftVouchers: 'id, refNumber, code, purchaserCustomerId, branchId, status',
      offers: 'id, refNumber, couponCode, status',
      loyaltyTransactions: 'id, refNumber, customerId, invoiceId, txType',
      cashClosings: 'id, refNumber, branchId, businessDate, status',
      products: 'id, refNumber, sku, category, usageType, branchId, status',
      productBatches: 'id, refNumber, productId, branchId, expiryDate, status',
      stockMovements: 'id, refNumber, productId, batchId, branchId, movementType, date',
      stockTransfers: 'id, refNumber, fromBranchId, toBranchId, productId, status',
      productConsumption: 'id, refNumber, productId, serviceId, employeeId, branchId, date',
      suppliers: 'id, refNumber, city, status',
      purchaseOrders: 'id, refNumber, supplierId, branchId, orderDate, status',
      goodsReceipts: 'id, refNumber, purchaseOrderId, supplierId, productId, branchId, status',
      stations: 'id, refNumber, branchId, category, status',
      equipment: 'id, refNumber, branchId, status',
      maintenanceTasks: 'id, refNumber, branchId, priority, dueDate, status',
      expenses: 'id, refNumber, branchId, category, date, status',
      supplierBills: 'id, refNumber, supplierId, branchId, dueDate, status',
      supplierPayments: 'id, refNumber, supplierId, supplierBillId, branchId, paymentDate',
      documents: 'id, refNumber, category, branchId, status',
      notifications: 'id, refNumber, branchId, category, priority, read, dedupeKey',
      activityLogs: 'id, refNumber, branchId, module, actionType, targetRef, createdAt',
      settings: 'key',
      sequenceCounters: 'prefix',
    });
  }
}

export const db = new PoeageSalonDatabase();

export async function nextRef(prefix: string, pad = 4): Promise<string> {
  return db.transaction('rw', db.sequenceCounters, async () => {
    const existing = await db.sequenceCounters.get(prefix);
    const nextVal = existing ? existing.nextValue : 1;
    await db.sequenceCounters.put({ prefix, nextValue: nextVal + 1 });
    return `${prefix}-${String(nextVal).padStart(pad, '0')}`;
  });
}

export async function logActivity(params: {
  branchId: string;
  demoUser: string;
  module: string;
  actionType: string;
  targetRef: string;
  summary: string;
  reason?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `act-${Date.now()}-${Math.random()}`;
  const refNumber = await nextRef('ACT-2026');
  await db.activityLogs.add({
    id,
    refNumber,
    branchId: params.branchId || 'all',
    status: 'Logged',
    createdAt: now,
    updatedAt: now,
    createdBy: params.demoUser,
    updatedBy: params.demoUser,
    demoUser: params.demoUser,
    module: params.module,
    actionType: params.actionType,
    targetRef: params.targetRef,
    summary: params.summary,
    reason: params.reason,
  });
}
