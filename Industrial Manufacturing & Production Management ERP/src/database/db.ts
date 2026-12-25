import Dexie, { type Table } from 'dexie';
import type {
  ManufacturingPlant,
  Department,
  Warehouse,
  ShiftTemplate,
  Employee,
  AttendanceRecord,
  Customer,
  Lead,
  Quotation,
  SalesOrder,
  Product,
  Material,
  BOMHeader,
  RoutingHeader,
  EngineeringDocument,
  EngineeringChangeRequest,
  WorkCentre,
  Machine,
  ProductionPlan,
  MRPRun,
  MRPRecommendation,
  ProductionOrder,
  ShopFloorJobCard,
  InventoryBalance,
  StockMovement,
  MaterialReservation,
  MaterialRequest,
  MaterialIssue,
  StockTransfer,
  StockAdjustment,
  BatchRecord,
  QualityInspection,
  NonConformanceReport,
  CorrectiveAction,
  ReworkOrder,
  ScrapRecord,
  FinishedGoodsReceipt,
  Supplier,
  PurchaseRequest,
  PurchaseOrder,
  GoodsReceipt,
  PurchaseReturn,
  SupplierPayment,
  JobWorkOrder,
  MaintenancePlan,
  BreakdownRecord,
  MaintenanceWorkOrder,
  ToolAsset,
  CalibrationRecord,
  DispatchSchedule,
  DeliveryChallan,
  Invoice,
  CustomerPayment,
  Expense,
  LabourAllocation,
  AppDocument,
  AppNotification,
  ActivityLog,
  NumberSequence,
  ApplicationSettings,
} from '@/types/entities';
import { formatSequenceCode } from '@/utils/ids';
import { createId } from '@/utils/ids';
import { nowISO } from '@/utils/format';

export class PoeageForgeWorksDB extends Dexie {
  plants!: Table<ManufacturingPlant, string>;
  departments!: Table<Department, string>;
  warehouses!: Table<Warehouse, string>;
  shifts!: Table<ShiftTemplate, string>;
  employees!: Table<Employee, string>;
  attendance!: Table<AttendanceRecord, string>;
  customers!: Table<Customer, string>;
  leads!: Table<Lead, string>;
  quotations!: Table<Quotation, string>;
  salesOrders!: Table<SalesOrder, string>;
  products!: Table<Product, string>;
  materials!: Table<Material, string>;
  boms!: Table<BOMHeader, string>;
  routings!: Table<RoutingHeader, string>;
  engineeringDocs!: Table<EngineeringDocument, string>;
  engineeringChanges!: Table<EngineeringChangeRequest, string>;
  workCentres!: Table<WorkCentre, string>;
  machines!: Table<Machine, string>;
  productionPlans!: Table<ProductionPlan, string>;
  mrpRuns!: Table<MRPRun, string>;
  mrpRecommendations!: Table<MRPRecommendation, string>;
  productionOrders!: Table<ProductionOrder, string>;
  jobCards!: Table<ShopFloorJobCard, string>;
  inventoryBalances!: Table<InventoryBalance, string>;
  stockMovements!: Table<StockMovement, string>;
  materialReservations!: Table<MaterialReservation, string>;
  materialRequests!: Table<MaterialRequest, string>;
  materialIssues!: Table<MaterialIssue, string>;
  stockTransfers!: Table<StockTransfer, string>;
  stockAdjustments!: Table<StockAdjustment, string>;
  batches!: Table<BatchRecord, string>;
  qualityInspections!: Table<QualityInspection, string>;
  ncrs!: Table<NonConformanceReport, string>;
  correctiveActions!: Table<CorrectiveAction, string>;
  reworkOrders!: Table<ReworkOrder, string>;
  scrapRecords!: Table<ScrapRecord, string>;
  finishedGoodsReceipts!: Table<FinishedGoodsReceipt, string>;
  suppliers!: Table<Supplier, string>;
  purchaseRequests!: Table<PurchaseRequest, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  goodsReceipts!: Table<GoodsReceipt, string>;
  purchaseReturns!: Table<PurchaseReturn, string>;
  supplierPayments!: Table<SupplierPayment, string>;
  jobWorkOrders!: Table<JobWorkOrder, string>;
  maintenancePlans!: Table<MaintenancePlan, string>;
  breakdowns!: Table<BreakdownRecord, string>;
  maintenanceWorkOrders!: Table<MaintenanceWorkOrder, string>;
  tools!: Table<ToolAsset, string>;
  calibrations!: Table<CalibrationRecord, string>;
  dispatchSchedules!: Table<DispatchSchedule, string>;
  deliveryChallans!: Table<DeliveryChallan, string>;
  invoices!: Table<Invoice, string>;
  customerPayments!: Table<CustomerPayment, string>;
  expenses!: Table<Expense, string>;
  labourAllocations!: Table<LabourAllocation, string>;
  documents!: Table<AppDocument, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;
  sequences!: Table<NumberSequence, string>;
  settings!: Table<ApplicationSettings, string>;

