import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  AMCContract,
  Appointment,
  AppSettingsRecord,
  AttendanceRecord,
  BomItem,
  Branch,
  CommissioningRecord,
  Customer,
  CustomerPayment,
  CustomerSite,
  DocumentRecord,
  ElectricityAssessment,
  Employee,
  EnergyPerformanceRecord,
  EngineeringDocument,
  EquipmentAsset,
  Expense,
  GoodsReceipt,
  InstallationProject,
  InstallationTeam,
  InstalledSolarSystem,
  InventoryBalance,
  Invoice,
  Lead,
  LeadFollowUp,
  MaintenanceOccurrence,
  MaterialRequest,
  NotificationRecord,
  NumberSequence,
  PaymentMilestone,
  Product,
  ProjectTask,
  PurchaseOrder,
  PurchaseReturn,
  Quotation,
  RMARequest,
  SerializedEquipment,
  ServiceRequest,
  SiteSurvey,
  SolarSystemEstimate,
  StockAdjustment,
  StockMovement,
  StockTransfer,
  SubsidyApplication,
  Supplier,
  SupplierPayment,
  UtilityApplication,
  Warehouse,
  WarrantyRecord,
  WorkOrder,
} from '@/types/entities';

export const DB_SCHEMA_VERSION = 1;

export class PoeageSolarDatabase extends Dexie {
  branches!: Table<Branch, string>;
  warehouses!: Table<Warehouse, string>;
  employees!: Table<Employee, string>;
  installationTeams!: Table<InstallationTeam, string>;
  customers!: Table<Customer, string>;
  customerSites!: Table<CustomerSite, string>;
  leads!: Table<Lead, string>;
  leadFollowUps!: Table<LeadFollowUp, string>;
  electricityAssessments!: Table<ElectricityAssessment, string>;
  siteSurveys!: Table<SiteSurvey, string>;
  solarSystemEstimates!: Table<SolarSystemEstimate, string>;
  quotations!: Table<Quotation, string>;
  installationProjects!: Table<InstallationProject, string>;
  projectTasks!: Table<ProjectTask, string>;
  engineeringDocuments!: Table<EngineeringDocument, string>;
  bomItems!: Table<BomItem, string>;
  materialRequests!: Table<MaterialRequest, string>;
  appointments!: Table<Appointment, string>;
  utilityApplications!: Table<UtilityApplication, string>;
  subsidyApplications!: Table<SubsidyApplication, string>;
  commissioningRecords!: Table<CommissioningRecord, string>;
  products!: Table<Product, string>;
  inventoryBalances!: Table<InventoryBalance, string>;
  stockMovements!: Table<StockMovement, string>;
  serializedEquipment!: Table<SerializedEquipment, string>;
  stockTransfers!: Table<StockTransfer, string>;
  stockAdjustments!: Table<StockAdjustment, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  goodsReceipts!: Table<GoodsReceipt, string>;
  purchaseReturns!: Table<PurchaseReturn, string>;
  supplierPayments!: Table<SupplierPayment, string>;
  installedSolarSystems!: Table<InstalledSolarSystem, string>;
  equipmentAssets!: Table<EquipmentAsset, string>;
  energyPerformanceRecords!: Table<EnergyPerformanceRecord, string>;
  serviceRequests!: Table<ServiceRequest, string>;
  workOrders!: Table<WorkOrder, string>;
  amcContracts!: Table<AMCContract, string>;
  maintenanceOccurrences!: Table<MaintenanceOccurrence, string>;
  warrantyRecords!: Table<WarrantyRecord, string>;
  rmaRequests!: Table<RMARequest, string>;
  paymentMilestones!: Table<PaymentMilestone, string>;
  invoices!: Table<Invoice, string>;
  customerPayments!: Table<CustomerPayment, string>;
  expenses!: Table<Expense, string>;
  attendanceRecords!: Table<AttendanceRecord, string>;
  notifications!: Table<NotificationRecord, string>;
  documents!: Table<DocumentRecord, string>;
  activityLogs!: Table<ActivityLog, string>;
  numberSequences!: Table<NumberSequence, string>;
  settings!: Table<AppSettingsRecord, string>;

