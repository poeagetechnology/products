import Dexie, { type Table } from 'dexie';
import type {
  Branch,
  DemoUser,
  Customer,
  CustomerPreference,
  CustomerConsultation,
  CustomerEnquiry,
  CustomerFollowUp,
  CustomerFeedback,
  ServiceCategory,
  ServiceItem,
  ServicePriceRule,
  ConsumptionRecipe,
  Appointment,
  AppointmentServiceLine,
  WalkInQueueEntry,
  BridalBooking,
  BridalFunction,
  BridalQuotation,
  BridalTrial,
  ServicePackage,
  CustomerPackage,
  PackageRedemption,
  MembershipPlan,
  CustomerMembership,
  Employee,
  EmployeeSkill,
  StaffShift,
  ServiceStation,
  AttendanceRecord,
  CommissionEntry,
  StaffTip,
  StaffPayment,
  ProductCategory,
  Product,
  ProductBatch,
  StockMovement,
  StockConsumptionRecord,
  StockTransfer,
  StockAdjustment,
  Supplier,
  PurchaseOrder,
  GoodsReceipt,
  SupplierBill,
  SupplierPayment,
  Invoice,
  CustomerPayment,
  GiftVoucher,
  Promotion,
  LoyaltyLedgerEntry,
  RefundRecord,
  Expense,
  CashClosingRecord,
  AppDocument,
  AppNotification,
  ActivityLog,
  SequenceCounter,
  AppSettings,
} from '@/types/models';

