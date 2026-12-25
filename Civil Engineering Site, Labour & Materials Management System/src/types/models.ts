export interface CommonFields {
  id: string;
  referenceNumber?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  branchId?: string;
  siteId?: string;
  projectId?: string;
  archivedAt?: string;
}

export interface BusinessProfile {
  id: string;
  businessName: string;
  shortName: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  phone: string;
  email: string;
  website: string;
  gstin: string;
  registrationNumber: string;
  authorizedSignatory: string;
  reportFooter: string;
  currency: string;
  financialYearStart: string;
  dateFormat: string;
  defaultTaxRate: number;
  overtimeMultiplier: number;
  halfDayHoursThreshold: number;
  regularHoursPerDay: number;
  attendanceSymbols: {
    present: string;
    absent: string;
    half_day: string;
    leave: string;
    holiday: string;
    weekly_off: string;
  };
  updatedAt: string;
}

export interface Branch extends CommonFields {
  code: string;
  name: string;
  city: string;
  address: string;
  managerName: string;
  phone: string;
  status: 'active' | 'inactive';
}

export interface Client extends CommonFields {
  code: string;
  name: string;
  companyName: string;
  contactPerson: string;
  mobile: string;
  email: string;
  city: string;
  address: string;
  paymentTerms: string;
  notes?: string;
  status: 'active' | 'inactive';
}

export interface Project extends CommonFields {
  code: string;
  name: string;
  clientId: string;
  branchId: string;
  startDate: string;
  targetEndDate: string;
  totalBudget: number;
  status: 'planned' | 'active' | 'on_hold' | 'completed';
}

export type SiteStatus =
  | 'planned'
  | 'mobilization'
  | 'active'
  | 'on_hold'
  | 'temporarily_closed'
  | 'completed'
  | 'handed_over'
  | 'archived';

export interface ConstructionSite extends CommonFields {
  code: string;
  name: string;
  projectId: string;
  clientId: string;
  branchId: string;
  constructionType: string;
  description: string;
  location: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  landmark?: string;
  plotAreaSqFt: number;
  builtUpAreaSqFt: number;
  floors: number;
  blocks: number;
  stage: string;
  structuralSystem: string;
  engineerId: string;
  supervisorId: string;
  storekeeperName: string;
  plannedStartDate: string;
  actualStartDate?: string;
  plannedCompletionDate: string;
  approvedBudget: number;
  labourBudget: number;
  materialBudget: number;
  equipmentBudget: number;
  contractorBudget: number;
  overheadBudget: number;
  physicalProgress: number;
  weatherToday?: string;
  favorite?: boolean;
  status: SiteStatus;
}

export interface SiteZone extends CommonFields {
  code: string;
  siteId: string;
  parentZoneId?: string;
  block: string;
  floor: string;
  name: string;
  locationType: 'block' | 'floor' | 'zone' | 'room' | 'external';
  areaSqFt: number;
  supervisorId: string;
  progress: number;
  status: 'planned' | 'in_progress' | 'completed' | 'on_hold';
}

export interface StaffMember extends CommonFields {
  code: string;
  name: string;
  staffType: 'engineer' | 'supervisor';
  designation: string;
  qualification: string;
  experienceYears: number;
  mobile: string;
  email: string;
  branchId: string;
  assignedSiteIds: string[];
  monthlySalary: number;
  joiningDate: string;
  status: 'active' | 'on_leave' | 'inactive';
}

export interface SiteAssignment extends CommonFields {
  staffId: string;
  staffName: string;
  siteId: string;
  role: string;
  startDate: string;
  endDate?: string;
  responsibility: string;
  isPrimary: boolean;
  status: 'active' | 'completed' | 'cancelled';
}

export type ActivityStatus =
  | 'planned'
  | 'ready'
  | 'in_progress'
  | 'blocked'
  | 'delayed'
  | 'on_hold'
  | 'completed'
  | 'verified'
  | 'cancelled';

