import Dexie, { type Table } from 'dexie';
import type {
  Branch,
  Warehouse,
  Workshop,
  WorkshopBay,
  Employee,
  AttendanceRecord,
  Customer,
  FarmProfile,
  Lead,
  EquipmentDemonstration,
  Product,
  MachineryStockUnit,
  EquipmentReservation,
  Quotation,
  SalesOrder,
  ExchangeEnquiry,
  FinancingRecord,
  SubsidyRecord,
  InspectionRecord,
  DeliveryRecord,
  CustomerEquipmentAsset,
  OperatingHourRecord,
  ServiceRequest,
  WorkshopJobCard,
  FieldServiceWorkOrder,
  MaintenanceSchedule,
  ServicePackage,
  AMCContract,
  WarrantyClaim,
  RMARequest,
  InventoryBalance,
  StockMovement,
  MechanicStockAssignment,
  MaterialRequest,
  MaterialIssue,
  StockTransfer,
  StockAdjustment,
  Supplier,
  PurchaseOrder,
  GoodsReceipt,
  PurchaseReturn,
  SupplierPayment,
  Invoice,
  CustomerPayment,
  Expense,
  SeasonalPlan,
  NotificationItem,
  DocumentRecord,
  ActivityLog,
  NumberSequence,
  ApplicationSettings,
} from '@/types/erp';

export const DB_SCHEMA_VERSION = 1;

export class PoeageAgroMachDB extends Dexie {
  branches!: Table<Branch, string>;
  warehouses!: Table<Warehouse, string>;
  workshops!: Table<Workshop, string>;
  workshopBays!: Table<WorkshopBay, string>;
  employees!: Table<Employee, string>;
  attendanceRecords!: Table<AttendanceRecord, string>;
  customers!: Table<Customer, string>;
  farmProfiles!: Table<FarmProfile, string>;
  leads!: Table<Lead, string>;
  demonstrations!: Table<EquipmentDemonstration, string>;
  products!: Table<Product, string>;
  machineryStockUnits!: Table<MachineryStockUnit, string>;
  reservations!: Table<EquipmentReservation, string>;
  quotations!: Table<Quotation, string>;
  salesOrders!: Table<SalesOrder, string>;
  exchangeEnquiries!: Table<ExchangeEnquiry, string>;
  financingRecords!: Table<FinancingRecord, string>;
  subsidyRecords!: Table<SubsidyRecord, string>;
  inspectionRecords!: Table<InspectionRecord, string>;
  deliveries!: Table<DeliveryRecord, string>;
  customerEquipment!: Table<CustomerEquipmentAsset, string>;
  operatingHours!: Table<OperatingHourRecord, string>;
  serviceRequests!: Table<ServiceRequest, string>;
  workshopJobCards!: Table<WorkshopJobCard, string>;
  fieldServiceOrders!: Table<FieldServiceWorkOrder, string>;
  maintenanceSchedules!: Table<MaintenanceSchedule, string>;
  servicePackages!: Table<ServicePackage, string>;
  amcContracts!: Table<AMCContract, string>;
  warrantyClaims!: Table<WarrantyClaim, string>;
  rmaRequests!: Table<RMARequest, string>;
  inventoryBalances!: Table<InventoryBalance, string>;
  stockMovements!: Table<StockMovement, string>;
  mechanicStock!: Table<MechanicStockAssignment, string>;
  materialRequests!: Table<MaterialRequest, string>;
  materialIssues!: Table<MaterialIssue, string>;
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
  seasonalPlans!: Table<SeasonalPlan, string>;
  notifications!: Table<NotificationItem, string>;
  documents!: Table<DocumentRecord, string>;
  activityLogs!: Table<ActivityLog, string>;
  numberSequences!: Table<NumberSequence, string>;
  settings!: Table<ApplicationSettings, string>;