  constructor(dbName = 'poeage_forgeworks_erp_v1') {
    super(dbName);
    this.version(1).stores({
      plants: 'id, &code, active',
      departments: 'id, &code, plantId',
      warehouses: 'id, &code, plantId, type',
      shifts: 'id, &code, plantId',
      employees: 'id, &empCode, departmentId, plantId, shiftId, status',
      attendance: 'id, employeeId, date, shiftId, status',
      customers: 'id, &customerCode, companyName, industryCategory, status',
      leads: 'id, &leadNumber, customerId, status, followUpDate',
      quotations: 'id, &quotationNumber, customerId, leadId, status, quotationDate',
      salesOrders: 'id, &orderNumber, customerId, plantId, status, promisedDeliveryDate',
      products: 'id, &productCode, category, active, makePolicy',
      materials: 'id, &materialCode, category, active, preferredSupplierId',
      boms: 'id, &bomNumber, productId, approvalStatus',
      routings: 'id, &routingNumber, productId, approvalStatus',
      engineeringDocs: 'id, &docNumber, productId, category, status',
      engineeringChanges: 'id, &ecrNumber, productId, status',
      workCentres: 'id, &code, plantId, departmentId, status',
      machines: 'id, &machineCode, plantId, workCentreId, status',
      productionPlans: 'id, &planNumber, productId, salesOrderId, plantId, status',
      mrpRuns: 'id, &runNumber, plantId, createdAt',
      mrpRecommendations: 'id, runId, type, itemId, dedupKey, status',
      productionOrders: 'id, &orderNumber, productId, salesOrderId, plantId, status, targetCompletionDate',
      jobCards: 'id, &jobCardNumber, productionOrderId, workCentreId, machineId, assignedEmployeeId, status',
      inventoryBalances: 'id, itemType, itemId, itemCode, warehouseId, lotOrBatch, [itemId+warehouseId+lotOrBatch]',
      stockMovements: 'id, &movementNumber, movementType, itemId, warehouseId, lotOrBatch, referenceId, createdAt',
      materialReservations: 'id, &reservationNumber, sourceId, itemId, warehouseId, status',
      materialRequests: 'id, &requestNumber, productionOrderId, materialId, status',
      materialIssues: 'id, &issueNumber, type, productionOrderId, materialId, lotOrBatch',
      stockTransfers: 'id, &transferNumber, itemId, sourceWarehouseId, destWarehouseId, status',
      stockAdjustments: 'id, &adjustmentNumber, itemId, warehouseId, status',
      batches: 'id, &batchNumber, batchType, itemId, sourceRefId, qualityStatus',
      qualityInspections: 'id, &inspectionNumber, type, referenceId, itemId, batchNumber, disposition',
      ncrs: 'id, &ncrNumber, inspectionId, itemId, batchNumber, status, severity',
      correctiveActions: 'id, &capaNumber, ncrId, status',
      reworkOrders: 'id, &reworkNumber, productionOrderId, ncrId, status',
      scrapRecords: 'id, &scrapNumber, productionOrderId, scrapCategory, approvalStatus',
      finishedGoodsReceipts: 'id, &fgrNumber, productionOrderId, productId, batchNumber',
      suppliers: 'id, &supplierCode, category, status, preferred',
      purchaseRequests: 'id, &prNumber, materialId, plantId, status, dedupKey',
      purchaseOrders: 'id, &poNumber, supplierId, warehouseId, status, expectedDeliveryDate',
      goodsReceipts: 'id, &grnNumber, purchaseOrderId, supplierId, materialId, lotNumber, inspectionStatus',
      purchaseReturns: 'id, &returnNumber, goodsReceiptId, supplierId, status',
      supplierPayments: 'id, &paymentNumber, supplierId, paymentDate, status',
      jobWorkOrders: 'id, &jwNumber, subcontractorId, productionOrderId, status',
      maintenancePlans: 'id, &planCode, machineId, nextReviewDate',
      breakdowns: 'id, &breakdownNumber, machineId, workCentreId, status, priority',
      maintenanceWorkOrders: 'id, &mwoNumber, machineId, sourceId, status',
      tools: 'id, &toolCode, category, workCentreId, status',
      calibrations: 'id, &calNumber, toolId, status, nextReviewDate',
      dispatchSchedules: 'id, &dispatchNumber, salesOrderId, customerId, productId, status, scheduledDate',
      deliveryChallans: 'id, &challanNumber, salesOrderId, customerId, status, dispatchDate',
      invoices: 'id, &invoiceNumber, customerId, salesOrderId, status, dueDate, invoiceDate',
      customerPayments: 'id, &paymentNumber, customerId, allocatedInvoiceId, paymentDate, status',
      expenses: 'id, &expenseNumber, category, plantId, productionOrderId, approvalStatus, date',
      labourAllocations: 'id, productionOrderId, jobCardId, employeeId, date, status',
      documents: 'id, &docNumber, category, date',
      notifications: 'id, type, read, dismissed, dedupKey, createdAt',
      activityLogs: 'id, actorRole, actionType, module, recordRef, createdAt',
      sequences: '&prefix',
      settings: '&id',
    });
  }
}