export interface WorkActivity extends CommonFields {
  code: string;
  siteId: string;
  zoneId?: string;
  name: string;
  category: string;
  description: string;
  plannedQty: number;
  completedQty: number;
  unit: string;
  plannedUnitCost: number;
  plannedStartDate: string;
  plannedFinishDate: string;
  responsibleEngineerId: string;
  supervisorId?: string;
  contractorId?: string;
  requiredWorkers: number;
  requiredLabourCategory: string;
  requiredMaterialSummary?: string;
  requiredEquipmentSummary?: string;
  drawingRef?: string;
  predecessorIds?: string[];
  qualityCheckRequired: boolean;
  priority: 'low' | 'medium' | 'high' | 'critical';
  progress: number;
  status: ActivityStatus;
}

export interface DailyWorkPlan extends CommonFields {
  code: string;
  planDate: string;
  siteId: string;
  zoneId?: string;
  activityId: string;
  shift: 'Day' | 'Night' | 'General';
  targetQty: number;
  unit: string;
  responsibleEngineerId: string;
  supervisorId: string;
  requiredWorkers: number;
  allocatedWorkers: number;
  materialReadiness: 'ready' | 'pending' | 'shortage';
  equipmentReadiness: 'ready' | 'pending' | 'unavailable';
  drawingAvailable: boolean;
  predecessorComplete: boolean;
  approvalRecorded: boolean;
  priority: 'low' | 'medium' | 'high' | 'critical';
  notes?: string;
  status: 'draft' | 'planned' | 'ready' | 'in_progress' | 'partially_completed' | 'completed' | 'blocked' | 'cancelled';
}

export interface WorkConstraint extends CommonFields {
  code: string;
  siteId: string;
  activityId: string;
  constraintType:
    | 'Labour shortage'
    | 'Material shortage'
    | 'Equipment unavailable'
    | 'Drawing pending'
    | 'Client approval pending'
    | 'Quality issue'
    | 'Predecessor incomplete'
    | 'Weather interruption'
    | 'Site access issue';
  description: string;
  responsiblePerson: string;
  raisedDate: string;
  requiredResolutionDate: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  resolutionNotes?: string;
  status: 'open' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
}

export interface LabourWorker extends CommonFields {
  code: string;
  name: string;
  mobile: string;
  city: string;
  category: string;
  skillLevel: 'Skilled' | 'Semi-Skilled' | 'Unskilled';
  employmentType: 'Direct' | 'Contractor' | 'Temporary' | 'Piece-Rate';
  contractorId?: string;
  groupId?: string;
  siteId: string;
  wageType: 'daily' | 'hourly' | 'piece_rate' | 'monthly';
  wageRate: number;
  overtimeRate: number;
  safetyInductionCompleted: boolean;
  ppeIssued: boolean;
  joiningDate: string;
  outstandingWages: number;
  status: 'available' | 'assigned' | 'active' | 'on_leave' | 'inactive' | 'archived';
}

export interface LabourGroup extends CommonFields {
  code: string;
  name: string;
  leaderName: string;
  leaderId?: string;
  contractorId?: string;
  category: string;
  memberIds: string[];
  siteId: string;
  activeActivityId?: string;
  specialization: string;
  status: 'active' | 'inactive';
}

export interface LabourAllocation extends CommonFields {
  code: string;
  allocationDate: string;
  siteId: string;
  zoneId?: string;
  activityId: string;
  workerId: string;
  groupId?: string;
  category: string;
  shift: 'Day' | 'Night' | 'General';
  plannedHours: number;
  plannedQty?: number;
  notes?: string;
  status: 'assigned' | 'completed' | 'cancelled';
}

export type AttendanceStatus = 'present' | 'absent' | 'half_day' | 'leave' | 'holiday' | 'weekly_off';
export type ApprovalStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'corrected';

export interface AttendanceRecord extends CommonFields {
  code: string;
  attendanceDate: string;
  siteId: string;
  workerId: string;
  groupId?: string;
  shift: 'Day' | 'Night' | 'General';
  checkIn: string;
  checkOut: string;
  breakMinutes: number;
  regularHours: number;
  overtimeHours: number;
  payableDayFraction: number;
  status: AttendanceStatus;
  approvalStatus: ApprovalStatus;
  entryMode: 'manual';
  remarks?: string;
}

