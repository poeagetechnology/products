import type { UserRole } from '@/config/roles';

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  isArchived?: boolean;
}

export type SolarSystemCategory =
  | 'Grid-Connected Rooftop Solar'
  | 'Off-Grid Solar'
  | 'Hybrid Solar'
  | 'Residential Solar'
  | 'Commercial Solar'
  | 'Industrial Solar'
  | 'Ground-Mounted Solar'
  | 'Solar System Expansion'
  | 'Equipment Replacement';

export type CustomerCategory =
  | 'Residential Homeowner'
  | 'Apartment Association'
  | 'Retail Business'
  | 'Commercial Office'
  | 'Industrial Facility'
  | 'Educational Institution'
  | 'Hospital'
  | 'Warehouse'
  | 'Agricultural Business'
  | 'Hospitality Business';

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Assessment Pending'
  | 'Site Survey Required'
  | 'Proposal Prepared'
  | 'Negotiation'
  | 'Won'
  | 'Lost'
  | 'On Hold';

export type ProjectStatus =
  | 'Approved'
  | 'Initial Planning'
  | 'Documentation Review'
  | 'Material Planning'
  | 'Procurement Pending'
  | 'Ready for Scheduling'
  | 'Scheduled'
  | 'Installation In Progress'
  | 'Verification Pending'
  | 'Handover Pending'
  | 'Completed'
  | 'On Hold'
  | 'Cancelled';

export type QuotationStatus =
  | 'Draft'
  | 'Under Review'
  | 'Issued'
  | 'Negotiation'
  | 'Approved'
  | 'Rejected'
  | 'Expired'
  | 'Converted';

export type InvoiceStatus =
  | 'Draft'
  | 'Issued'
  | 'Unpaid'
  | 'Partially Paid'
  | 'Paid'
  | 'Overdue'
  | 'Voided';

export type SerialStatus =
  | 'In Stock'
  | 'Reserved'
  | 'Issued'
  | 'Installed'
  | 'Under Service'
  | 'Replacement Pending'
  | 'Returned'
  | 'Returned to Supplier'
  | 'Retired';

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  city: string;
  managerName: string;
  workingHours: string;
  status: 'Active' | 'Inactive';
}

export interface Warehouse extends BaseEntity {
  code: string;
  name: string;
  branchId: string;
  city: string;
  status: 'Active' | 'Inactive';
}