export class PoeageBeautyDatabase extends Dexie {
  branches!: Table<Branch, string>;
  demoUsers!: Table<DemoUser, string>;
  customers!: Table<Customer, string>;
  customerPreferences!: Table<CustomerPreference, string>;
  customerConsultations!: Table<CustomerConsultation, string>;
  customerEnquiries!: Table<CustomerEnquiry, string>;
  customerFollowUps!: Table<CustomerFollowUp, string>;
  customerFeedback!: Table<CustomerFeedback, string>;
  serviceCategories!: Table<ServiceCategory, string>;
  services!: Table<ServiceItem, string>;
  servicePriceRules!: Table<ServicePriceRule, string>;
  serviceConsumptionRecipes!: Table<ConsumptionRecipe, string>;
  appointments!: Table<Appointment, string>;
  appointmentServiceLines!: Table<AppointmentServiceLine, string>;
  walkInQueue!: Table<WalkInQueueEntry, string>;
  bridalBookings!: Table<BridalBooking, string>;
  bridalFunctions!: Table<BridalFunction, string>;
  bridalQuotations!: Table<BridalQuotation, string>;
  bridalTrials!: Table<BridalTrial, string>;
  servicePackages!: Table<ServicePackage, string>;
  customerPackages!: Table<CustomerPackage, string>;
  packageRedemptions!: Table<PackageRedemption, string>;
  membershipPlans!: Table<MembershipPlan, string>;
  customerMemberships!: Table<CustomerMembership, string>;
  employees!: Table<Employee, string>;
  employeeSkills!: Table<EmployeeSkill, string>;
  staffShifts!: Table<StaffShift, string>;
  serviceStations!: Table<ServiceStation, string>;
  attendance!: Table<AttendanceRecord, string>;
  commissionEntries!: Table<CommissionEntry, string>;
  staffTips!: Table<StaffTip, string>;
  staffPayments!: Table<StaffPayment, string>;
  productCategories!: Table<ProductCategory, string>;
  products!: Table<Product, string>;
  productBatches!: Table<ProductBatch, string>;
  stockMovements!: Table<StockMovement, string>;
  stockConsumption!: Table<StockConsumptionRecord, string>;
  stockTransfers!: Table<StockTransfer, string>;
  stockAdjustments!: Table<StockAdjustment, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  goodsReceipts!: Table<GoodsReceipt, string>;
  supplierBills!: Table<SupplierBill, string>;
  supplierPayments!: Table<SupplierPayment, string>;
  invoices!: Table<Invoice, string>;
  customerPayments!: Table<CustomerPayment, string>;
  giftVouchers!: Table<GiftVoucher, string>;
  promotions!: Table<Promotion, string>;
  loyaltyLedger!: Table<LoyaltyLedgerEntry, string>;
  refunds!: Table<RefundRecord, string>;
  expenses!: Table<Expense, string>;
  cashClosingRecords!: Table<CashClosingRecord, string>;
  documents!: Table<AppDocument, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;
  sequenceCounters!: Table<SequenceCounter, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('PoeageBeautyManagerDB');
    this.version(1).stores({
      branches: 'id, code, city, status',
      demoUsers: 'id, roleId, branchId, status',
      customers: 'id, ref, name, phone, branchId, preferredBeauticianId, status',
      customerPreferences: 'id, customerId',
      customerConsultations: 'id, customerId, appointmentId, beauticianId, branchId',
      customerEnquiries: 'id, ref, branchId, category, status, nextFollowUpDate',
      customerFollowUps: 'id, customerId, enquiryId, assignedToId, followUpDate, status',
      customerFeedback: 'id, customerId, appointmentId, serviceId, employeeId, branchId, status',
      serviceCategories: 'id, code, sortOrder, status',
      services: 'id, ref, categoryId, branchId, status',
      servicePriceRules: 'id, serviceId, branchId, status',
      serviceConsumptionRecipes: 'id, serviceId, productId',
      appointments: 'id, ref, customerId, branchId, date, primaryBeauticianId, primaryStationId, status, paymentStatus',
      appointmentServiceLines: 'id, appointmentId, serviceId, employeeId, stationId, status',
      walkInQueue: 'id, ref, branchId, customerId, status, arrivalTime',
      bridalBookings: 'id, ref, customerId, branchId, weddingDate, leadArtistId, status',
      bridalFunctions: 'id, bridalBookingId, date, artistId, status',
      bridalQuotations: 'id, ref, customerId, bridalBookingId, branchId, status',
      bridalTrials: 'id, bridalBookingId, customerId, date, artistId, status',
      servicePackages: 'id, ref, branchId, status',
      customerPackages: 'id, customerId, packageId, branchId, expiryDate, status',
      packageRedemptions: 'id, customerPackageId, customerId, serviceId, appointmentId, status',
      membershipPlans: 'id, code, status',
      customerMemberships: 'id, ref, customerId, planId, branchId, expiryDate, status',
      employees: 'id, ref, branchId, category, status',
      employeeSkills: 'id, employeeId, skillName, status',
      staffShifts: 'id, employeeId, branchId, date, status',
      serviceStations: 'id, ref, branchId, category, status',
      attendance: 'id, employeeId, branchId, date, status',
      commissionEntries: 'id, employeeId, branchId, invoiceId, appointmentId, date, status',
      staffTips: 'id, employeeId, branchId, invoiceId, date, status',
      staffPayments: 'id, ref, employeeId, branchId, date, status',
      productCategories: 'id, name, status',
      products: 'id, ref, sku, categoryId, productType, branchId, status',
      productBatches: 'id, ref, productId, branchId, expiryDate, status',
      stockMovements: 'id, productId, batchId, branchId, movementType, date',
      stockConsumption: 'id, appointmentId, serviceId, employeeId, productId, branchId, date',
      stockTransfers: 'id, ref, sourceBranchId, destinationBranchId, status',
      stockAdjustments: 'id, ref, productId, branchId, date, status',
      suppliers: 'id, ref, category, city, status',
      purchaseOrders: 'id, ref, supplierId, branchId, orderDate, status',
      goodsReceipts: 'id, ref, purchaseOrderId, supplierId, branchId, receiptDate, status',
      supplierBills: 'id, ref, supplierId, branchId, dueDate, status',
      supplierPayments: 'id, ref, supplierId, branchId, date, status',
      invoices: 'id, ref, customerId, appointmentId, bridalBookingId, branchId, invoiceDate, status',
      customerPayments: 'id, ref, customerId, invoiceId, appointmentId, bridalBookingId, branchId, date, method, status',
      giftVouchers: 'id, ref, code, branchId, expiryDate, status',
      promotions: 'id, couponCode, branchId, status, startDate, endDate',
      loyaltyLedger: 'id, customerId, transactionType, date',
      refunds: 'id, ref, customerId, invoiceId, branchId, date, status',
      expenses: 'id, ref, branchId, category, date, approvalStatus, paymentStatus',
      cashClosingRecords: 'id, branchId, date, status',
      documents: 'id, ref, branchId, category, relatedCustomerId, status',
      notifications: 'id, branchId, type, priority, read, dedupeKey, createdAt',
      activityLogs: 'id, branchId, module, recordRef, timestamp',
      sequenceCounters: 'key',
      settings: 'id',
    });
  }
}

export const db = new PoeageBeautyDatabase();

export async function nextRef(prefix: string, includeYear = true): Promise<string> {
  const year = new Date().getFullYear();
  const key = includeYear ? `${prefix}-${year}` : prefix;
  return db.transaction('rw', db.sequenceCounters, async () => {
    const existing = await db.sequenceCounters.get(key);
    const nextVal = (existing?.value ?? 0) + 1;
    await db.sequenceCounters.put({ key, value: nextVal });
    const padded = String(nextVal).padStart(4, '0');
    return `${key}-${padded}`;
  });
}

export async function logActivity(entry: {
  branchId: string;
  module: string;
  recordRef: string;
  action: string;
  summary: string;
  userId?: string;
  userName?: string;
  roleName?: string;
  reason?: string;
}) {
  await db.activityLogs.add({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    userId: entry.userId ?? 'demo-admin',
    userName: entry.userName ?? 'Admin Demo',
    roleName: entry.roleName ?? 'Super Administrator',
    branchId: entry.branchId,
    module: entry.module,
    recordRef: entry.recordRef,
    action: entry.action,
    summary: entry.summary,
    reason: entry.reason,
  });
}