export interface TimesheetRecord extends CommonFields {
  code: string;
  workDate: string;
  siteId: string;
  workerId: string;
  activityId: string;
  regularHours: number;
  overtimeHours: number;
  totalHours: number;
  supervisorId: string;
  workDescription: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
}

export interface OvertimeRecord extends CommonFields {
  code: string;
  workDate: string;
  siteId: string;
  workerId: string;
  activityId: string;
  requestedHours: number;
  approvedHours: number;
  overtimeRate: number;
  amount: number;
  reason: string;
  approvedBy?: string;
  status: 'requested' | 'pending_approval' | 'approved' | 'rejected' | 'processed';
}

export interface LabourTransfer extends CommonFields {
  code: string;
  transferDate: string;
  workerIds: string[];
  groupId?: string;
  sourceSiteId: string;
  destinationSiteId: string;
  reason: string;
  requestedBy: string;
  approvedBy?: string;
  status: 'draft' | 'requested' | 'approved' | 'transferred' | 'received' | 'cancelled';
}

export interface WageSettlement extends CommonFields {
  code: string;
  periodStart: string;
  periodEnd: string;
  siteId: string;
  contractorId?: string;
  workerCount: number;
  grossWages: number;
  overtimeAmount: number;
  allowances: number;
  advanceRecovery: number;
  deductions: number;
  netPayable: number;
  paidAmount: number;
  outstandingAmount: number;
  settlementType: 'daily' | 'weekly' | 'piece_rate';
  paymentDate?: string;
  notes?: string;
  status: 'draft' | 'calculated' | 'under_review' | 'approved' | 'partially_paid' | 'paid' | 'reversed';
}

export interface PieceRateAgreement extends CommonFields {
  code: string;
  siteId: string;
  activityId: string;
  workerId?: string;
  groupId?: string;
  contractorId?: string;
  description: string;
  unit: string;
  agreedQty: number;
  completedQty: number;
  certifiedQty: number;
  ratePerUnit: number;
  grossEarnings: number;
  paidAmount: number;
  status: 'active' | 'completed' | 'partially_paid' | 'paid' | 'cancelled';
}

export interface LabourAdvance extends CommonFields {
  code: string;
  workerId: string;
  siteId: string;
  advanceDate: string;
  amount: number;
  recoveredAmount: number;
  outstandingAmount: number;
  reason: string;
  paymentMethod: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
  status: 'requested' | 'approved' | 'paid' | 'partially_recovered' | 'recovered' | 'reversed';
}

export interface WagePayment extends CommonFields {
  code: string;
  paymentDate: string;
  settlementId?: string;
  workerId?: string;
  siteId: string;
  amount: number;
  paymentMethod: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
  referenceNo: string;
  notes?: string;
  status: 'pending_verification' | 'confirmed' | 'failed' | 'reversed';
}

export interface EmployeeSalary extends CommonFields {
  code: string;
  staffId: string;
  staffName: string;
  designation: string;
  month: string; // YYYY-MM
  siteId?: string;
  payableDays: number;
  basicSalary: number;
  hra: number;
  siteAllowance: number;
  travelAllowance: number;
  deductions: number;
  advanceRecovery: number;
  netSalary: number;
  paidAmount: number;
  status: 'draft' | 'calculated' | 'approved' | 'partially_paid' | 'paid';
}

export interface Material extends CommonFields {
  code: string;
  name: string;
  category: string;
  brand: string;
  grade: string;
  specification: string;
  baseUnit: string;
  purchaseUnit: string;
  conversionFactor: number;
  standardRate: number;
  minStock: number;
  maxStock: number;
  reorderLevel: number;
  preferredSupplierId?: string;
  storageReq?: string;
  status: 'active' | 'inactive';
}