export interface Employee extends BaseEntity {
  refNumber: string;
  name: string;
  phoneMasked: string;
  email: string;
  department: string;
  designation:
    | 'Sales Executive'
    | 'Solar Engineer'
    | 'Project Manager'
    | 'Installation Supervisor'
    | 'Installation Technician'
    | 'Service Technician'
    | 'Inventory Executive'
    | 'Purchase Executive'
    | 'Accountant'
    | 'Administrator';
  role: UserRole;
  branchId: string;
  teamId?: string;
  joiningDate: string;
  skills: string[];
  experienceYears: number;
  workingHours: string;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export interface InstallationTeam extends BaseEntity {
  refNumber: string;
  name: string;
  branchId: string;
  leaderId: string;
  memberIds: string[];
  specializations: string[];
  workingDays: string[];
  workingHours: string;
  maxParallelProjects: number;
  availability: 'Available' | 'Busy' | 'On Leave';
  notes?: string;
  status: 'Active' | 'Inactive';
}

export interface Customer extends BaseEntity {
  refNumber: string;
  name: string;
  companyName?: string;
  contactPerson: string;
  phoneMasked: string;
  email: string;
  billingAddress: string;
  city: string;
  state: string;
  postalCode: string;
  category: CustomerCategory;
  taxReference?: string;
  paymentTermsDays: number;
  assignedExecutiveId?: string;
  branchId: string;
  notes?: string;
  status: 'Active' | 'Archived';
}

export interface CustomerSite extends BaseEntity {
  refNumber: string;
  customerId: string;
  siteName: string;
  propertyCategory:
    | 'Residential Rooftop'
    | 'Commercial Rooftop'
    | 'Industrial Rooftop'
    | 'Ground-Mounted Project'
    | 'Institutional Property'
    | 'Agricultural Property';
  address: string;
  city: string;
  siteContact: string;
  buildingType: string;
  roofType: string;
  availableAreaSqFt: number;
  areaCount: number;
  preferredWorkHours: string;
  existingSolarKw: number;
  utilityRefMasked: string;
  authorizationNotes?: string;
  status: 'Active' | 'Inactive';
}

export interface Lead extends BaseEntity {
  refNumber: string;
  customerName: string;
  companyName?: string;
  phoneMasked: string;
  email: string;
  city: string;
  branchId: string;
  propertyType: string;
  customerCategory: CustomerCategory;
  connectionCategory: string;
  monthlyConsumptionKwh: number;
  monthlyExpensePaise: number;
  preferredSystemType: SolarSystemCategory;
  estimatedBudgetPaise: number;
  estimatedValuePaise: number;
  reportedRoofAreaSqFt: number;
  preferredPeriod: string;
  source:
    | 'Customer referral'
    | 'Direct enquiry'
    | 'Website enquiry'
    | 'Showroom visit'
    | 'Social media'
    | 'Local advertisement'
    | 'Dealer referral'
    | 'Commercial enquiry';
  assignedExecutiveId?: string;
  followUpDate: string;
  status: LeadStatus;
  notes?: string;
  convertedCustomerId?: string;
  convertedSiteId?: string;
}

export interface LeadFollowUp extends BaseEntity {
  leadId?: string;
  customerId?: string;
  assignedExecutiveId: string;
  followUpDate: string;
  purpose: string;
  contactMethod: 'Phone Call (Demo)' | 'Site Visit' | 'Email (Demo)' | 'In-Person Meeting' | 'Video Call (Demo)';
  previousSummary: string;
  nextAction: string;
  outcome?: string;
  status: 'Upcoming' | 'Overdue' | 'Completed' | 'Rescheduled' | 'Cancelled';
}

export interface ElectricityAssessment extends BaseEntity {
  refNumber: string;
  customerId: string;
  siteId: string;
  assessmentPeriod: string;
  variableRatePaise: number;
  fixedChargesPaise: number;
  existingSolarKw: number;
  usagePattern: string;
  totalConsumptionKwh: number;
  avgMonthlyConsumptionKwh: number;
  peakConsumptionKwh: number;
  lowestConsumptionKwh: number;
  totalExpensePaise: number;
  monthlyRecords: { month: string; kwh: number; expensePaise: number }[];
  notes?: string;
}

export interface SiteSurvey extends BaseEntity {
  refNumber: string;
  customerId: string;
  siteId: string;
  leadId?: string;
  surveyDate: string;
  assignedEngineerId?: string;
  statedRequirement: string;
  roofCategory: string;
  availableAreaSqFt: number;
  shadingObservations: string;
  electricalSystemSummary: string;
  utilityConnectionCategory: string;
  existingEquipmentInfo?: string;
  accessConsiderations: string;
  customerAuthorized: boolean;
  reviewRequired: boolean;
  estimatedDurationDays: number;
  generalObservations: string;
  status: 'Requested' | 'Scheduled' | 'In Progress' | 'Submitted for Review' | 'Reviewed' | 'Completed' | 'Cancelled';
}

export interface SolarSystemEstimate extends BaseEntity {
  refNumber: string;
  customerId: string;
  siteId: string;
  surveyId?: string;
  systemCategory: SolarSystemCategory;
  targetDescription: string;
  budgetReferencePaise: number;
  // Equipment
  moduleProductId: string;
  moduleName: string;
  moduleWattage: number;
  moduleQty: number;
  inverterProductId: string;
  inverterName: string;
  inverterAcKw: number;
  inverterQty: number;
  batteryProductId?: string;
  batteryName?: string;
  batteryNominalKwh?: number;
  batteryQty?: number;
  mountingCategory: string;
  // Assumptions
  sunHoursPerDay: number;
  performanceFactor: number;
  operatingDaysPerMonth: number;
  operatingDaysPerYear: number;
  selfConsumptionPct: number;
  exportPct: number;
  variableRatePaise: number;
  exportCreditPaise: number;
  // Calculated capacities & energy (illustrative)
  dcCapacityKwp: number;
  acCapacityKw: number;
  dailyGenerationKwh: number;
  monthlyGenerationKwh: number;
  annualGenerationKwh: number;
  annualSelfConsumedKwh: number;
  annualExportedKwh: number;
  annualBillReductionPaise: number;
  annualExportCreditPaise: number;
  annualTotalBenefitPaise: number;
  simplePaybackYears: number | null;
  // Costs
  equipmentCostPaise: number;
  labourCostPaise: number;
  installationChargesPaise: number;
  transportCostPaise: number;
  documentationChargesPaise: number;
  maintenancePackagePaise: number;
  discountPaise: number;
  demoTaxPct: number;
  taxPaise: number;
  totalEstimatedCostPaise: number;
  disclaimerAcknowledged: boolean;
  status: 'Draft' | 'Completed' | 'Converted';
}

export interface QuotationItem {
  id: string;
  productId?: string;
  description: string;
  sku: string;
  quantity: number;
  unit: string;
  unitPricePaise: number;
  discountPaise: number;
  taxPct: number;
  lineTotalPaise: number;
}

export interface Quotation extends BaseEntity {
  refNumber: string;
  revision: number;
  customerId: string;
  siteId: string;
  leadId?: string;
  surveyId?: string;
  estimateId?: string;
  branchId: string;
  proposalDate: string;
  validUntilDate: string;
  salesExecutiveId?: string;
  systemCategory: SolarSystemCategory;
  proposedDcKwp: number;
  proposedAcKw: number;
  estimatedDurationDays: number;
  items: QuotationItem[];
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  totalPaise: number;
  commercialTerms: string;
  scopeOfWork: string;
  exclusions: string;
  warrantyTerms: string;
  status: QuotationStatus;
}

export interface ProjectMilestone {
  id: string;
  name: string;
  weight: number;
  status: 'Pending' | 'In Progress' | 'Completed';
  dueDate: string;
  completedDate?: string;
}

export interface InstallationProject extends BaseEntity {
  refNumber: string;
  name: string;
  customerId: string;
  siteId: string;
  quotationId?: string;
  branchId: string;
  systemCategory: SolarSystemCategory;
  plannedDcKwp: number;
  plannedAcKw: number;
  projectManagerId?: string;
  assignedEngineerId?: string;
  assignedTeamId?: string;
  plannedStartDate: string;
  targetCompletionDate: string;
  scheduledInstallDate?: string;
  actualCompletionDate?: string;
  contractValuePaise: number;
  estimatedMaterialCostPaise: number;
  estimatedLabourCostPaise: number;
  estimatedOtherCostPaise: number;
  materialReadiness: 'Not Ready' | 'Partial' | 'Ready';
  documentationReadiness: 'Pending' | 'In Review' | 'Ready';
  progressPct: number;
  status: ProjectStatus;
  milestones: ProjectMilestone[];
  scope?: string;
  notes?: string;
}

export interface ProjectTask extends BaseEntity {
  projectId: string;
  milestoneId?: string;
  title: string;
  assignedEmployeeId?: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  startDate: string;
  dueDate: string;
  completedDate?: string;
  dependsOnTaskId?: string;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Blocked';
  notes?: string;
}

export interface EngineeringDocument extends BaseEntity {
  projectId: string;
  category:
    | 'Site Survey Record'
    | 'Customer Requirement Summary'
    | 'Roof Assessment Document'
    | 'Engineering Drawing Reference'
    | 'Equipment Proposal'
    | 'Product Datasheet'
    | 'Electrical Design Document Reference'
    | 'Approved Equipment List'
    | 'Professional Review Record'
    | 'Commissioning Report Reference'
    | 'Handover Document';
  title: string;
  revision: string;
  preparedBy: string;
  reviewedBy?: string;
  submissionDate: string;
  reviewDate?: string;
  status: 'Required' | 'Draft' | 'Submitted' | 'Review Required' | 'Reviewed' | 'Revision Requested' | 'Archived';
  comments?: string;
  fileName?: string;
}

export interface BomItem extends BaseEntity {
  projectId: string;
  productId: string;
  productName: string;
  sku: string;
  category: string;
  requiredQty: number;
  reservedQty: number;
  issuedQty: number;
  consumedQty: number;
  returnedQty: number;
  unitCostPaise: number;
}

export interface MaterialRequest extends BaseEntity {
  refNumber: string;
  projectId: string;
  warehouseId: string;
  requiredDate: string;
  requestedBy: string;
  items: { productId: string; productName: string; qty: number }[];
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Approved' | 'Partially Fulfilled' | 'Fulfilled' | 'Rejected' | 'Cancelled';
  notes?: string;
}

export interface Appointment extends BaseEntity {
  customerId: string;
  siteId?: string;
  projectId?: string;
  workOrderId?: string;
  type:
    | 'Site Survey'
    | 'Documentation Visit'
    | 'Equipment Delivery'
    | 'Installation Work'
    | 'Project Review'
    | 'Verification Visit'
    | 'Customer Handover'
    | 'Preventive Maintenance'
    | 'Corrective Maintenance';
  title: string;
  teamId?: string;
  employeeIds: string[];
  date: string;
  startTime: string;
  endTime: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Rescheduled' | 'Cancelled';
  notes?: string;
}

export interface UtilityApplication extends BaseEntity {
  refNumber: string;
  customerId: string;
  siteId: string;
  projectId: string;
  applicationType: string;
  utilityRefMasked: string;
  utilityProviderName: string;
  applicationDate: string;
  requiredDocuments: string[];
  coordinatorId?: string;
  status:
    | 'Not Started'
    | 'Documents Pending'
    | 'Ready for Submission'
    | 'Submitted — Demo Record'
    | 'Clarification Requested'
    | 'Under Review'
    | 'Recorded Approval'
    | 'Recorded Rejection'
    | 'Closed'
    | 'Not Applicable';
  nextFollowUpDate?: string;
  notes?: string;
}

export interface SubsidyApplication extends BaseEntity {
  refNumber: string;
  customerId: string;
  siteId: string;
  projectId: string;
  schemeName: string;
  fictionalRef: string;
  eligibilityNotes: string;
  hypotheticalAmountPaise: number;
  requiredDocuments: string[];
  applicationDate?: string;
  responsibleEmployeeId?: string;
  status:
    | 'Not Applicable'
    | 'Eligibility Review Required'
    | 'Documentation Pending'
    | 'Ready for Submission'
    | 'Submitted — Demo Record'
    | 'Under Review'
    | 'Clarification Required'
    | 'Recorded Approval'
    | 'Recorded Rejection'
    | 'Recorded Disbursement'
    | 'Closed';
  followUpDate?: string;
  disbursedDate?: string;
  notes?: string;
}

export interface CommissioningRecord extends BaseEntity {
  refNumber: string;
  projectId: string;
  customerId: string;
  siteId: string;
  completionDate: string;
  supervisorId?: string;
  installedDcKwp: number;
  installedAcKw: number;
  verificationDocRef?: string;
  outstandingObservations?: string;
  handoverNotes?: string;
  checklist: { item: string; completed: boolean }[];
  status: 'Draft' | 'Pending Review' | 'Completed';
}

export interface Product extends BaseEntity {
  sku: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  description: string;
  ratedWatts?: number;
  ratedAcKw?: number;
  nominalKwh?: number;
  unit: string;
  purchasePricePaise: number;
  sellingPricePaise: number;
  taxPct: number;
  warrantyMonths: number;
  serialTracked: boolean;
  minStock: number;
  preferredSupplierId?: string;
  status: 'Active' | 'Inactive';
}

export interface InventoryBalance extends BaseEntity {
  productId: string;
  warehouseId: string;
  onHandQty: number;
  reservedQty: number;
  projectIssuedQty: number;
  inTransitQty: number;
  avgUnitCostPaise: number;
  lastMovementDate: string;
}

export interface StockMovement extends BaseEntity {
  productId: string;
  warehouseId: string;
  type:
    | 'Opening Stock'
    | 'Purchase Receipt'
    | 'Project Reservation'
    | 'Project Issue'
    | 'Project Return'
    | 'Service Consumption'
    | 'Supplier Return'
    | 'Transfer Out'
    | 'Transfer In'
    | 'Replacement Issue'
    | 'Approved Adjustment';
  qtyDelta: number;
  unitCostPaise: number;
  referenceType?: string;
  referenceId?: string;
  referenceNumber?: string;
  notes?: string;
}

export interface SerializedEquipment extends BaseEntity {
  serialNumber: string;
  productId: string;
  model: string;
  supplierId?: string;
  purchaseOrderId?: string;
  warehouseId: string;
  reservedProjectId?: string;
  installedSystemId?: string;
  customerId?: string;
  siteId?: string;
  warrantyExpiry?: string;
  status: SerialStatus;
  notes?: string;
}

export interface StockTransfer extends BaseEntity {
  refNumber: string;
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  productId: string;
  qty: number;
  requestedDate: string;
  approvedBy?: string;
  transportRef?: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'In Transit' | 'Received' | 'Cancelled';
  notes?: string;
}

export interface StockAdjustment extends BaseEntity {
  refNumber: string;
  warehouseId: string;
  productId: string;
  qtyDelta: number;
  reason: 'Physical Discrepancy' | 'Damaged Equipment' | 'Opening Stock Correction' | 'Approved Write-Off' | 'Quantity Correction';
  approvedBy?: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected';
  notes?: string;
}

export interface Supplier extends BaseEntity {
  name: string;
  contactPerson: string;
  phoneMasked: string;
  email: string;
  address: string;
  city: string;
  categories: string[];
  taxReference?: string;
  paymentTermsDays: number;
  leadTimeDays: number;
  warrantySupport?: string;
  isPreferred: boolean;
  status: 'Active' | 'Inactive';
}

export interface PurchaseOrder extends BaseEntity {
  refNumber: string;
  supplierId: string;
  warehouseId: string;
  projectId?: string;
  orderDate: string;
  expectedDeliveryDate: string;
  items: { productId: string; productName: string; orderedQty: number; receivedQty: number; unitPricePaise: number; taxPct: number }[];
  subtotalPaise: number;
  taxPaise: number;
  transportPaise: number;
  totalPaise: number;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered' | 'Partially Received' | 'Fully Received' | 'Cancelled';
  notes?: string;
}

export interface GoodsReceipt extends BaseEntity {
  refNumber: string;
  purchaseOrderId: string;
  supplierId: string;
  warehouseId: string;
  receiptDate: string;
  supplierInvoiceRef: string;
  items: { productId: string; productName: string; receivedQty: number; acceptedQty: number; rejectedQty: number; unitCostPaise: number }[];
  totalValuePaise: number;
  status: 'Draft' | 'Posted';
  notes?: string;
}

export interface PurchaseReturn extends BaseEntity {
  refNumber: string;
  goodsReceiptId: string;
  supplierId: string;
  productId: string;
  qty: number;
  reason: string;
  returnDate: string;
  creditAmountPaise: number;
  status: 'Draft' | 'Posted';
}

export interface SupplierPayment extends BaseEntity {
  refNumber: string;
  supplierId: string;
  paymentDate: string;
  amountPaise: number;
  method: 'Bank Transfer' | 'Cheque' | 'UPI' | 'Cash' | 'Card';
  referencePlaceholder?: string;
  notes?: string;
}

export interface InstalledSolarSystem extends BaseEntity {
  refNumber: string;
  customerId: string;
  siteId: string;
  projectId?: string;
  systemCategory: SolarSystemCategory;
  installedDcKwp: number;
  installedAcKw: number;
  moduleCount: number;
  installationDate: string;
  handoverDate: string;
  amcStatus: 'Active' | 'Expiring Soon' | 'Expired' | 'None';
  warrantySummary: string;
  recordedCondition: 'Good' | 'Attention Required' | 'Under Service';
  notes?: string;
}

export interface EquipmentAsset extends BaseEntity {
  refNumber: string;
  productId: string;
  assetType: 'Solar Module' | 'Inverter' | 'Battery' | 'Monitoring Device' | 'Other Serialized Equipment';
  serialNumber: string;
  customerId: string;
  siteId: string;
  installedSystemId: string;
  projectId?: string;
  installationDate: string;
  ratedLabel: string;
  supplierId?: string;
  warrantyStart: string;
  warrantyExpiry: string;
  state: 'Installed' | 'Under Service' | 'Replacement Pending' | 'Removed' | 'Retired';
  notes?: string;
}

export interface EnergyPerformanceRecord extends BaseEntity {
  refNumber: string;
  installedSystemId: string;
  month: string;
  recordedKwh: number;
  sourceLabel:
    | 'Fictional Meter Record'
    | 'Sample Customer Report'
    | 'Manually Entered Demonstration Data'
    | 'Illustrative Estimate';
  selfConsumptionKwh?: number;
  exportKwh?: number;
  observation?: string;
  enteredBy: string;
}

export interface ServiceRequest extends BaseEntity {
  refNumber: string;
  customerId: string;
  siteId: string;
  installedSystemId?: string;
  assetId?: string;
  category:
    | 'Reduced Generation Reported'
    | 'Inverter Fault Reported'
    | 'Solar Module Damage Reported'
    | 'Battery Concern'
    | 'Monitoring Record Issue'
    | 'Customer Maintenance Request'
    | 'Warranty Request'
    | 'Equipment Replacement'
    | 'General Service Enquiry';
  reportedIssue: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  receivedDate: string;
  assignedCoordinatorId?: string;
  assignedTechnicianId?: string;
  warrantyCovered: boolean;
  amcCovered: boolean;
  estimatedChargePaise: number;
  status: 'Open' | 'Awaiting Assignment' | 'Scheduled' | 'In Progress' | 'Awaiting Equipment' | 'Awaiting Customer' | 'Resolved' | 'Closed' | 'Cancelled';
  resolutionNotes?: string;
}

export interface WorkOrder extends BaseEntity {
  refNumber: string;
  serviceRequestId?: string;
  projectId?: string;
  customerId: string;
  siteId: string;
  installedSystemId?: string;
  type:
    | 'Site Survey'
    | 'Installation'
    | 'Project Verification Record'
    | 'Preventive Maintenance'
    | 'Corrective Maintenance'
    | 'Warranty Service'
    | 'Equipment Replacement'
    | 'Customer Handover';
  assignedTechnicianId?: string;
  assignedTeamId?: string;
  scheduledDate: string;
  plannedHours: number;
  workScope: string;
  completionSummary?: string;
  status: 'Created' | 'Assigned' | 'Scheduled' | 'In Progress' | 'Awaiting Parts' | 'Completed' | 'Reviewed' | 'Cancelled';
}

export interface AMCContract extends BaseEntity {
  refNumber: string;
  customerId: string;
  siteId: string;
  installedSystemId: string;
  planName: string;
  contractType:
    | 'Basic Maintenance'
    | 'Scheduled Preventive Maintenance'
    | 'Comprehensive Maintenance'
    | 'Commercial Solar Maintenance'
    | 'Multi-Site Maintenance'
    | 'Custom Contract';
  startDate: string;
  expiryDate: string;
  contractValuePaise: number;
  includedVisits: number;
  completedVisits: number;
  partsCovered: boolean;
  labourCovered: boolean;
  paymentFrequency: 'Annual' | 'Half-Yearly' | 'Quarterly' | 'Monthly';
  coordinatorId?: string;
  status: 'Draft' | 'Active' | 'Expiring Soon' | 'Expired' | 'Suspended' | 'Cancelled' | 'Renewed';
  notes?: string;
}

export interface MaintenanceOccurrence extends BaseEntity {
  amcId?: string;
  installedSystemId: string;
  customerId: string;
  scheduledDate: string;
  frequency: 'Monthly' | 'Every Two Months' | 'Quarterly' | 'Half-Yearly' | 'Annually';
  assignedTeamId?: string;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Missed' | 'Rescheduled';
  notes?: string;
}

export interface WarrantyRecord extends BaseEntity {
  refNumber: string;
  assetId?: string;
  installedSystemId: string;
  productName: string;
  serialNumber: string;
  supplierId?: string;
  category:
    | 'Product Warranty'
    | 'Inverter Warranty'
    | 'Battery Warranty'
    | 'Recorded Performance Warranty Terms'
    | 'Installation Workmanship Warranty'
    | 'Other Recorded Coverage';
  startDate: string;
  expiryDate: string;
  coverageTerms: string;
  status: 'Active' | 'Expiring Soon' | 'Expired' | 'Claim Requested' | 'Claim In Review' | 'Claim Resolved';
}

export interface RMARequest extends BaseEntity {
  refNumber: string;
  customerId: string;
  siteId: string;
  assetId?: string;
  originalSerial: string;
  productName: string;
  supplierId?: string;
  serviceRequestId?: string;
  issue: string;
  replacementSerial?: string;
  requestDate: string;
  status:
    | 'Requested'
    | 'Review Pending'
    | 'Approved'
    | 'Awaiting Return'
    | 'Returned to Supplier'
    | 'Awaiting Replacement'
    | 'Replacement Received'
    | 'Replacement Installed'
    | 'Rejected'
    | 'Closed';
  resolutionNotes?: string;
}

export interface PaymentMilestone extends BaseEntity {
  projectId: string;
  name: string;
  percentage: number;
  amountPaise: number;
  triggerDescription: string;
  plannedDate: string;
  invoiceId?: string;
  status: 'Pending' | 'Invoiced' | 'Paid';
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPricePaise: number;
  discountPaise: number;
  taxPct: number;
  lineTotalPaise: number;
}

export interface Invoice extends BaseEntity {
  refNumber: string;
  customerId: string;
  siteId?: string;
  projectId?: string;
  branchId: string;
  invoiceDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  roundOffPaise: number;
  totalPaise: number;
  paidPaise: number;
  creditPaise: number;
  status: InvoiceStatus;
  notes?: string;
}

export interface CustomerPayment extends BaseEntity {
  refNumber: string;
  customerId: string;
  paymentDate: string;
  amountPaise: number;
  method: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque' | 'Card' | 'Other';
  allocations: { invoiceId: string; amountPaise: number }[];
  transactionRef?: string;
  notes?: string;
  isReversed?: boolean;
}

export interface Expense extends BaseEntity {
  refNumber: string;
  date: string;
  category:
    | 'Installation Labour'
    | 'Project Transportation'
    | 'Equipment Handling'
    | 'Site Travel'
    | 'Additional Materials'
    | 'Engineering Documentation'
    | 'Equipment Rental'
    | 'Tools and Consumables'
    | 'Warehouse Expenses'
    | 'Office Expenses'
    | 'Employee Reimbursements'
    | 'Marketing'
    | 'General Administration';
  amountPaise: number;
  branchId: string;
  projectId?: string;
  employeeId?: string;
  paymentMethod: string;
  description: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Posted';
}

export interface AttendanceRecord extends BaseEntity {
  employeeId: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  hoursWorked: number;
  status: 'Present' | 'Absent' | 'Half Day' | 'Leave' | 'Holiday' | 'Weekly Off';
  notes?: string;
}

export interface NotificationRecord extends BaseEntity {
  category: 'Sales' | 'Project' | 'Inventory' | 'Service' | 'AMC' | 'Warranty' | 'Finance' | 'System';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  title: string;
  message: string;
  linkPath?: string;
  isRead: boolean;
  isDismissed?: boolean;
  dedupeKey: string;
}

export interface DocumentRecord extends BaseEntity {
  category: string;
  title: string;
  referenceNumber: string;
  relatedPath?: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  notes?: string;
}

export interface ActivityLog extends BaseEntity {
  userName: string;
  userRole: string;
  module: string;
  action: string;
  recordRef: string;
  description: string;
  linkPath?: string;
}

export interface NumberSequence {
  key: string;
  prefix: string;
  nextValue: number;
}

export interface AppSettingsRecord {
  id: string;
  businessName: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  taxReference: string;
  currency: string;
  defaultPaymentTermsDays: number;
  website: string;
  defaultSunHoursPerDay: number;
  defaultPerformanceFactor: number;
  defaultOperatingDaysPerMonth: number;
  defaultOperatingDaysPerYear: number;
  defaultSelfConsumptionPct: number;
  defaultExportPct: number;
  defaultVariableRatePaise: number;
  defaultExportCreditPaise: number;
  defaultDemoTaxPct: number;
  workingHoursStart: string;
  workingHoursEnd: string;
  updatedAt: string;
}
