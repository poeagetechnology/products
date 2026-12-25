export type ISODate = string; // YYYY-MM-DD
export type ISODateTime = string; // full ISO timestamp
export type Paise = number; // integer paise (1 INR = 100 paise)

export interface BaseEntity {
  id: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  archived?: boolean;
}

export interface ManufacturingPlant extends BaseEntity {
  code: string;
  name: string;
  city: string;
  state: string;
  managerName: string;
  operatingHoursPerDay: number;
  active: boolean;
}

export interface Department extends BaseEntity {
  code: string;
  name: string;
  plantId: string;
  headName: string;
  description: string;
}

export interface Warehouse extends BaseEntity {
  code: string;
  name: string;
  plantId: string;
  type: 'raw_material' | 'components' | 'wip' | 'quality_hold' | 'finished_goods' | 'tool_store' | 'subcontractor';
  locationLabel: string;
  active: boolean;
}

export interface ShiftTemplate extends BaseEntity {
  code: string;
  name: string;
  plantId: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  breakMinutes: number;
  availableMinutes: number;
  isOvernight: boolean;
  workingDays: string[];
}

export interface Employee extends BaseEntity {
  empCode: string;
  name: string;
  departmentId: string;
  designation: string;
  plantId: string;
  contactPlaceholder: string;
  email: string;
  joiningDate: ISODate;
  shiftId: string;
  skills: string[];
  experienceYears: number;
  hourlyCostPaise: Paise;
  managerName: string;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export interface AttendanceRecord extends BaseEntity {
  employeeId: string;
  date: ISODate;
  shiftId: string;
  checkIn?: string;
  checkOut?: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'Leave' | 'Holiday' | 'Weekly Off';
  workingHours: number;
  notes?: string;
}

export interface Customer extends BaseEntity {
  customerCode: string;
  companyName: string;
  contactPerson: string;
  phonePlaceholder: string;
  email: string;
  billingAddress: string;
  deliveryAddress: string;
  city: string;
  state: string;
  sampleTaxRef: string;
  industryCategory:
    | 'Automotive Component Company'
    | 'Industrial Equipment Company'
    | 'Engineering Contractor'
    | 'Electrical Equipment Company'
    | 'Manufacturing Distributor'
    | 'Construction Equipment Company'
    | 'Commercial Equipment Manufacturer'
    | 'Original Equipment Manufacturer'
    | 'General Industrial Customer';
  paymentTermsDays: number;
  creditLimitPaise: Paise;
  assignedExecutive: string;
  status: 'Active' | 'On Hold' | 'Archived';
  notes?: string;
}

export interface Lead extends BaseEntity {
  leadNumber: string;
  customerId?: string;
  companyName: string;
  contactPerson: string;
  contactPlaceholder: string;
  industryCategory: string;
  requiredProductName: string;
  productId?: string;
  estimatedQuantity: number;
  requestedDeliveryDate: ISODate;
  drawingRef?: string;
  materialNotes?: string;
  commercialNotes?: string;
  estimatedValuePaise: Paise;
  assignedExecutive: string;
  followUpDate: ISODate;
  status:
    | 'New'
    | 'Requirements Recorded'
    | 'Under Commercial Review'
    | 'Quotation Prepared'
    | 'Negotiation'
    | 'Won'
    | 'Lost'
    | 'On Hold';
  notes?: string;
}

export interface QuotationItem {
  id: string;
  productId: string;
  productName: string;
  productRevision: string;
  quantity: number;
  unitPricePaise: Paise;
  estMaterialCostPaise: Paise;
  estLabourCostPaise: Paise;
  estMachineCostPaise: Paise;
  estSubcontractCostPaise: Paise;
  discountPercent: number;
  taxPercent: number;
}

export interface Quotation extends BaseEntity {
  quotationNumber: string;
  customerId: string;
  leadId?: string;
  revision: number;
  quotationDate: ISODate;
  validUntil: ISODate;
  items: QuotationItem[];
  packagingChargesPaise: Paise;
  transportChargesPaise: Paise;
  subtotalPaise: Paise;
  discountPaise: Paise;
  taxPaise: Paise;
  totalPaise: Paise;
  estimatedDeliveryDays: number;
  commercialTerms: string;
  status: 'Draft' | 'Internal Review' | 'Issued' | 'Negotiation' | 'Approved' | 'Rejected' | 'Expired' | 'Converted';
  notes?: string;
}

export interface SalesOrderItem {
  id: string;
  productId: string;
  productName: string;
  productRevision: string;
  quantity: number;
  allocatedFgQty: number;
  producedQty: number;
  dispatchedQty: number;
  unitPricePaise: Paise;
  taxPercent: number;
  promisedDate: ISODate;
}

export interface SalesOrder extends BaseEntity {
  orderNumber: string;
  customerId: string;
  customerPoRef: string;
  quotationId?: string;
  orderDate: ISODate;
  promisedDeliveryDate: ISODate;
  plantId: string;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  items: SalesOrderItem[];
  subtotalPaise: Paise;
  taxPaise: Paise;
  totalPaise: Paise;
  commercialTerms: string;
  status:
    | 'Draft'
    | 'Confirmed'
    | 'Planning Pending'
    | 'Production Planned'
    | 'In Production'
    | 'Partially Fulfilled'
    | 'Ready for Dispatch'
    | 'Dispatched'
    | 'Completed'
    | 'Cancelled';
  notes?: string;
}

export interface Product extends BaseEntity {
  productCode: string;
  name: string;
  category:
    | 'Machined Components'
    | 'Fabricated Assemblies'
    | 'Industrial Equipment'
    | 'Shafts'
    | 'Housings'
    | 'Mounting Brackets'
    | 'Industrial Frames'
    | 'Flanges'
    | 'Mechanical Subassemblies'
    | 'Electrical Enclosures'
    | 'Pump Components'
    | 'Industrial Accessories';
  description: string;
  revision: string;
  drawingRef: string;
  uom: string;
  makePolicy: 'make_to_order' | 'make_to_stock' | 'configurable_assembly';
  defaultBomId?: string;
  defaultRoutingId?: string;
  leadTimeDays: number;
  trackingType: 'none' | 'lot' | 'serial';
  standardCostPaise: Paise;
  sellingPricePaise: Paise;
  qualityDocRequired: boolean;
  isSubassembly: boolean;
  active: boolean;
}

export interface Material extends BaseEntity {
  materialCode: string;
  name: string;
  category:
    | 'Metal Sheets'
    | 'Steel Plates'
    | 'Metal Bars'
    | 'Tubes and Pipes'
    | 'Purchased Components'
    | 'Bearings'
    | 'Fasteners'
    | 'Electrical Components'
    | 'Packaging Materials'
    | 'Workshop Consumables'
    | 'Subassembly Components'
    | 'Other Industrial Materials';
  specificationRef: string;
  uom: string;
  procurementUom: string;
  conversionFactor: number; // 1 procurementUom = conversionFactor * uom
  unitCostPaise: Paise;
  reorderLevel: number;
  safetyStock: number;
  leadTimeDays: number;
  preferredSupplierId?: string;
  lotTrackingRequired: boolean;
  incomingInspectionRequired: boolean;
  storageLocation: string;
  active: boolean;
}

export interface BOMLine {
  id: string;
  componentType: 'material' | 'product';
  componentId: string;
  componentCode: string;
  componentName: string;
  quantity: number;
  uom: string;
  allowancePercent: number; // configurable expected allowance
  operationSeq?: number;
  issueMethod: 'manual' | 'backflush';
  altRef?: string;
  unitCostPaise: Paise;
}

export interface BOMHeader extends BaseEntity {
  bomNumber: string;
  productId: string;
  productRevision: string;
  revision: string;
  baseQuantity: number;
  effectiveFrom: ISODate;
  effectiveTo?: ISODate;
  preparedBy: string;
  reviewedBy?: string;
  approvalStatus: 'Draft' | 'Under Review' | 'Approved' | 'Effective' | 'Superseded' | 'Archived';
  lines: BOMLine[];
  materialCostPaise: Paise;
  revisionReason?: string;
  notes?: string;
}

export interface RoutingOperation {
  id: string;
  sequence: number;
  name: string;
  category:
    | 'Material Preparation'
    | 'Cutting'
    | 'Machining'
    | 'Fabrication'
    | 'Assembly'
    | 'Surface Treatment'
    | 'Subcontract Processing'
    | 'Quality Inspection'
    | 'Packaging';
  workCentreId: string;
  machineCategory: string;
  plannedSetupMinutes: number;
  plannedProcessMinutesPerUnit: number;
  labourCount: number;
  inspectionCheckpoint: boolean;
  dependsOnSeq?: number;
  costRatePerHourPaise: Paise;
  docRef?: string;
}

export interface RoutingHeader extends BaseEntity {
  routingNumber: string;
  productId: string;
  productRevision: string;
  revision: string;
  effectiveFrom: ISODate;
  approvalStatus: 'Draft' | 'Under Review' | 'Approved' | 'Effective' | 'Superseded' | 'Archived';
  operations: RoutingOperation[];
  notes?: string;
}

export interface EngineeringDocument extends BaseEntity {
  docNumber: string;
  title: string;
  productId: string;
  productRevision: string;
  category:
    | 'Product Drawing Reference'
    | 'Material Specification'
    | 'Assembly Document'
    | 'Approved BOM'
    | 'Routing Document'
    | 'Quality Inspection Plan'
    | 'Customer Specification'
    | 'Engineering Change Record';
  revision: string;
  preparedBy: string;
  reviewedBy?: string;
  effectiveDate: ISODate;
  status: 'Draft' | 'Submitted' | 'Review Required' | 'Reviewed' | 'Approved Record' | 'Superseded' | 'Archived';
  fileName?: string;
  fileSize?: number;
  comments?: string;
}

export interface EngineeringChangeRequest extends BaseEntity {
  ecrNumber: string;
  productId: string;
  currentRevision: string;
  proposedRevision: string;
  relatedBomId?: string;
  relatedRoutingId?: string;
  changeReason: string;
  affectedOrderIds: string[];
  materialImpactNotes: string;
  customerDocRef?: string;
  requestedBy: string;
  reviewer?: string;
  status: 'Draft' | 'Submitted' | 'Impact Review' | 'Approval Pending' | 'Approved' | 'Rejected' | 'Implemented' | 'Closed';
  effectiveDate: ISODate;
  notes?: string;
}

export interface WorkCentre extends BaseEntity {
  code: string;
  name: string;
  plantId: string;
  departmentId: string;
  shiftHoursPerDay: number;
  plannedCapacityHoursPerDay: number;
  labourCapacity: number;
  hourlyCostPaise: Paise;
  supervisorName: string;
  status: 'Active' | 'Limited' | 'Maintenance' | 'Inactive';
}

export interface Machine extends BaseEntity {
  machineCode: string;
  name: string;
  category: string;
  brandPlaceholder: string;
  model: string;
  serialNumber: string;
  plantId: string;
  departmentId: string;
  workCentreId: string;
  commissioningDate: ISODate;
  shiftAvailabilityHours: number;
  hourlyCostPaise: Paise;
  docRef: string;
  maintenanceIntervalDays: number;
  recordedCondition: 'Good' | 'Fair' | 'Watch' | 'Needs Review';
  status:
    | 'Available'
    | 'Allocated'
    | 'Recorded In Production'
    | 'Planned Maintenance'
    | 'Breakdown Reported'
    | 'Under Review'
    | 'Retired';
  statusSource: 'manual' | 'schedule';
}

export interface ProductionPlan extends BaseEntity {
  planNumber: string;
  productId: string;
  demandSourceType: 'sales_order' | 'stock_replenishment' | 'internal' | 'subassembly' | 'rework';
  demandSourceRef: string;
  salesOrderId?: string;
  requiredQty: number;
  availableFgStock: number;
  reservedFgStock: number;
  netRequirementQty: number;
  requiredDate: ISODate;
  proposedStartDate: ISODate;
  leadTimeDays: number;
  plantId: string;
  status: 'Draft' | 'Approved' | 'Converted' | 'Cancelled';
}

export interface MRPRun extends BaseEntity {
  runNumber: string;
  plantId: string;
  horizonStart: ISODate;
  horizonEnd: ISODate;
  runBy: string;
  totalShortages: number;
  totalPurchaseRecommendations: number;
  totalProductionRecommendations: number;
  exceptionsCount: number;
  notes?: string;
}

export interface MRPRecommendation extends BaseEntity {
  runId: string;
  type: 'purchase' | 'production' | 'exception';
  itemType: 'material' | 'product';
  itemId: string;
  itemCode: string;
  itemName: string;
  uom: string;
  grossRequirement: number;
  availableStock: number;
  scheduledReceipts: number;
  safetyStock: number;
  netRequirement: number;
  suggestedQty: number;
  requiredByDate: ISODate;
  sourceOrderRef: string;
  dedupKey: string;
  status: 'Pending' | 'Accepted' | 'PR Created' | 'PO Created' | 'Production Created' | 'Ignored';
  ignoreReason?: string;
  exceptionMessage?: string;
}

export interface ProductionOrder extends BaseEntity {
  orderNumber: string;
  productId: string;
  productRevision: string;
  bomId: string;
  bomRevisionSnapshot: string;
  bomLinesSnapshot: BOMLine[];
  routingId: string;
  routingRevisionSnapshot: string;
  routingOpsSnapshot: RoutingOperation[];
  salesOrderId?: string;
  demandSourceRef?: string;
  plannedQty: number;
  releasedQty: number;
  completedQty: number;
  acceptedQty: number;
  reworkQty: number;
  rejectedQty: number;
  holdQty: number;
  fgrReceivedQty: number;
  plantId: string;
  supervisorName: string;
  plannedStartDate: ISODate;
  targetCompletionDate: ISODate;
  actualCompletionDate?: ISODate;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  batchNumber?: string;
  status:
    | 'Draft'
    | 'Planned'
    | 'Released'
    | 'Material Pending'
    | 'Scheduled'
    | 'In Progress'
    | 'Quality Hold'
    | 'Partially Completed'
    | 'Completed'
    | 'Closed'
    | 'Cancelled';
  plannedCostPaise: Paise;
  actualMaterialCostPaise: Paise;
  actualLabourCostPaise: Paise;
  actualMachineCostPaise: Paise;
  actualSubcontractCostPaise: Paise;
  actualOverheadCostPaise: Paise;
  actualReworkCostPaise: Paise;
  actualScrapCostPaise: Paise;
  notes?: string;
}

export interface ShopFloorJobCard extends BaseEntity {
  jobCardNumber: string;
  productionOrderId: string;
  operationSeq: number;
  operationName: string;
  productId: string;
  workCentreId: string;
  machineId?: string;
  assignedEmployeeId?: string;
  shiftId: string;
  plannedQty: number;
  inputQty: number;
  acceptedQty: number;
  reworkQty: number;
  rejectedQty: number;
  holdQty: number;
  plannedStart: ISODateTime;
  plannedFinish: ISODateTime;
  recordedStart?: ISODateTime;
  recordedFinish?: ISODateTime;
  plannedHours: number;
  recordedHours: number;
  status:
    | 'Pending'
    | 'Ready'
    | 'Assigned'
    | 'Scheduled'
    | 'In Progress'
    | 'Paused'
    | 'Awaiting Material'
    | 'Quality Hold'
    | 'Completed'
    | 'Cancelled';
  notes?: string;
}

export interface InventoryBalance extends BaseEntity {
  itemType: 'material' | 'product';
  itemId: string;
  itemCode: string;
  itemName: string;
  category: string;
  uom: string;
  warehouseId: string;
  lotOrBatch: string;
  onHandQty: number;
  reservedQty: number;
  qualityHoldQty: number;
  inTransitQty: number;
  avgUnitCostPaise: Paise;
  reorderLevel: number;
}

export interface StockMovement extends BaseEntity {
  movementNumber: string;
  movementType:
    | 'opening'
    | 'grn'
    | 'purchase_return'
    | 'reservation'
    | 'reservation_release'
    | 'material_issue'
    | 'material_consume'
    | 'material_return'
    | 'transfer_out'
    | 'transfer_in'
    | 'adjustment'
    | 'fg_receipt'
    | 'dispatch'
    | 'subcontract_out'
    | 'subcontract_in'
    | 'scrap';
  itemType: 'material' | 'product';
  itemId: string;
  itemCode: string;
  itemName: string;
  warehouseId: string;
  lotOrBatch: string;
  qtyDelta: number; // + or -
  unitCostPaise: Paise;
  referenceType: string;
  referenceId: string;
  referenceNumber: string;
  performedBy: string;
  notes?: string;
}

export interface MaterialReservation extends BaseEntity {
  reservationNumber: string;
  sourceType: 'production_order' | 'sales_order';
  sourceId: string;
  sourceNumber: string;
  itemType: 'material' | 'product';
  itemId: string;
  itemName: string;
  warehouseId: string;
  lotOrBatch: string;
  requiredQty: number;
  reservedQty: number;
  consumedQty: number;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  status: 'Active' | 'Partially Consumed' | 'Consumed' | 'Released';
}

export interface MaterialRequest extends BaseEntity {
  requestNumber: string;
  productionOrderId: string;
  jobCardId?: string;
  warehouseId: string;
  materialId: string;
  materialName: string;
  requiredQty: number;
  issuedQty: number;
  requiredDate: ISODate;
  requestedBy: string;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Partially Issued' | 'Issued' | 'Cancelled';
  notes?: string;
}

export interface MaterialIssue extends BaseEntity {
  issueNumber: string;
  type: 'issue' | 'return';
  requestId?: string;
  productionOrderId: string;
  warehouseId: string;
  materialId: string;
  materialName: string;
  lotOrBatch: string;
  quantity: number;
  unitCostPaise: Paise;
  issueDate: ISODate;
  condition?: 'Good' | 'Damaged' | 'Unused';
  notes?: string;
}

export interface StockTransfer extends BaseEntity {
  transferNumber: string;
  itemType: 'material' | 'product';
  itemId: string;
  itemName: string;
  lotOrBatch: string;
  sourceWarehouseId: string;
  destWarehouseId: string;
  quantity: number;
  transferDate: ISODate;
  status: 'Draft' | 'In Transit' | 'Received' | 'Cancelled';
  notes?: string;
}

export interface StockAdjustment extends BaseEntity {
  adjustmentNumber: string;
  itemType: 'material' | 'product';
  itemId: string;
  itemName: string;
  warehouseId: string;
  lotOrBatch: string;
  qtyDelta: number;
  reason: 'Physical Discrepancy' | 'Opening Correction' | 'Approved Write-off' | 'Recorded Damage' | 'Quantity Correction';
  approvedBy?: string;
  status: 'Pending Approval' | 'Posted' | 'Reversed';
  notes?: string;
}

export interface BatchRecord extends BaseEntity {
  batchNumber: string;
  batchType: 'raw_material' | 'subassembly' | 'finished_goods';
  itemType: 'material' | 'product';
  itemId: string;
  itemCode: string;
  itemName: string;
  supplierLotRef?: string;
  sourceRefType: 'grn' | 'production_order';
  sourceRefId: string;
  sourceRefNumber: string;
  parentBatches: string[]; // consumed lot/batch numbers
  quantity: number;
  qualityStatus: 'Pending' | 'Accepted' | 'Quality Hold' | 'Rejected';
  serialNumbers?: string[];
  manufacturedDate: ISODate;
}

export interface QualityInspection extends BaseEntity {
  inspectionNumber: string;
  type: 'incoming' | 'in_process' | 'final';
  referenceType: 'grn' | 'job_card' | 'production_order';
  referenceId: string;
  referenceNumber: string;
  itemType: 'material' | 'product';
  itemId: string;
  itemName: string;
  batchNumber: string;
  supplierOrOrderRef: string;
  receivedOrInputQty: number;
  sampleQty: number;
  acceptedQty: number;
  heldQty: number;
  reworkQty: number;
  rejectedQty: number;
  inspectorName: string;
  inspectionDate: ISODate;
  characteristics: { name: string; targetRef: string; observed: string; pass: boolean }[];
  disposition: 'Accepted' | 'Quality Hold' | 'Rejected' | 'Review Required';
  notes?: string;
}

export interface NonConformanceReport extends BaseEntity {
  ncrNumber: string;
  inspectionId?: string;
  itemType: 'material' | 'product';
  itemId: string;
  itemName: string;
  batchNumber: string;
  sourceRef: string;
  recordedIssue: string;
  affectedQty: number;
  severity: 'Minor' | 'Major' | 'Critical';
  tempDisposition: 'Quarantine' | 'Review' | 'Return Hold';
  finalDisposition?: 'Rework Approved' | 'Scrap Approved' | 'Supplier Return Approved' | 'Concession Release';
  assignedReviewer: string;
  dueDate: ISODate;
  status: 'Open' | 'Under Review' | 'Disposition Pending' | 'Rework Approved' | 'Scrap Approved' | 'Supplier Return Approved' | 'Resolved' | 'Closed';
  notes?: string;
}

export interface CorrectiveAction extends BaseEntity {
  capaNumber: string;
  ncrId: string;
  ncrNumber: string;
  recordedIssue: string;
  recordedCause: string;
  assignedOwner: string;
  proposedAction: string;
  dueDate: ISODate;
  evidenceRef?: string;
  reviewResult?: string;
  closureDate?: ISODate;
  status: 'Open' | 'Investigation Recorded' | 'Action Planned' | 'In Progress' | 'Verification Pending' | 'Closed';
}

export interface ReworkOrder extends BaseEntity {
  reworkNumber: string;
  productionOrderId: string;
  jobCardId?: string;
  ncrId?: string;
  batchNumber: string;
  reworkQty: number;
  recoveredQty: number;
  scrappedQty: number;
  workCentreId: string;
  plannedDate: ISODate;
  estimatedCostPaise: Paise;
  actualCostPaise: Paise;
  status: 'Planned' | 'In Progress' | 'Completed' | 'Closed';
  notes?: string;
}

export interface ScrapRecord extends BaseEntity {
  scrapNumber: string;
  scrapCategory: 'Raw Material Scrap' | 'WIP Rejection' | 'Finished Product Rejection' | 'Recoverable Material';
  productionOrderId?: string;
  operationName?: string;
  itemType: 'material' | 'product';
  itemId: string;
  itemName: string;
  batchNumber: string;
  quantity: number;
  uom: string;
  reason: string;
  estimatedCostPaise: Paise;
  approvalStatus: 'Pending' | 'Approved' | 'Posted';
  disposalRef?: string;
  notes?: string;
}

export interface FinishedGoodsReceipt extends BaseEntity {
  fgrNumber: string;
  productionOrderId: string;
  productId: string;
  productRevision: string;
  batchNumber: string;
  serialNumbers: string[];
  receivedQty: number;
  acceptedQty: number;
  holdQty: number;
  rejectedQty: number;
  warehouseId: string;
  receiptDate: ISODate;
  allocatedUnitCostPaise: Paise;
  totalCostPaise: Paise;
  finalInspectionId?: string;
  notes?: string;
}

export interface Supplier extends BaseEntity {
  supplierCode: string;
  name: string;
  category:
    | 'Raw Material Supplier'
    | 'Industrial Component Supplier'
    | 'Consumables Supplier'
    | 'Tool Supplier'
    | 'Equipment Supplier'
    | 'Packaging Supplier'
    | 'Subcontractor';
  contactPerson: string;
  phonePlaceholder: string;
  email: string;
  address: string;
  city: string;
  state: string;
  sampleTaxRef: string;
  paymentTermsDays: number;
  leadTimeDays: number;
  preferred: boolean;
  rating: number;
  status: 'Active' | 'On Hold' | 'Archived';
  notes?: string;
}

export interface PurchaseRequest extends BaseEntity {
  prNumber: string;
  materialId: string;
  materialName: string;
  quantity: number;
  uom: string;
  requiredDate: ISODate;
  sourceDemand: string;
  plantId: string;
  preferredSupplierId?: string;
  estimatedUnitCostPaise: Paise;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  requestedBy: string;
  status: 'Draft' | 'Submitted' | 'Review Pending' | 'Approved' | 'Partially Ordered' | 'Ordered' | 'Rejected' | 'Cancelled';
  dedupKey?: string;
  notes?: string;
}

export interface PurchaseOrderItem {
  id: string;
  materialId: string;
  materialName: string;
  uom: string;
  quantity: number;
  receivedQty: number;
  unitCostPaise: Paise;
  discountPercent: number;
  taxPercent: number;
}

export interface PurchaseOrder extends BaseEntity {
  poNumber: string;
  supplierId: string;
  warehouseId: string;
  purchaseRequestId?: string;
  orderDate: ISODate;
  expectedDeliveryDate: ISODate;
  items: PurchaseOrderItem[];
  transportChargesPaise: Paise;
  subtotalPaise: Paise;
  taxPaise: Paise;
  totalPaise: Paise;
  paymentTermsDays: number;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered' | 'Partially Received' | 'Fully Received' | 'Cancelled';
  notes?: string;
}

export interface GoodsReceipt extends BaseEntity {
  grnNumber: string;
  purchaseOrderId: string;
  supplierId: string;
  warehouseId: string;
  receiptDate: ISODate;
  materialId: string;
  materialName: string;
  orderedQty: number;
  previouslyReceivedQty: number;
  receivedQty: number;
  acceptedQty: number;
  lotNumber: string;
  unitCostPaise: Paise;
  totalCostPaise: Paise;
  inspectionRequired: boolean;
  inspectionStatus: 'Not Required' | 'Pending' | 'Accepted' | 'Quality Hold' | 'Rejected';
  notes?: string;
}

export interface PurchaseReturn extends BaseEntity {
  returnNumber: string;
  goodsReceiptId: string;
  supplierId: string;
  materialId: string;
  materialName: string;
  lotNumber: string;
  returnQty: number;
  reason: string;
  creditAmountPaise: Paise;
  status: 'Draft' | 'Approved' | 'Posted';
  returnDate: ISODate;
}

export interface SupplierPayment extends BaseEntity {
  paymentNumber: string;
  supplierId: string;
  paymentDate: ISODate;
  amountPaise: Paise;
  allocatedPoId?: string;
  method: 'Bank Transfer (Demo)' | 'Cheque (Demo)' | 'UPI (Demo)' | 'Cash (Demo)';
  refPlaceholder: string;
  status: 'Posted' | 'Reversed';
  notes?: string;
}

export interface JobWorkOrder extends BaseEntity {
  jwNumber: string;
  subcontractorId: string;
  productionOrderId?: string;
  operationName: string;
  category:
    | 'External Machining'
    | 'Surface Finishing'
    | 'Component Processing'
    | 'Fabrication Service'
    | 'Heat Treatment Documentation'
    | 'External Assembly';
  materialSentName: string;
  materialSentId?: string;
  sentQty: number;
  returnedUnusedQty: number;
  receivedOutputQty: number;
  recordedLossQty: number;
  lotNumber: string;
  sentDate: ISODate;
  expectedReturnDate: ISODate;
  serviceCostPaise: Paise;
  qualityRef?: string;
  status: 'Draft' | 'Approved' | 'Material Issued' | 'In Process' | 'Partially Received' | 'Received' | 'Quality Hold' | 'Closed' | 'Cancelled';
  notes?: string;
}

export interface MaintenancePlan extends BaseEntity {
  planCode: string;
  machineId: string;
  category:
    | 'Preventive Maintenance'
    | 'Corrective Maintenance'
    | 'Breakdown Follow-up'
    | 'Professional Inspection Record'
    | 'Tooling Review'
    | 'Scheduled Component Replacement';
  manufacturerRef: string;
  lastServiceDate: ISODate;
  intervalDays: number;
  nextReviewDate: ISODate;
  assignedTechnician: string;
  plannedDowntimeHours: number;
  checklist: string[];
  notes?: string;
}

export interface BreakdownRecord extends BaseEntity {
  breakdownNumber: string;
  machineId: string;
  workCentreId: string;
  reportedAt: ISODateTime;
  concernSummary: string;
  affectedOrderIds: string[];
  downtimeStart: ISODateTime;
  downtimeHours: number;
  assignedTechnician: string;
  priority: 'Low' | 'Normal' | 'High' | 'Critical';
  estimatedRestoreDate: ISODate;
  status: 'Reported' | 'Under Review' | 'Maintenance Assigned' | 'Awaiting Parts' | 'Under Maintenance' | 'Review Pending' | 'Recorded Restored' | 'Closed';
  observations?: string;
}

export interface MaintenanceWorkOrder extends BaseEntity {
  mwoNumber: string;
  sourceType: 'plan' | 'breakdown';
  sourceId: string;
  machineId: string;
  assignedTechnician: string;
  scheduledStart: ISODate;
  scheduledFinish: ISODate;
  actualStart?: ISODate;
  actualCompletion?: ISODate;
  workScope: string;
  sparePartsUsed: string;
  maintenanceCostPaise: Paise;
  reviewNotes?: string;
  status: 'Planned' | 'Assigned' | 'In Progress' | 'Completed' | 'Closed';
}

export interface ToolAsset extends BaseEntity {
  toolCode: string;
  name: string;
  category:
    | 'General Workshop Tools'
    | 'Fixtures'
    | 'Jigs'
    | 'Dies'
    | 'Moulds'
    | 'Inspection Instruments'
    | 'Cutting Tool Inventory'
    | 'Assembly Tools';
  serialRef: string;
  workCentreId: string;
  storageLocation: string;
  condition: 'Good' | 'Fair' | 'Worn' | 'Under Review';
  lastIssueDate?: ISODate;
  assignedEmployee?: string;
  reviewDueDate: ISODate;
  calibrationRequired: boolean;
  status: 'Available' | 'Issued' | 'Maintenance' | 'Retired';
}

export interface CalibrationRecord extends BaseEntity {
  calNumber: string;
  toolId: string;
  instrumentName: string;
  instrumentCategory: string;
  calibrationDate: ISODate;
  nextReviewDate: ISODate;
  externalProvider: string;
  docRef: string;
  recordedResult: string;
  reviewer: string;
  status: 'Current Record' | 'Expiring Soon' | 'Review Due' | 'Overdue' | 'Under Review' | 'Retired';
  notes?: string;
}

export interface DispatchSchedule extends BaseEntity {
  dispatchNumber: string;
  salesOrderId: string;
  customerId: string;
  productId: string;
  requiredQty: number;
  allocatedQty: number;
  batchNumber: string;
  scheduledDate: ISODate;
  transportRef: string;
  coordinator: string;
  status: 'Planned' | 'Awaiting Production' | 'Awaiting Quality Release' | 'Ready' | 'Partially Dispatched' | 'Dispatched' | 'Cancelled';
}

export interface DeliveryChallan extends BaseEntity {
  challanNumber: string;
  salesOrderId: string;
  customerId: string;
  deliveryAddress: string;
  dispatchDate: ISODate;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    batchNumber: string;
    serialNumbers?: string[];
    unitCogsPaise: Paise;
  }[];
  totalCogsPaise: Paise;
  packagingInfo: string;
  transportRef: string;
  status: 'Draft' | 'Posted' | 'Cancelled';
  notes?: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  productId?: string;
  quantity: number;
  unitPricePaise: Paise;
  discountPercent: number;
  taxPercent: number;
  cogsPaise: Paise;
}