export interface StockTransaction extends CommonFields {
  code: string;
  txDate: string;
  txType:
    | 'opening'
    | 'receipt'
    | 'issue'
    | 'return'
    | 'wastage'
    | 'transfer_in'
    | 'transfer_out'
    | 'purchase_return'
    | 'adjustment';
  siteId: string;
  materialId: string;
  activityId?: string;
  referenceDocId?: string;
  referenceDocCode?: string;
  qtyDelta: number; // positive adds, negative deducts
  unitCost: number;
  totalValue: number;
  remarks?: string;
  status: 'posted' | 'reversed';
}

export interface MaterialRequest extends CommonFields {
  code: string;
  requestDate: string;
  requiredDate: string;
  siteId: string;
  activityId: string;
  zoneId?: string;
  requestedBy: string;
  materialId: string;
  requestedQty: number;
  fulfilledQty: number;
  unit: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  purpose: string;
  status:
    | 'draft'
    | 'submitted'
    | 'under_review'
    | 'approved'
    | 'partially_fulfilled'
    | 'fully_fulfilled'
    | 'purchase_required'
    | 'rejected'
    | 'cancelled';
}

export interface MaterialConsumption extends CommonFields {
  code: string;
  consumptionDate: string;
  siteId: string;
  activityId: string;
  materialId: string;
  issueId?: string;
  completedWorkQty: number;
  issuedQty: number;
  plannedConsumption: number;
  actualConsumption: number;
  returnedQty: number;
  wastageQty: number;
  remainingQty: number;
  unitCost: number;
  totalCost: number;
  wastageReason?: string;
  recordedBy: string;
  status: 'draft' | 'posted' | 'reversed';
}

export interface StockTransfer extends CommonFields {
  code: string;
  transferDate: string;
  dispatchDate?: string;
  receiptDate?: string;
  sourceSiteId: string;
  destinationSiteId: string;
  materialId: string;
  qty: number;
  unit: string;
  unitCost: number;
  vehicleNumber?: string;
  requestedBy: string;
  approvedBy?: string;
  status: 'draft' | 'pending_approval' | 'approved' | 'dispatched' | 'in_transit' | 'received' | 'cancelled';
}

export interface StockReconciliation extends CommonFields {
  code: string;
  countDate: string;
  siteId: string;
  materialId: string;
  systemQty: number;
  physicalQty: number;
  varianceQty: number;
  unitCost: number;
  varianceValue: number;
  reason: string;
  countedBy: string;
  verifiedBy?: string;
  status: 'draft' | 'pending_approval' | 'approved' | 'rejected';
}

export interface Supplier extends CommonFields {
  code: string;
  name: string;
  category: string;
  contactPerson: string;
  mobile: string;
  email: string;
  city: string;
  gstin: string;
  paymentTerms: string;
  creditDays: number;
  leadTimeDays: number;
  onTimeDeliveryPct: number;
  qualityAcceptancePct: number;
  outstandingPayable: number;
  status: 'active' | 'inactive';
}

export interface PurchaseRequisition extends CommonFields {
  code: string;
  requestDate: string;
  requiredDate: string;
  siteId: string;
  materialId: string;
  qty: number;
  unit: string;
  estimatedRate: number;
  estimatedAmount: number;
  requestedBy: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  reason: string;
  status: 'draft' | 'submitted' | 'pending_approval' | 'approved' | 'partially_ordered' | 'fully_ordered' | 'rejected' | 'cancelled';
}

export interface SupplierQuotation extends CommonFields {
  code: string;
  requisitionId?: string;
  supplierId: string;
  materialId: string;
  quotationDate: string;
  validityDate: string;
  qty: number;
  unitPrice: number;
  discountPct: number;
  taxPct: number;
  freight: number;
  totalLandedCost: number;
  leadTimeDays: number;
  paymentTerms: string;
  selected?: boolean;
  selectionReason?: string;
}

export interface PurchaseOrder extends CommonFields {
  code: string;
  orderDate: string;
  expectedDeliveryDate: string;
  supplierId: string;
  siteId: string;
  materialId: string;
  orderedQty: number;
  receivedQty: number;
  unit: string;
  unitRate: number;
  discountAmount: number;
  taxAmount: number;
  freightAmount: number;
  totalAmount: number;
  paymentStatus: 'unpaid' | 'partially_paid' | 'paid';
  status: 'draft' | 'pending_approval' | 'approved' | 'issued' | 'partially_received' | 'fully_received' | 'closed' | 'cancelled';
}