  constructor() {
    super('poeage-agromach-erp-db');
    this.version(DB_SCHEMA_VERSION).stores({
      branches: 'id, code, active',
      warehouses: 'id, code, branchId, active',
      workshops: 'id, code, branchId, active',
      workshopBays: 'id, code, workshopId, branchId, status',
      employees: 'id, employeeId, branchId, department, role, isTechnician, status',
      attendanceRecords: 'id, employeeId, branchId, date, status',
      customers: 'id, customerCode, branchId, category, district, status, assignedExecutiveId',
      farmProfiles: 'id, farmRef, customerId, district',
      leads: 'id, leadCode, branchId, status, assignedExecutiveId, customerId, nextFollowUp',
      demonstrations: 'id, demoCode, customerId, productId, machineryUnitId, operatorId, branchId, demoDate, status',
      products: 'id, sku, type, category, brand, active',
      machineryStockUnits: 'id, unitCode, &serialNumber, engineNumber, chassisNumber, productId, branchId, warehouseId, status, customerId',
      reservations: 'id, reservationCode, customerId, salesOrderId, machineryUnitId, branchId, status, expiryDate',
      quotations: 'id, quotationCode, customerId, branchId, status, quotationDate',
      salesOrders: 'id, orderCode, customerId, branchId, warehouseId, status, orderDate',
      exchangeEnquiries: 'id, exchangeCode, customerId, branchId, status',
      financingRecords: 'id, financingCode, customerId, salesOrderId, branchId, status',
      subsidyRecords: 'id, subsidyCode, customerId, salesOrderId, branchId, status',
      inspectionRecords: 'id, pdiCode, salesOrderId, machineryUnitId, branchId, status',
      deliveries: 'id, deliveryCode, salesOrderId, customerId, machineryUnitId, branchId, status, deliveryDate',
      customerEquipment: 'id, assetCode, customerId, farmId, productId, branchId, serialNumber, status, nextMaintenanceDate',
      operatingHours: 'id, assetId, readingDate, jobCardId',
      serviceRequests: 'id, ticketCode, customerId, assetId, branchId, status, priority, mode',
      workshopJobCards: 'id, jobCode, customerId, assetId, branchId, workshopId, bayId, mechanicId, status, receivedDate',
      fieldServiceOrders: 'id, fwoCode, customerId, assetId, branchId, technicianId, scheduledDate, status',
      maintenanceSchedules: 'id, planCode, assetId, branchId, status, nextReviewDate',
      servicePackages: 'id, packageCode, category, active',
      amcContracts: 'id, amcCode, customerId, branchId, status, expiryDate',
      warrantyClaims: 'id, claimCode, customerId, assetId, branchId, status',
      rmaRequests: 'id, rmaCode, customerId, assetId, branchId, status',
      inventoryBalances: 'id, [productId+warehouseId], productId, warehouseId, branchId',
      stockMovements: 'id, productId, warehouseId, branchId, movementType, createdAt',
      mechanicStock: 'id, [mechanicId+productId], mechanicId, productId, warehouseId',
      materialRequests: 'id, requestCode, warehouseId, branchId, productId, status',
      materialIssues: 'id, issueCode, warehouseId, branchId, productId, targetId, type',
      stockTransfers: 'id, transferCode, fromWarehouseId, toWarehouseId, productId, status',
      stockAdjustments: 'id, adjustmentCode, warehouseId, branchId, productId, status',
      suppliers: 'id, supplierCode, category, active',
      purchaseOrders: 'id, poCode, supplierId, warehouseId, branchId, status, orderDate',
      goodsReceipts: 'id, grnCode, purchaseOrderId, supplierId, warehouseId, branchId, receiptDate',
      purchaseReturns: 'id, returnCode, goodsReceiptId, supplierId, productId, status',
      supplierPayments: 'id, paymentCode, supplierId, branchId, paymentDate',
      invoices: 'id, invoiceCode, customerId, branchId, type, status, invoiceDate, dueDate, sourceId',
      customerPayments: 'id, paymentCode, customerId, branchId, paymentDate',
      expenses: 'id, expenseCode, branchId, category, date, approvalStatus, posted',
      seasonalPlans: 'id, planCode, branchId, district, machineryCategory, startDate',
      notifications: 'id, category, severity, read, dismissed, dedupeKey, createdAt',
      documents: 'id, docCode, category, relatedType, relatedCode',
      activityLogs: 'id, timestamp, module, action, entityCode',
      numberSequences: 'prefix',
      settings: 'id',
    });
  }
}

export const db = new PoeageAgroMachDB();
