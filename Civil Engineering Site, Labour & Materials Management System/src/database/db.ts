import Dexie, { type Table } from 'dexie';
import { BRANDING } from '../config/branding';
import type {
  ActivityLog,
  AppNotification,
  AttendanceRecord,
  Branch,
  BusinessProfile,
  Client,
  ClientInvoice,
  ClientUpdate,
  ConstructionSite,
  Contractor,
  ContractorBill,
  DailyProgressReport,
  DailyWorkPlan,
  EmployeeSalary,
  Equipment,
  EquipmentUsageLog,
  FuelLog,
  GoodsReceiptNote,
  LabourAdvance,
  LabourAllocation,
  LabourGroup,
  LabourTransfer,
  LabourWorker,
  MaintenanceRecord,
  Material,
  MaterialConsumption,
  MaterialRequest,
  MaterialTestRecord,
  MeasurementRecord,
  NonConformanceReport,
  NumberSequence,
  OvertimeRecord,
  PettyCashTransaction,
  PieceRateAgreement,
  Project,
  PurchaseOrder,
  PurchaseRequisition,
  QualityInspection,
  SafetyRecord,
  SiteAssignment,
  SiteBudget,
  SiteDiaryEntry,
  SiteDocument,
  SiteExpense,
  SiteInstruction,
  SiteIssue,
  SitePhoto,
  SiteTask,
  SiteZone,
  StaffMember,
  StockReconciliation,
  StockTransaction,
  StockTransfer,
  Supplier,
  SupplierBill,
  SupplierQuotation,
  TimesheetRecord,
  ToolRecord,
  WagePayment,
  WageSettlement,
  WorkActivity,
  WorkConstraint,
  WorkOrder,
} from '../types/models';

export class PoeageCivilDatabase extends Dexie {
  businessProfile!: Table<BusinessProfile, string>;
  numberSequences!: Table<NumberSequence, string>;
  branches!: Table<Branch, string>;
  clients!: Table<Client, string>;
  projects!: Table<Project, string>;
  sites!: Table<ConstructionSite, string>;
  siteZones!: Table<SiteZone, string>;
  staff!: Table<StaffMember, string>;
  siteAssignments!: Table<SiteAssignment, string>;
  workActivities!: Table<WorkActivity, string>;
  dailyWorkPlans!: Table<DailyWorkPlan, string>;
  workConstraints!: Table<WorkConstraint, string>;
  labourWorkers!: Table<LabourWorker, string>;
  labourGroups!: Table<LabourGroup, string>;
  labourAllocations!: Table<LabourAllocation, string>;
  attendance!: Table<AttendanceRecord, string>;
  timesheets!: Table<TimesheetRecord, string>;
  overtimeRecords!: Table<OvertimeRecord, string>;
  labourTransfers!: Table<LabourTransfer, string>;
  wageSettlements!: Table<WageSettlement, string>;
  pieceRateAgreements!: Table<PieceRateAgreement, string>;
  labourAdvances!: Table<LabourAdvance, string>;
  wagePayments!: Table<WagePayment, string>;
  employeeSalaries!: Table<EmployeeSalary, string>;
  materials!: Table<Material, string>;
  stockTransactions!: Table<StockTransaction, string>;
  materialRequests!: Table<MaterialRequest, string>;
  materialConsumptions!: Table<MaterialConsumption, string>;
  stockTransfers!: Table<StockTransfer, string>;
  stockReconciliations!: Table<StockReconciliation, string>;
  suppliers!: Table<Supplier, string>;
  purchaseRequisitions!: Table<PurchaseRequisition, string>;
  supplierQuotations!: Table<SupplierQuotation, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  goodsReceipts!: Table<GoodsReceiptNote, string>;
  dailyProgressReports!: Table<DailyProgressReport, string>;
  measurements!: Table<MeasurementRecord, string>;
  siteDiary!: Table<SiteDiaryEntry, string>;
  siteInstructions!: Table<SiteInstruction, string>;
  siteIssues!: Table<SiteIssue, string>;
  contractors!: Table<Contractor, string>;
  workOrders!: Table<WorkOrder, string>;
  contractorBills!: Table<ContractorBill, string>;
  equipment!: Table<Equipment, string>;
  equipmentUsage!: Table<EquipmentUsageLog, string>;
  tools!: Table<ToolRecord, string>;
  fuelLogs!: Table<FuelLog, string>;
  maintenance!: Table<MaintenanceRecord, string>;
  siteBudgets!: Table<SiteBudget, string>;
  siteExpenses!: Table<SiteExpense, string>;
  pettyCash!: Table<PettyCashTransaction, string>;
  supplierBills!: Table<SupplierBill, string>;
  clientInvoices!: Table<ClientInvoice, string>;
  qualityInspections!: Table<QualityInspection, string>;
  materialTests!: Table<MaterialTestRecord, string>;
  ncrRecords!: Table<NonConformanceReport, string>;
  safetyRecords!: Table<SafetyRecord, string>;
  siteDocuments!: Table<SiteDocument, string>;
  sitePhotos!: Table<SitePhoto, string>;
  clientUpdates!: Table<ClientUpdate, string>;
  tasks!: Table<SiteTask, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;