export interface GoodsReceiptNote extends CommonFields {
  code: string;
  receiptDate: string;
  poId?: string;
  supplierId: string;
  siteId: string;
  materialId: string;
  challanNumber: string;
  vehicleNumber: string;
  receivedQty: number;
  acceptedQty: number;
  rejectedQty: number;
  unitRate: number;
  totalAcceptedValue: number;
  batchRef?: string;
  receivedBy: string;
  qualityRemarks?: string;
  status: 'draft' | 'pending_inspection' | 'accepted' | 'partially_accepted' | 'rejected' | 'posted' | 'reversed';
}

export interface DailyProgressReport extends CommonFields {
  code: string;
  reportDate: string;
  siteId: string;
  engineerId: string;
  supervisorId?: string;
  weather: string;
  workingHours: number;
  labourStrength: number;
  activitiesSummary: string;
  completedQtyNote: string;
  materialSummary: string;
  equipmentSummary: string;
  dailyExpenditure: number;
  constraintsNote?: string;
  tomorrowsPlan?: string;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'returned' | 'superseded';
}

export interface MeasurementRecord extends CommonFields {
  code: string;
  measurementDate: string;
  siteId: string;
  activityId: string;
  zoneId?: string;
  description: string;
  method: 'count' | 'linear' | 'area' | 'volume' | 'weight' | 'manual';
  count: number;
  length: number;
  breadth: number;
  height: number;
  grossQty: number;
  deductions: number;
  netQty: number;
  unit: string;
  drawingRef?: string;
  recordedBy: string;
  verifiedBy?: string;
  billed?: boolean;
  status: 'draft' | 'submitted' | 'verified' | 'certified' | 'rejected';
}

export interface SiteDiaryEntry extends CommonFields {
  code: string;
  diaryDate: string;
  siteId: string;
  engineerId: string;
  weather: string;
  visitors?: string;
  clientMeetings?: string;
  instructionsReceived?: string;
  interruptions?: string;
  observations: string;
}

export interface SiteInstruction extends CommonFields {
  code: string;
  instructionDate: string;
  siteId: string;
  activityId?: string;
  issuedBy: string;
  assignedTo: string;
  subject: string;
  description: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'issued' | 'acknowledged' | 'in_progress' | 'completed' | 'closed' | 'cancelled';
}

export interface SiteIssue extends CommonFields {
  code: string;
  reportedDate: string;
  siteId: string;
  activityId?: string;
  category: string;
  description: string;
  reportedBy: string;
  assignedTo: string;
  expectedResolutionDate: string;
  costImpact: number;
  scheduleImpactDays: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
  resolutionNotes?: string;
  status: 'open' | 'assigned' | 'in_progress' | 'resolved' | 'verified' | 'closed' | 'reopened';
}

export interface Contractor extends CommonFields {
  code: string;
  name: string;
  companyName: string;
  contractorType: string;
  tradeCategory: string;
  contactPerson: string;
  mobile: string;
  email: string;
  gstin: string;
  retentionPct: number;
  paymentTerms: string;
  assignedSiteIds: string[];
  workOrderValue: number;
  certifiedValue: number;
  paidAmount: number;
  outstandingAmount: number;
  status: 'active' | 'inactive';
}

export interface WorkOrder extends CommonFields {
  code: string;
  contractorId: string;
  siteId: string;
  activityId?: string;
  scopeDescription: string;
  orderedQty: number;
  completedQty: number;
  certifiedQty: number;
  unit: string;
  rate: number;
  totalValue: number;
  retentionPct: number;
  startDate: string;
  completionDate: string;
  status: 'draft' | 'pending_approval' | 'approved' | 'issued' | 'in_progress' | 'completed' | 'closed' | 'cancelled';
}

