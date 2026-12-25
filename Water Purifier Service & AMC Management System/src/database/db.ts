import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  AMCContract,
  AppDocument,
  AppNotification,
  Appointment,
  AppSettings,
  AttendanceRecord,
  Branch,
  Customer,
  CustomerLocation,
  CustomerPayment,
  Expense,
  GoodsReceipt,
  InstallationRequest,
  InstalledPurifier,
  InventoryBalance,
  Invoice,
  Lead,
  MaintenanceOccurrence,
  MaterialIssueReturn,
  NumberSequence,
  Product,
  PurchaseOrder,
  PurchaseReturn,
  PurifierComponent,
  Quotation,
  RMARequest,
  SalesOrder,
  SerializedEquipment,
  ServiceObservation,
  ServicePackage,
  ServiceRequest,
  StaffMember,
  StockAdjustment,
  StockMovement,
  StockTransfer,
  Subscription,
  Supplier,
  SupplierPayment,
  TechnicianStock,
  Warehouse,
  WarrantyRecord,
  WorkOrder,
} from '@/types/entities';
import { nowISO, uid } from '@/utils/format';

export class PoeageAquaCareDB extends Dexie {
  branches!: Table<Branch, string>;
  warehouses!: Table<Warehouse, string>;
  staff!: Table<StaffMember, string>;
  customers!: Table<Customer, string>;
  locations!: Table<CustomerLocation, string>;
  leads!: Table<Lead, string>;
  products!: Table<Product, string>;
  quotations!: Table<Quotation, string>;
  salesOrders!: Table<SalesOrder, string>;
  installations!: Table<InstallationRequest, string>;
  installedPurifiers!: Table<InstalledPurifier, string>;
  serialRegistry!: Table<SerializedEquipment, string>;
  purifierComponents!: Table<PurifierComponent, string>;
  serviceObservations!: Table<ServiceObservation, string>;
  serviceRequests!: Table<ServiceRequest, string>;
  workOrders!: Table<WorkOrder, string>;
  appointments!: Table<Appointment, string>;
  maintenance!: Table<MaintenanceOccurrence, string>;
  servicePackages!: Table<ServicePackage, string>;
  amcContracts!: Table<AMCContract, string>;
  subscriptions!: Table<Subscription, string>;
  warranties!: Table<WarrantyRecord, string>;
  rmaRequests!: Table<RMARequest, string>;
  inventoryBalances!: Table<InventoryBalance, string>;
  technicianStock!: Table<TechnicianStock, string>;
  stockMovements!: Table<StockMovement, string>;
  materialIssues!: Table<MaterialIssueReturn, string>;
  stockTransfers!: Table<StockTransfer, string>;
  stockAdjustments!: Table<StockAdjustment, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  goodsReceipts!: Table<GoodsReceipt, string>;
  purchaseReturns!: Table<PurchaseReturn, string>;
  supplierPayments!: Table<SupplierPayment, string>;
  invoices!: Table<Invoice, string>;
  customerPayments!: Table<CustomerPayment, string>;
  expenses!: Table<Expense, string>;
  attendance!: Table<AttendanceRecord, string>;
  documents!: Table<AppDocument, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;
  sequences!: Table<NumberSequence, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('PoeageAquaCareDB');
    this.version(1).stores({
      branches: 'id, &code, city, active',
      warehouses: 'id, &code, branchId, active',
      staff: 'id, &employeeId, branchId, role, isTechnician, status',
      customers: 'id, &customerCode, branchId, category, city, active',
      locations: 'id, &locationCode, customerId, city, active',
      leads: 'id, &leadCode, branchId, status, assignedExecutiveId, followUpDate',
      products: 'id, &sku, category, brand, status',
      quotations: 'id, &quotationNumber, customerId, branchId, status, date',
      salesOrders: 'id, &orderNumber, customerId, branchId, status, orderDate',
      installations: 'id, &installCode, customerId, branchId, technicianId, status, scheduledDate',
      installedPurifiers: 'id, &assetCode, &serialNumber, customerId, locationId, branchId, status, amcContractId',
      serialRegistry: 'id, &serialNumber, productId, warehouseId, customerId, status',
      purifierComponents: 'id, &recordCode, purifierId, customerId, category, nextReviewDate, status',
      serviceObservations: 'id, &observationCode, customerId, purifierId, workOrderId, date',
      serviceRequests: 'id, &ticketNumber, customerId, purifierId, branchId, technicianId, status, priority',
      workOrders: 'id, &workOrderNumber, customerId, purifierId, branchId, technicianId, status, scheduledDate, type',
      appointments: 'id, technicianId, customerId, branchId, date, status, category',
      maintenance: 'id, &maintenanceCode, customerId, purifierId, amcContractId, scheduledDate, status',
      servicePackages: 'id, &code, category, active',
      amcContracts: 'id, &contractNumber, customerId, branchId, status, expiryDate',
      subscriptions: 'id, &subscriptionCode, customerId, purifierId, branchId, status, nextBillingDate',
      warranties: 'id, &warrantyCode, customerId, purifierId, serialNumber, status, expiryDate',
      rmaRequests: 'id, &rmaNumber, customerId, purifierId, supplierId, status',
      inventoryBalances: 'id, [productId+warehouseId], productId, warehouseId',
      technicianStock: 'id, [technicianId+productId], technicianId, productId',
      stockMovements: 'id, &movementCode, productId, warehouseId, technicianId, type, date',
      materialIssues: 'id, &referenceCode, kind, warehouseId, technicianId, productId, status',
      stockTransfers: 'id, &transferNumber, fromWarehouseId, toWarehouseId, status',
      stockAdjustments: 'id, &adjustmentCode, warehouseId, productId, status',
      suppliers: 'id, &supplierCode, category, city, preferred',
      purchaseOrders: 'id, &poNumber, supplierId, warehouseId, status, orderDate',
      goodsReceipts: 'id, &grnNumber, purchaseOrderId, supplierId, warehouseId, receiptDate',
      purchaseReturns: 'id, &returnNumber, goodsReceiptId, supplierId, status',
      supplierPayments: 'id, &paymentRef, supplierId, date',
      invoices: 'id, &invoiceNumber, customerId, branchId, sourceCategory, status, invoiceDate, dueDate',
      customerPayments: 'id, &paymentRef, customerId, date',
      expenses: 'id, &expenseRef, branchId, category, status, date',
      attendance: 'id, [employeeId+date], employeeId, date, status',
      documents: 'id, &docCode, category, relatedType, relatedId',
      notifications: 'id, category, priority, read, dismissed, dedupeKey',
      activityLogs: 'id, timestamp, module, action, recordRef',
      sequences: '&prefix',
      settings: '&id',
    });
  }
}