export interface Invoice extends BaseEntity {
  invoiceNumber: string;
  customerId: string;
  salesOrderId?: string;
  challanId?: string;
  invoiceType: 'Product Sale' | 'Job Work Service' | 'Custom Fabrication' | 'Spare Parts';
  invoiceDate: ISODate;
  dueDate: ISODate;
  items: InvoiceItem[];
  subtotalPaise: Paise;
  discountPaise: Paise;
  taxPaise: Paise;
  roundOffPaise: Paise;
  totalPaise: Paise;
  paidPaise: Paise;
  creditPaise: Paise;
  totalCogsPaise: Paise;
  status: 'Draft' | 'Issued' | 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Voided';
  paymentTermsDays: number;
  notes?: string;
}

export interface CustomerPayment extends BaseEntity {
  paymentNumber: string;
  customerId: string;
  paymentDate: ISODate;
  amountPaise: Paise;
  allocatedInvoiceId?: string;
  method: 'Bank Transfer (Demo)' | 'NEFT/RTGS (Demo)' | 'Cheque (Demo)' | 'UPI (Demo)';
  refPlaceholder: string;
  isAdvance: boolean;
  status: 'Posted' | 'Reversed';
  notes?: string;
}

export interface Expense extends BaseEntity {
  expenseNumber: string;
  date: ISODate;
  category:
    | 'Factory Utilities'
    | 'Labour Expenses'
    | 'Machine Maintenance'
    | 'Equipment Rental'
    | 'Transportation'
    | 'Packaging'
    | 'Workshop Expenses'
    | 'Tooling Expenses'
    | 'Administration'
    | 'Employee Reimbursements'
    | 'Marketing'
    | 'General Overheads';
  isDirectProductionCost: boolean;
  amountPaise: Paise;
  plantId: string;
  departmentId?: string;
  productionOrderId?: string;
  machineId?: string;
  paymentMethod: string;
  approvalStatus: 'Draft' | 'Approved' | 'Posted';
  notes?: string;
}