export interface ContractorBill extends CommonFields {
  code: string;
  billDate: string;
  contractorId: string;
  siteId: string;
  workOrderId: string;
  periodLabel: string;
  certifiedQty: number;
  grossAmount: number;
  retentionAmount: number;
  advanceRecovery: number;
  taxAmount: number;
  deductions: number;
  netPayable: number;
  paidAmount: number;
  outstandingAmount: number;
  status: 'draft' | 'submitted' | 'verified' | 'approved' | 'partially_paid' | 'paid' | 'rejected' | 'reversed';
}

export interface Equipment extends CommonFields {
  code: string;
  name: string;
  category: string;
  brandModel: string;
  ownershipType: 'owned' | 'rented';
  siteId?: string;
  operatorName?: string;
  rentalSupplier?: string;
  rentalRatePerDay?: number;
  fuelType: 'Diesel' | 'Petrol' | 'Electric' | 'Manual';
  currentMeterHours: number;
  nextMaintenanceDate: string;
  usageHoursTotal: number;
  status: 'available' | 'allocated' | 'operating' | 'idle' | 'under_maintenance' | 'breakdown' | 'retired';
}

export interface EquipmentUsageLog extends CommonFields {
  code: string;
  usageDate: string;
  equipmentId: string;
  siteId: string;
  activityId?: string;
  operatorName: string;
  openingMeter: number;
  closingMeter: number;
  operatingHours: number;
  idleHours: number;
  rentalCost: number;
  remarks?: string;
}

export interface ToolRecord extends CommonFields {
  code: string;
  name: string;
  siteId: string;
  totalQty: number;
  availableQty: number;
  issuedQty: number;
  damagedQty: number;
  missingQty: number;
  lastIssuedTo?: string;
  expectedReturnDate?: string;
  status: 'available' | 'issued' | 'partially_returned' | 'overdue' | 'damaged';
}

export interface FuelLog extends CommonFields {
  code: string;
  logDate: string;
  equipmentId: string;
  siteId: string;
  fuelType: string;
  quantityLitres: number;
  unitPrice: number;
  totalCost: number;
  meterReading: number;
  supplier: string;
}

export interface MaintenanceRecord extends CommonFields {
  code: string;
  equipmentId: string;
  siteId?: string;
  maintenanceType: 'Scheduled' | 'Breakdown' | 'Preventive';
  scheduledDate: string;
  actualDate?: string;
  serviceProvider: string;
  description: string;
  partsCost: number;
  labourCost: number;
  totalCost: number;
  nextMaintenanceDate: string;
  status: 'scheduled' | 'due' | 'in_progress' | 'completed' | 'overdue';
}

export interface SiteBudget extends CommonFields {
  code: string;
  siteId: string;
  category: string;
  originalBudget: number;
  approvedRevisions: number;
  revisedBudget: number;
  recognizedActual: number;
  openCommitments: number;
  status: 'active' | 'revised' | 'closed';
}

export interface SiteExpense extends CommonFields {
  code: string;
  expenseDate: string;
  siteId: string;
  activityId?: string;
  category: string;
  description: string;
  amount: number;
  taxAmount: number;
  totalAmount: number;
  vendor?: string;
  paymentMethod: 'Cash' | 'Petty Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
  recordedBy: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid' | 'reversed';
}

export interface PettyCashTransaction extends CommonFields {
  code: string;
  txDate: string;
  siteId: string;
  txType: 'opening' | 'advance_received' | 'expense_payment' | 'replenishment' | 'returned';
  description: string;
  cashIn: number;
  cashOut: number;
  runningBalance: number;
  custodian: string;
  status: 'confirmed' | 'pending' | 'reversed';
}

export interface SupplierBill extends CommonFields {
  code: string;
  invoiceRef: string;
  billDate: string;
  dueDate: string;
  supplierId: string;
  siteId: string;
  poId?: string;
  grnId?: string;
  poAmount: number;
  grnAmount: number;
  billedAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  matchStatus: 'matched' | 'exception_pending' | 'pending_verification';
  status: 'draft' | 'pending_verification' | 'matched' | 'exception_pending' | 'approved' | 'partially_paid' | 'paid' | 'reversed';
}