export const db = new PoeageAquaCareDB();

export async function nextRef(prefix: string): Promise<string> {
  return db.transaction('rw', db.sequences, async () => {
    const existing = await db.sequences.get(prefix);
    const nextValue = existing ? existing.nextValue : 1;
    await db.sequences.put({ prefix, nextValue: nextValue + 1 });
    return `${prefix}-${String(nextValue).padStart(4, '0')}`;
  });
}

export async function logActivity(params: {
  module: string;
  action: string;
  recordRef: string;
  description: string;
  userName?: string;
  role?: string;
  path?: string;
}): Promise<void> {
  const ts = nowISO();
  await db.activityLogs.add({
    id: uid(),
    timestamp: ts,
    createdAt: ts,
    updatedAt: ts,
    userName: params.userName ?? 'Demo Administrator',
    role: params.role ?? 'admin',
    module: params.module,
    action: params.action,
    recordRef: params.recordRef,
    description: params.description,
    path: params.path,
  });
}

export async function addNotificationOnce(params: {
  title: string;
  message: string;
  category: AppNotification['category'];
  priority: AppNotification['priority'];
  relatedPath?: string;
  dedupeKey: string;
}): Promise<void> {
  const exists = await db.notifications.where('dedupeKey').equals(params.dedupeKey).first();
  if (exists) return;
  const ts = nowISO();
  await db.notifications.add({
    id: uid(),
    createdAt: ts,
    updatedAt: ts,
    title: params.title,
    message: params.message,
    category: params.category,
    priority: params.priority,
    relatedPath: params.relatedPath,
    read: false,
    dismissed: false,
    dedupeKey: params.dedupeKey,
  });
}