  constructor() {
    super('PoeageSolarFlowDB');
    this.version(DB_SCHEMA_VERSION).stores({
      branches: 'id, code, status',
      warehouses: 'id, code, branchId, status',
      employees: 'id, &refNumber, role, branchId, teamId, status',
      installationTeams: 'id, &refNumber, branchId, status',
      customers: 'id, &refNumber, category, branchId, city, status',
      customerSites: 'id, &refNumber, customerId, city, status',
      leads: 'id, &refNumber, status, branchId, assignedExecutiveId, followUpDate',
      leadFollowUps: 'id, leadId, customerId, assignedExecutiveId, followUpDate, status',
      electricityAssessments: 'id, &refNumber, customerId, siteId',
      siteSurveys: 'id, &refNumber, customerId, siteId, leadId, status',
      solarSystemEstimates: 'id, &refNumber, customerId, siteId, status',
      quotations: 'id, &refNumber, customerId, siteId, branchId, status',
      installationProjects: 'id, &refNumber, customerId, siteId, branchId, status, projectManagerId, assignedTeamId',
      projectTasks: 'id, projectId, assignedEmployeeId, status, dueDate',
      engineeringDocuments: 'id, projectId, category, status',
      bomItems: 'id, projectId, productId, category',
      materialRequests: 'id, &refNumber, projectId, warehouseId, status',
      appointments: 'id, customerId, projectId, teamId, date, status, type',
      utilityApplications: 'id, &refNumber, customerId, projectId, status',
      subsidyApplications: 'id, &refNumber, customerId, projectId, status',
      commissioningRecords: 'id, &refNumber, projectId, customerId, status',
      products: 'id, &sku, category, serialTracked, status',
      inventoryBalances: 'id, [productId+warehouseId], productId, warehouseId',
      stockMovements: 'id, productId, warehouseId, type, referenceId',
      serializedEquipment: 'id, &serialNumber, productId, warehouseId, status, installedSystemId, reservedProjectId',
      stockTransfers: 'id, &refNumber, sourceWarehouseId, destinationWarehouseId, status',
      stockAdjustments: 'id, &refNumber, warehouseId, productId, status',
      suppliers: 'id, name, city, status, isPreferred',
      purchaseOrders: 'id, &refNumber, supplierId, warehouseId, projectId, status',
      goodsReceipts: 'id, &refNumber, purchaseOrderId, supplierId, warehouseId, status',
      purchaseReturns: 'id, &refNumber, goodsReceiptId, supplierId, status',
      supplierPayments: 'id, &refNumber, supplierId, paymentDate',
      installedSolarSystems: 'id, &refNumber, customerId, siteId, projectId, amcStatus',
      equipmentAssets: 'id, &refNumber, serialNumber, installedSystemId, customerId, state',
      energyPerformanceRecords: 'id, &refNumber, installedSystemId, month, sourceLabel',
      serviceRequests: 'id, &refNumber, customerId, installedSystemId, status, priority',
      workOrders: 'id, &refNumber, serviceRequestId, projectId, customerId, status, scheduledDate',
      amcContracts: 'id, &refNumber, customerId, installedSystemId, status, expiryDate',
      maintenanceOccurrences: 'id, amcId, installedSystemId, customerId, scheduledDate, status',
      warrantyRecords: 'id, &refNumber, assetId, installedSystemId, serialNumber, status, expiryDate',
      rmaRequests: 'id, &refNumber, customerId, assetId, status',
      paymentMilestones: 'id, projectId, invoiceId, status',
      invoices: 'id, &refNumber, customerId, projectId, branchId, status, dueDate, invoiceDate',
      customerPayments: 'id, &refNumber, customerId, paymentDate',
      expenses: 'id, &refNumber, branchId, projectId, category, status, date',
      attendanceRecords: 'id, employeeId, date, status',
      notifications: 'id, &dedupeKey, category, priority, isRead',
      documents: 'id, category, referenceNumber',
      activityLogs: 'id, module, action, recordRef, createdAt',
      numberSequences: 'key',
      settings: 'id',
    });
  }
}

export const db = new PoeageSolarDatabase();