export interface ClientInvoice extends CommonFields {
  code: string;
  invoiceDate: string;
  dueDate: string;
  clientId: string;
  siteId: string;
  milestoneLabel: string;
  amount: number;
  taxAmount: number;
  totalAmount: number;
  collectedAmount: number;
  outstandingAmount: number;
  status: 'draft' | 'issued' | 'partially_paid' | 'paid' | 'overdue';
}

export interface QualityInspection extends CommonFields {
  code: string;
  inspectionDate: string;
  siteId: string;
  activityId?: string;
  zoneId?: string;
  inspectionType: string;
  inspectorName: string;
  checklistPassed: number;
  checklistTotal: number;
  observations: string;
  status: 'requested' | 'scheduled' | 'in_progress' | 'passed' | 'failed' | 'reinspection_required' | 'closed';
}

export interface MaterialTestRecord extends CommonFields {
  code: string;
  siteId: string;
  materialId: string;
  batchRef: string;
  testType: string;
  sampleDate: string;
  testDate: string;
  laboratory: string;
  criteria: string;
  recordedResult: string;
  assessment: 'pass' | 'fail' | 'pending';
  status: 'pending' | 'verified' | 'rejected';
}

export interface NonConformanceReport extends CommonFields {
  code: string;
  raisedDate: string;
  siteId: string;
  activityId?: string;
  description: string;
  severity: 'minor' | 'major' | 'critical';
  rootCause: string;
  responsiblePerson: string;
  correctiveAction: string;
  dueDate: string;
  status: 'open' | 'under_investigation' | 'assigned' | 'in_progress' | 'pending_verification' | 'closed' | 'reopened';
}

export interface SafetyRecord extends CommonFields {
  code: string;
  recordDate: string;
  recordType: 'inspection' | 'observation' | 'toolbox_meeting' | 'induction' | 'ppe' | 'incident';
  siteId: string;
  title: string;
  description: string;
  category: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  assignedTo: string;
  workerName?: string;
  attendeesCount?: number;
  dueDate?: string;
  correctiveAction?: string;
  status: 'open' | 'assigned' | 'in_progress' | 'pending_verification' | 'closed' | 'completed';
}

export interface SiteDocument extends CommonFields {
  code: string;
  title: string;
  siteId: string;
  category: string;
  discipline?: string;
  revision: string;
  issueDate: string;
  expiryDate?: string;
  uploadedBy: string;
  fileName: string;
  fileType: 'pdf' | 'image' | 'spreadsheet' | 'drawing';
  status: 'draft' | 'under_review' | 'approved' | 'issued_for_construction' | 'superseded' | 'expired' | 'archived';
}

export interface SitePhoto extends CommonFields {
  code: string;
  photoDate: string;
  siteId: string;
  activityId?: string;
  zoneLabel: string;
  category: string;
  caption: string;
  uploadedBy: string;
  imageUrl: string;
  approvedForClient: boolean;
}

export interface ClientUpdate extends CommonFields {
  code: string;
  updateDate: string;
  clientId: string;
  siteId: string;
  periodLabel: string;
  physicalProgress: number;
  summary: string;
  upcomingWork: string;
  pendingDecisions?: string;
  status: 'draft' | 'reviewed' | 'approved' | 'published';
}

export interface SiteTask extends CommonFields {
  code: string;
  siteId: string;
  activityId?: string;
  title: string;
  description: string;
  assignedTo: string;
  startDate: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'blocked' | 'completed' | 'overdue' | 'cancelled';
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  category: 'labour' | 'material' | 'procurement' | 'progress' | 'quality' | 'safety' | 'equipment' | 'finance' | 'document';
  priority: 'low' | 'medium' | 'high' | 'critical';
  siteId?: string;
  targetPath: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userName: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  referenceNumber?: string;
  siteId?: string;
  description: string;
  createdAt: string;
}

export interface NumberSequence {
  prefix: string;
  nextValue: number;
  includeYear: boolean;
  padding: number;
}
