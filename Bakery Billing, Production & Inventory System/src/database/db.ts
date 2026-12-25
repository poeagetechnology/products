import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  AppNotification,
  AppSettings,
  AttendanceRecord,
  BakeryProfile,
  Branch,
  CashierSession,
  CustomCakeOrder,
  Customer,
  CustomerFeedback,
  CustomerOrder,
  DeliveryAssignment,
  Employee,
  Equipment,
  Expense,
  GoodsReceipt,
  HeldCart,
  Ingredient,
  InventoryBatch,
  Invoice,
  LeaveRequest,
  LoyaltyTransaction,
  OfferRule,
  PackagingMaterial,
  PaymentRecord,
  PayrollRecord,
  PriceList,
  Product,
  ProductCategory,
  ProductVariant,
  ProductionBatch,
  ProductionOrder,
  PurchaseOrder,
  Recipe,
  ReferenceCounter,
  Sale,
  SalesReturn,
  StockCountSession,
  StockMovement,
  StockTransfer,
  Supplier,
  SupplierPayment,
  WastageRecord,
} from '@/types/models';
import { formatReferenceNumber } from '@/domain/calculations/bakeryMath';
import { generateId } from '@/utils/format';

export class PoeageBakeryDB extends Dexie {
  bakeryProfiles!: Table<BakeryProfile, string>;
  branches!: Table<Branch, string>;
  categories!: Table<ProductCategory, string>;
  products!: Table<Product, string>;
  variants!: Table<ProductVariant, string>;
  priceLists!: Table<PriceList, string>;
  offers!: Table<OfferRule, string>;
  ingredients!: Table<Ingredient, string>;
  packaging!: Table<PackagingMaterial, string>;
  recipes!: Table<Recipe, string>;
  productionOrders!: Table<ProductionOrder, string>;
  productionBatches!: Table<ProductionBatch, string>;
  inventoryBatches!: Table<InventoryBatch, string>;
  stockMovements!: Table<StockMovement, string>;
  stockTransfers!: Table<StockTransfer, string>;
  stockCounts!: Table<StockCountSession, string>;
  wastageRecords!: Table<WastageRecord, string>;
  customers!: Table<Customer, string>;
  loyaltyTransactions!: Table<LoyaltyTransaction, string>;
  sales!: Table<Sale, string>;
  heldCarts!: Table<HeldCart, string>;
  customCakeOrders!: Table<CustomCakeOrder, string>;
  customerOrders!: Table<CustomerOrder, string>;
  deliveries!: Table<DeliveryAssignment, string>;
  invoices!: Table<Invoice, string>;
  payments!: Table<PaymentRecord, string>;
  salesReturns!: Table<SalesReturn, string>;
  cashierSessions!: Table<CashierSession, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  goodsReceipts!: Table<GoodsReceipt, string>;
  supplierPayments!: Table<SupplierPayment, string>;
  expenses!: Table<Expense, string>;
  employees!: Table<Employee, string>;
  attendance!: Table<AttendanceRecord, string>;
  leaveRequests!: Table<LeaveRequest, string>;
  payroll!: Table<PayrollRecord, string>;
  equipment!: Table<Equipment, string>;
  feedback!: Table<CustomerFeedback, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;
  counters!: Table<ReferenceCounter, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('PoeageBakeryERP_v1');
    this.version(1).stores({
      bakeryProfiles: 'id',
      branches: 'id, code, name, active',
      categories: 'id, code, name, sortOrder',
      products: 'id, code, sku, barcode, categoryId, name, active, archived',
      variants: 'id, productId, sku, barcode',
      priceLists: 'id, code, type, active',
      offers: 'id, code, couponCode, active',
      ingredients: 'id, code, name, category, archived',
      packaging: 'id, code, name, category, active',
      recipes: 'id, code, productId, status',
      productionOrders: 'id, orderNumber, branchId, productId, status, scheduledDate',
      productionBatches: 'id, batchNumber, productionOrderId, branchId, productId, status',
      inventoryBatches: 'id, batchNumber, itemType, itemId, branchId, status, expiryDate',
      stockMovements: 'id, movementRef, itemType, itemId, branchId, type, date',
      stockTransfers: 'id, transferNumber, sourceBranchId, destinationBranchId, status',
      stockCounts: 'id, countRef, branchId, status',
      wastageRecords: 'id, wastageNumber, branchId, category, date, approvalStatus',
      customers: 'id, code, name, category, mobile, archived',
      loyaltyTransactions: 'id, customerId, date',
      sales: 'id, saleNumber, invoiceNumber, branchId, customerId, date, status',
      heldCarts: 'id, branchId, createdAt',
      customCakeOrders: 'id, orderNumber, branchId, customerId, deliveryDate, status',
      customerOrders: 'id, orderNumber, branchId, orderType, requestedDate, status',
      deliveries: 'id, deliveryRef, orderRef, branchId, deliveryDate, status',
      invoices: 'id, invoiceNumber, branchId, customerId, date, status',
      payments: 'id, paymentRef, invoiceId, customerId, branchId, date, type',
      salesReturns: 'id, returnRef, saleId, branchId, date',
      cashierSessions: 'id, sessionRef, branchId, status, openedAt',
      suppliers: 'id, code, name, category, active',
      purchaseOrders: 'id, poNumber, supplierId, branchId, status, orderDate',
      goodsReceipts: 'id, grnNumber, poId, supplierId, branchId, receivedDate',
      supplierPayments: 'id, paymentRef, supplierId, date',
      expenses: 'id, expenseRef, branchId, category, date, status',
      employees: 'id, empId, name, branchId, department, active',
      attendance: 'id, employeeId, branchId, date',
      leaveRequests: 'id, employeeId, branchId, status',
      payroll: 'id, payrollRef, month, employeeId, branchId, status',
      equipment: 'id, assetId, branchId, category, status',
      feedback: 'id, branchId, rating, date',
      notifications: 'id, category, dedupeKey, read, dismissed, createdAt',
      activityLogs: 'id, timestamp, branchId, module, action',
      counters: 'key',
      settings: 'id',
    });
  }
}

export const db = new PoeageBakeryDB();

export async function nextRef(
  key: string,
  prefix: string,
  includeYear = true,
  padLength = 5
): Promise<string> {
  const year = includeYear ? new Date().getFullYear() : null;
  const fullKey = year ? `${key}_${year}` : key;
  const seq = await db.transaction('rw', db.counters, async () => {
    const existing = await db.counters.get(fullKey);
    const next = existing ? existing.sequence + 1 : 1;
    await db.counters.put({
      key: fullKey,
      prefix,
      year: year ?? 0,
      sequence: next,
    });
    return next;
  });
  return formatReferenceNumber(prefix, year, seq, padLength);
}

export async function logActivity(entry: {
  branchId: string;
  module: string;
  action: string;
  recordRef: string;
  userName: string;
  description: string;
}): Promise<void> {
  await db.activityLogs.add({
    id: generateId(),
    timestamp: new Date().toISOString(),
    ...entry,
  });
}