export interface LabourAllocation extends BaseEntity {
  productionOrderId: string;
  jobCardId: string;
  employeeId: string;
  shiftId: string;
  plannedHours: number;
  recordedHours: number;
  hourlyCostRatePaise: Paise;
  date: ISODate;
  status: 'Assigned' | 'Active' | 'Completed';
}

export interface AppDocument extends BaseEntity {
  docNumber: string;
  title: string;
  category: string;
  relatedRef: string;
  date: ISODate;
  format: 'PDF' | 'XLSX' | 'CSV' | 'REF';
  notes?: string;
}

export interface AppNotification extends BaseEntity {
  type: 'info' | 'warning' | 'critical' | 'quality' | 'maintenance' | 'finance';
  title: string;
  message: string;
  linkPath: string;
  dedupKey: string;
  read: boolean;
  dismissed: boolean;
}

export interface ActivityLog extends BaseEntity {
  actorName: string;
  actorRole: string;
  actionType: 'create' | 'update' | 'approve' | 'post' | 'release' | 'inspect' | 'reverse' | 'export' | 'backup' | 'reset' | 'settings';
  module: string;
  recordRef: string;
  description: string;
}

export interface NumberSequence {
  prefix: string;
  label: string;
  nextValue: number;
  padLength: number;
}

export interface ApplicationSettings {
  id: string; // 'default'
  businessName: string;
  address: string;
  phonePlaceholder: string;
  email: string;
  sampleTaxRef: string;
  defaultCurrency: 'INR';
  defaultTaxPercent: number;
  defaultOverheadPercent: number;
  defaultPaymentTermsDays: number;
  mrpHorizonDays: number;
  dateFormat: string;
  timezone: string;
  updatedAt: ISODateTime;
}