export const db = new PoeageForgeWorksDB();

export async function nextRef(prefix: string, padLength = 4): Promise<string> {
  return db.transaction('rw', db.sequences, async () => {
    const existing = await db.sequences.get(prefix);
    const val = existing ? existing.nextValue : 1;
    await db.sequences.put({
      prefix,
      label: existing?.label ?? prefix,
      nextValue: val + 1,
      padLength: existing?.padLength ?? padLength,
    });
    return formatSequenceCode(prefix, val, existing?.padLength ?? padLength);
  });
}

export async function logActivity(
  module: string,
  actionType: ActivityLog['actionType'],
  recordRef: string,
  description: string,
  actorName = 'Administrator',
  actorRole = 'Administrator'
): Promise<void> {
  const ts = nowISO();
  await db.activityLogs.add({
    id: createId(),
    actorName,
    actorRole,
    actionType,
    module,
    recordRef,
    description,
    createdAt: ts,
    updatedAt: ts,
  });
}

export async function pushNotification(
  type: AppNotification['type'],
  title: string,
  message: string,
  linkPath: string,
  dedupKey: string
): Promise<void> {
  const existing = await db.notifications.where('dedupKey').equals(dedupKey).first();
  if (existing) return;
  const ts = nowISO();
  await db.notifications.add({
    id: createId(),
    type,
    title,
    message,
    linkPath,
    dedupKey,
    read: false,
    dismissed: false,
    createdAt: ts,
    updatedAt: ts,
  });
}