  constructor(name: string = BRANDING.dbName) {
    super(name);
    this.version(1).stores({
      businessProfile: 'id',
      numberSequences: 'prefix',
      branches: 'id, code, status',
      clients: 'id, code, city, status',
      projects: 'id, code, clientId, branchId, status',
      sites: 'id, code, projectId, clientId, branchId, status, engineerId',
      siteZones: 'id, code, siteId, block, status',
      staff: 'id, code, staffType, branchId, status',
      siteAssignments: 'id, staffId, siteId, status',
      workActivities: 'id, code, siteId, category, status, responsibleEngineerId',
      dailyWorkPlans: 'id, code, planDate, siteId, activityId, status',
      workConstraints: 'id, code, siteId, activityId, status, priority',
      labourWorkers: 'id, code, category, siteId, contractorId, groupId, status',
      labourGroups: 'id, code, siteId, category, status',
      labourAllocations: 'id, code, allocationDate, siteId, workerId, activityId, status',
      attendance: 'id, code, attendanceDate, siteId, workerId, status, approvalStatus',
      timesheets: 'id, code, workDate, siteId, workerId, activityId, status',
      overtimeRecords: 'id, code, workDate, siteId, workerId, status',
      labourTransfers: 'id, code, transferDate, sourceSiteId, destinationSiteId, status',
      wageSettlements: 'id, code, siteId, settlementType, status, periodStart',
      pieceRateAgreements: 'id, code, siteId, activityId, status',
      labourAdvances: 'id, code, workerId, siteId, status',
      wagePayments: 'id, code, paymentDate, siteId, settlementId, workerId, status',
      employeeSalaries: 'id, code, staffId, month, status',
      materials: 'id, code, category, status',
      stockTransactions: 'id, code, txDate, txType, siteId, materialId, status',
      materialRequests: 'id, code, requestDate, siteId, materialId, status, priority',
      materialConsumptions: 'id, code, consumptionDate, siteId, activityId, materialId, status',
      stockTransfers: 'id, code, transferDate, sourceSiteId, destinationSiteId, status',
      stockReconciliations: 'id, code, countDate, siteId, materialId, status',
      suppliers: 'id, code, category, city, status',
      purchaseRequisitions: 'id, code, requestDate, siteId, materialId, status',
      supplierQuotations: 'id, code, requisitionId, supplierId, materialId',
      purchaseOrders: 'id, code, orderDate, supplierId, siteId, materialId, status',
      goodsReceipts: 'id, code, receiptDate, poId, supplierId, siteId, materialId, status',
      dailyProgressReports: 'id, code, reportDate, siteId, engineerId, status',
      measurements: 'id, code, measurementDate, siteId, activityId, status',
      siteDiary: 'id, code, diaryDate, siteId, engineerId',
      siteInstructions: 'id, code, instructionDate, siteId, status, priority',
      siteIssues: 'id, code, reportedDate, siteId, category, status, priority',
      contractors: 'id, code, tradeCategory, status',
      workOrders: 'id, code, contractorId, siteId, status',
      contractorBills: 'id, code, billDate, contractorId, siteId, workOrderId, status',
      equipment: 'id, code, category, siteId, ownershipType, status',
      equipmentUsage: 'id, code, usageDate, equipmentId, siteId',
      tools: 'id, code, siteId, status',
      fuelLogs: 'id, code, logDate, equipmentId, siteId',
      maintenance: 'id, code, equipmentId, siteId, status',
      siteBudgets: 'id, code, siteId, category, status',
      siteExpenses: 'id, code, expenseDate, siteId, category, status',
      pettyCash: 'id, code, txDate, siteId, txType, status',
      supplierBills: 'id, code, invoiceRef, supplierId, siteId, status, matchStatus',
      clientInvoices: 'id, code, invoiceDate, clientId, siteId, status',
      qualityInspections: 'id, code, inspectionDate, siteId, status',
      materialTests: 'id, code, siteId, materialId, assessment, status',
      ncrRecords: 'id, code, raisedDate, siteId, severity, status',
      safetyRecords: 'id, code, recordDate, recordType, siteId, riskLevel, status',
      siteDocuments: 'id, code, siteId, category, status, expiryDate',
      sitePhotos: 'id, code, photoDate, siteId, category',
      clientUpdates: 'id, code, updateDate, clientId, siteId, status',
      tasks: 'id, code, siteId, dueDate, priority, status',
      notifications: 'id, category, priority, siteId, read, createdAt',
      activityLogs: 'id, entityType, siteId, createdAt',
    });
  }
}

export const db = new PoeageCivilDatabase();

export async function nextRefNumber(
  prefix: string,
  includeYear = true,
  padding = 4,
): Promise<string> {
  return db.transaction('rw', db.numberSequences, async () => {
    const existing = await db.numberSequences.get(prefix);
    const val = existing ? existing.nextValue : 1;
    await db.numberSequences.put({
      prefix,
      nextValue: val + 1,
      includeYear,
      padding,
    });
    const year = new Date().getFullYear();
    const numStr = String(val).padStart(padding, '0');
    return includeYear ? `${prefix}-${year}-${numStr}` : `${prefix}-${numStr}`;
  });
}

export async function logActivity(params: {
  userName: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  referenceNumber?: string;
  siteId?: string;
  description: string;
}): Promise<void> {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await db.activityLogs.add({
    id,
    ...params,
    createdAt: new Date().toISOString(),
  });
}
