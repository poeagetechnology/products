export interface BaseEntity {
  id: string;
  referenceNumber?: string;
  branchId?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  archivedAt?: string | null;
  status?: string;
  revision?: number;
}

export interface ClinicProfile {
  id: string;
  name: string;
  clinicType: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  phone: string;
  email: string;
  invoiceDisplayName: string;
  tagline: string;
  updatedAt: string;
}

export interface Branch extends BaseEntity {
  referenceNumber: string;
  name: string;
  code: string;
  city: string;
  district: string;
  state: string;
  address: string;
  pinCode: string;
  phone: string;
  email: string;
  workingHours: string;
  isPrimary: boolean;
  status: 'Active' | 'Inactive';
}

export interface ReferenceCounter {
  id: string; // e.g., 'patient', 'appointment'
  prefix: string;
  nextValue: number;
  includeYear: boolean;
  padLength: number;
  lastYear: number;
}

export interface AppSettings {
  id: string; // 'default'
  appointment: {
    defaultDurationMinutes: number;
    bufferMinutes: number;
    workingDays: number[]; // 0-6
    workStart: string;
    workEnd: string;
    breakStart: string;
    breakEnd: string;
    defaultStatus: AppointmentStatus;
  };
  dentalChart: {
    defaultDentition: 'adult' | 'primary' | 'mixed';
    showLegend: boolean;
    showToothNames: boolean;
    showFDI: boolean;
  };
  treatment: {
    estimateValidityDays: number;
  };
  followUp: {
    defaultCategory: FollowUpCategory;
    reminderLeadDays: number;
  };
  billing: {
    currency: 'INR';
    defaultTaxRatePercent: number;
    paymentTermsDays: number;
    invoiceNotes: string;
    allowDiscounts: boolean;
    maxDiscountPercent: number;
  };
  inventory: {
    expiryWarningDays: number;
    requireAdjustmentReason: boolean;
  };
  lab: {
    deliveryReminderDays: number;
  };
  regional: {
    locale: 'en-IN';
    timezone: 'Asia/Kolkata';
    dateFormat: 'DD/MM/YYYY';
    timeFormat: '12h' | '24h';
  };
  notifications: {
    appointments: boolean;
    followUps: boolean;
    inventory: boolean;
    lab: boolean;
    billing: boolean;
    equipment: boolean;
    hr: boolean;
  };
  updatedAt: string;
}

export interface Patient extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  dateOfBirth: string;
  gender: 'Female' | 'Male' | 'Other';
  preferredLanguage: string;
  phone: string;
  email: string;
  locality: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  guardianName?: string;
  guardianRelationship?: string;
  emergencyContact?: string;
  referredBy?: string;
  preferredDentistId?: string;
  adminNotes?: string;
  dentalHistoryNotes?: string;
  previousProceduresNotes?: string;
  medicalHistoryNotes?: string;
  allergyNotes?: string;
  reportedConcerns?: string;
  registrationDate: string;
  status: 'Active' | 'Archived';
}

export type EmploymentType = 'Full-Time' | 'Part-Time' | 'Visiting Consultant' | 'Contract';

export interface Dentist extends BaseEntity {
  referenceNumber: string;
  employeeId?: string;
  branchId: string;
  name: string;
  qualification: string;
  specialization: string;
  experience: string;
  employmentType: EmploymentType;
  phone: string;
  email: string;
  consultationFeePaise: number;
  assignedChairIds: string[];
  workingDays: number[]; // 0=Sun..6=Sat
  workStart: string;
  workEnd: string;
  breakStart: string;
  breakEnd: string;
  slotDurationMinutes: number;
  color: string;
  status: 'Active' | 'Inactive';
}

export type ChairStatus =
  | 'Available'
  | 'Reserved'
  | 'Occupied'
  | 'Turnover Pending'
  | 'Under Maintenance'
  | 'Inactive';

export interface DentalChair extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  name: string;
  code: string;
  room: string;
  specialistCategories: string[];
  assignedDentistId?: string;
  status: ChairStatus;
  notes?: string;
}

export type AppointmentCategory =
  | 'Initial Consultation'
  | 'Routine Dental Review'
  | 'Treatment Consultation'
  | 'Treatment Session'
  | 'Orthodontic Follow-up'
  | 'Procedure Review'
  | 'Dental Laboratory Fitting'
  | 'Recall Appointment';

export type BookingSource =
  | 'Walk-in'
  | 'Reception'
  | 'Phone Enquiry — Demo'
  | 'Existing Patient Follow-up'
  | 'Internal Referral';

export type AppointmentStatus =
  | 'Scheduled'
  | 'Confirmed'
  | 'Checked In'
  | 'Waiting'
  | 'In Consultation'
  | 'In Treatment'
  | 'Completed'
  | 'Cancelled'
  | 'Rescheduled'
  | 'No Show';

export interface Appointment extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  dentistId: string;
  chairId: string;
  category: AppointmentCategory;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  bookingSource: BookingSource;
  visitReason: string;
  notes?: string;
  status: AppointmentStatus;
  checkedInAt?: string;
  consultationId?: string;
  treatmentPlanItemId?: string;
  followUpId?: string;
  rescheduleHistory?: {
    fromDate: string;
    fromTime: string;
    toDate: string;
    toTime: string;
    reason?: string;
    changedAt: string;
  }[];
}

export type ConsultationStatus =
  | 'Waiting'
  | 'In Consultation'
  | 'Documentation Draft'
  | 'Consultation Recorded'
  | 'Billing Pending'
  | 'Completed'
  | 'Cancelled';

export interface Consultation extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  dentistId: string;
  appointmentId?: string;
  chairId?: string;
  visitDate: string;
  visitType: string;
  reportedConcern: string;
  historyNotes: string;
  examinationNotes: string;
  observations: string;
  clinicalNotes: string;
  followUpNotes?: string;
  chartRevisionId?: string;
  consultationFeePaise: number;
  billingStatus: 'Unbilled' | 'Billed' | 'Paid';
  status: ConsultationStatus;
}

export type ToothStatusLabel =
  | 'Not Recorded'
  | 'Existing Restoration Recorded'
  | 'Finding Recorded'
  | 'Treatment Planned'
  | 'Treatment Session Recorded'
  | 'Missing Tooth Recorded'
  | 'Crown Recorded'
  | 'Implant Recorded'
  | 'Extraction Recorded';

export type ToothSurface = 'Mesial' | 'Distal' | 'Facial' | 'Lingual' | 'Occlusal';

export interface DentalChartRevision extends BaseEntity {
  referenceNumber: string;
  patientId: string;
  dentistId?: string;
  consultationId?: string;
  revisionNumber: number;
  dentitionType: 'adult' | 'primary' | 'mixed';
  recordedDate: string;
  recordedBy: string;
  summaryNotes?: string;
  status: 'Draft' | 'Completed';
}

export interface ToothRecord extends BaseEntity {
  chartRevisionId: string;
  patientId: string;
  encounterId?: string;
  toothNumber: number; // FDI
  surfaces: ToothSurface[];
  statusLabel: ToothStatusLabel;
  findingDescription: string;
  treatmentPlanItemId?: string;
  recordedBy: string;
  recordedDate: string;
  notes?: string;
}

export interface ProcedureCatalogueItem extends BaseEntity {
  referenceNumber: string;
  code: string;
  name: string;
  category: string;
  description: string;
  pricePaise: number;
  durationMinutes: number;
  taxRatePercent: number;
  specialistCategory: string;
  branchScope: 'all' | string;
  status: 'Active' | 'Archived';
}

export type TreatmentPlanStatus =
  | 'Draft'
  | 'Proposed'
  | 'Under Review'
  | 'Accepted — Demo'
  | 'Partially Accepted — Demo'
  | 'In Progress'
  | 'On Hold'
  | 'Administratively Completed'
  | 'Cancelled';

export type TreatmentItemStatus =
  | 'Proposed'
  | 'Accepted'
  | 'Scheduled'
  | 'In Progress'
  | 'Recorded Complete'
  | 'Cancelled';

export interface TreatmentPlan extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  dentistId: string;
  consultationId?: string;
  title: string;
  description: string;
  startDate: string;
  estimatedTotalPaise: number;
  notes?: string;
  status: TreatmentPlanStatus;
}

export interface TreatmentPlanItem extends BaseEntity {
  planId: string;
  patientId: string;
  procedureId?: string;
  procedureName: string;
  category: string;
  toothNumber?: number;
  surfaces?: ToothSurface[];
  plannedSessions: number;
  completedSessions: number;
  unitPricePaise: number;
  quantity: number;
  discountPaise: number;
  estimatedAmountPaise: number;
  milestone?: string;
  sortOrder: number;
  status: TreatmentItemStatus;
  notes?: string;
  invoiced?: boolean;
}

export type TreatmentSessionStatus =
  | 'Scheduled'
  | 'Checked In'
  | 'In Progress'
  | 'Documentation Pending'
  | 'Recorded Complete'
  | 'Cancelled';

export interface TreatmentSession extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  planId: string;
  planItemId: string;
  appointmentId?: string;
  dentistId: string;
  chairId?: string;
  procedureName: string;
  toothNumber?: number;
  sessionNumber: number;
  sessionDate: string;
  startTime?: string;
  endTime?: string;
  procedureNotes: string;
  followUpNotes?: string;
  materialsUsed: {
    inventoryItemId: string;
    itemName: string;
    batchId?: string;
    quantity: number;
    deducted?: boolean;
  }[];
  inventoryDeducted?: boolean;
  billed?: boolean;
  billingStatus: 'Unbilled' | 'Billed' | 'Paid';
  status: TreatmentSessionStatus;
}

export type OrthodonticCategory =
  | 'Fixed Appliance Case'
  | 'Clear Aligner Case'
  | 'Retention Follow-up'
  | 'Orthodontic Review';

export type OrthodonticStatus =
  | 'Registered'
  | 'Planning Recorded'
  | 'Active'
  | 'Follow-up Due'
  | 'On Hold'
  | 'Administratively Completed'
  | 'Closed';

export interface OrthodonticCase extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  orthodontistId: string;
  planId?: string;
  category: OrthodonticCategory;
  startDate: string;
  expectedReviewMonths: number;
  packageAmountPaise: number;
  paidAmountPaise: number;
  currentMilestone: string;
  nextFollowUpDate?: string;
  notes?: string;
  milestones: { id: string; title: string; date: string; notes?: string }[];
  status: OrthodonticStatus;
}

export type ImplantStatus =
  | 'Registered'
  | 'Planning Recorded'
  | 'Active'
  | 'Follow-up Scheduled'
  | 'Documentation Pending'
  | 'Administratively Completed'
  | 'Closed';

export interface ImplantCase extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  dentistId: string;
  toothNumber: number;
  planId?: string;
  labCaseId?: string;
  procedureDescription: string;
  componentReference: string;
  batchReference?: string;
  recordedStage: string;
  upcomingAppointmentDate?: string;
  financialStatus: 'Pending' | 'Partial' | 'Paid';
  notes?: string;
  milestones: { id: string; stage: string; date: string; notes?: string }[];
  status: ImplantStatus;
}

export interface PatientDocument extends BaseEntity {
  referenceNumber: string;
  patientId: string;
  consultationId?: string;
  category:
    | 'Radiograph Placeholder'
    | 'Intraoral Image'
    | 'Demonstration Photo'
    | 'Treatment Document'
    | 'Consultation Notes'
    | 'Treatment Estimate'
    | 'Laboratory Document'
    | 'Follow-up Record';
  title: string;
  recordedDate: string;
  author: string;
  description: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  dataUrl?: string; // stored locally in IndexedDB for demo preview
  status: 'Active' | 'Archived';
}

export interface Prescription extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  dentistId: string;
  consultationId?: string;
  date: string;
  items: {
    id: string;
    medicineName: string;
    strength: string;
    instruction: string;
    frequency: string;
    duration: string;
    quantity?: number;
  }[];
  notes?: string;
  status: 'Draft' | 'Recorded' | 'Archived' | 'Cancelled';
}

export type FollowUpCategory =
  | 'Routine Review'
  | 'Treatment Session Review'
  | 'Orthodontic Review'
  | 'Dental Laboratory Fitting'
  | 'Manually Scheduled Recall'
  | 'Administrative Follow-up';

export type FollowUpStatus =
  | 'Pending'
  | 'Due'
  | 'Overdue'
  | 'Contact Attempt Recorded'
  | 'Appointment Scheduled'
  | 'Completed'
  | 'Cancelled';

export interface FollowUp extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  dentistId: string;
  sourceEncounterId?: string;
  category: FollowUpCategory;
  dueDate: string;
  assignedStaff?: string;
  contactStatus: 'Not Contacted' | 'Contact Attempted' | 'Confirmed';
  appointmentId?: string;
  notes?: string;
  status: FollowUpStatus;
}

export interface DentalLaboratory extends BaseEntity {
  referenceNumber: string;
  name: string;
  city: string;
  contactPerson: string;
  phone: string;
  email: string;
  turnaroundDays: number;
  status: 'Active' | 'Inactive';
}

export type LabCaseCategory =
  | 'Crowns'
  | 'Bridges'
  | 'Dentures'
  | 'Retainers'
  | 'Orthodontic Appliances'
  | 'Implant Restorations'
  | 'Other Custom Dental Work';

export type LabCaseStatus =
  | 'Draft'
  | 'Sent to Lab — Demo'
  | 'In Progress'
  | 'Awaiting Delivery'
  | 'Received'
  | 'Adjustment Requested'
  | 'Administratively Closed';

export interface DentalLabCase extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  dentistId: string;
  labId: string;
  planId?: string;
  planItemId?: string;
  category: LabCaseCategory;
  toothNumber?: number;
  workDescription: string;
  materialDescription: string;
  shadeDescription?: string;
  sentDate: string;
  expectedDeliveryDate: string;
  receivedDate?: string;
  labCostPaise: number;
  fittingAppointmentId?: string;
  notes?: string;
  history: { date: string; status: LabCaseStatus; note: string }[];
  status: LabCaseStatus;
}

export type SterilizationStatus =
  | 'Record Pending'
  | 'Record In Progress'
  | 'Documentation Completed'
  | 'Review Required'
  | 'Archived';

export interface SterilizationRecord extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  instrumentSet: string;
  equipmentReference: string;
  cycleReference: string;
  operator: string;
  startDateTime: string;
  endDateTime?: string;
  processNotes: string;
  status: SterilizationStatus;
}

export type EquipmentStatus =
  | 'Available'
  | 'In Use'
  | 'Maintenance Scheduled'
  | 'Under Maintenance'
  | 'Out of Service'
  | 'Retired';

export interface Equipment extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  name: string;
  category:
    | 'Dental Chairs'
    | 'Imaging Equipment'
    | 'Compressors'
    | 'Sterilization Equipment'
    | 'Dental Laboratory Equipment'
    | 'Computers'
    | 'Other Clinic Assets';
  manufacturer: string;
  model: string;
  serialReference: string;
  location: string;
  chairId?: string;
  purchaseDate: string;
  purchaseCostPaise: number;
  warrantyEndDate?: string;
  nextServiceDate: string;
  assignedTechnician?: string;
  notes?: string;
  maintenanceHistory: {
    id: string;
    date: string;
    type: string;
    notes: string;
    costPaise: number;
    technician: string;
  }[];
  status: EquipmentStatus;
}

export type EstimateStatus =
  | 'Draft'
  | 'Shared — Demo'
  | 'Accepted — Demo'
  | 'Partially Accepted — Demo'
  | 'Declined — Demo'
  | 'Expired'
  | 'Converted to Invoice';

export interface TreatmentEstimateItem {
  id: string;
  planItemId?: string;
  procedureId?: string;
  description: string;
  toothNumber?: number;
  quantity: number;
  unitPricePaise: number;
  discountPaise: number;
  taxRatePercent: number;
  lineTotalPaise: number;
  accepted?: boolean;
  invoiced?: boolean;
}

export interface TreatmentEstimate extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  dentistId: string;
  planId?: string;
  validUntil: string;
  items: TreatmentEstimateItem[];
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  totalPaise: number;
  installmentCount?: number;
  notes?: string;
  status: EstimateStatus;
}

export type InvoiceStatus =
  | 'Draft'
  | 'Issued'
  | 'Partially Paid'
  | 'Paid'
  | 'Overdue'
  | 'Cancelled'
  | 'Credited';

export interface InvoiceLine {
  id: string;
  sourceType?: 'consultation' | 'plan_item' | 'session' | 'estimate_item' | 'manual';
  sourceId?: string;
  category: string;
  description: string;
  toothNumber?: number;
  quantity: number;
  unitPricePaise: number;
  discountPaise: number;
  taxRatePercent: number;
  netAmountPaise: number;
  taxPaise: number;
  totalPaise: number;
}

export interface Invoice extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  dentistId?: string;
  consultationId?: string;
  planId?: string;
  estimateId?: string;
  invoiceDate: string;
  dueDate: string;
  lines: InvoiceLine[];
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  totalPaise: number;
  paidAmountPaise: number;
  creditAmountPaise: number;
  outstandingPaise: number;
  notes?: string;
  status: InvoiceStatus;
}

export type PaymentMethod =
  | 'Cash — Demo'
  | 'UPI — Simulated'
  | 'Card — Simulated'
  | 'Bank Transfer — Simulated'
  | 'Patient Advance'
  | 'Insurance Allocation — Simulated';

export interface Payment extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  invoiceId?: string; // undefined => unallocated advance
  amountPaise: number;
  refundedPaise: number;
  paymentDate: string;
  method: PaymentMethod;
  transactionReference?: string;
  receivedBy: string;
  notes?: string;
  status: 'Completed' | 'Refunded' | 'Partially Refunded' | 'Cancelled';
}

export interface CreditNote extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  invoiceId: string;
  amountPaise: number;
  reason: string;
  date: string;
  status: 'Issued' | 'Applied';
}

export interface InstallmentPlan extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  invoiceId?: string;
  estimateId?: string;
  totalAmountPaise: number;
  advanceAmountPaise: number;
  installments: {
    id: string;
    number: number;
    dueDate: string;
    amountPaise: number;
    paidPaise: number;
    status: 'Upcoming' | 'Due' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled';
  }[];
  status: 'Active' | 'Completed' | 'Cancelled';
}

export interface InsuranceClaim extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId: string;
  invoiceId: string;
  insurerName: string;
  policyReference: string;
  claimedAmountPaise: number;
  approvedAmountPaise: number;
  settledAmountPaise: number;
  submissionDate: string;
  notes?: string;
  status:
    | 'Draft'
    | 'Submitted — Demo'
    | 'Under Review'
    | 'Additional Information Required'
    | 'Approved'
    | 'Partially Approved'
    | 'Rejected'
    | 'Settled'
    | 'Closed';
}

export type InventoryCategory =
  | 'Restorative Materials'
  | 'Impression Materials'
  | 'Dental Instruments'
  | 'Orthodontic Components'
  | 'Implant Components'
  | 'General Consumables'
  | 'Protective Equipment'
  | 'Sterilization Supplies'
  | 'Laboratory Materials'
  | 'Office Supplies'
  | 'Medicines';

export interface InventoryItem extends BaseEntity {
  referenceNumber: string;
  sku: string;
  name: string;
  category: InventoryCategory;
  isMedicine: boolean;
  productForm?: string;
  description: string;
  unitOfMeasure: string;
  stockLocation: string;
  availableQuantity: number;
  reorderLevel: number;
  unitCostPaise: number;
  sellingPricePaise?: number;
  supplierId?: string;
  batchTracked: boolean;
  status: 'Active' | 'Archived';
}

export interface InventoryBatch extends BaseEntity {
  itemId: string;
  branchId: string;
  batchNumber: string;
  quantity: number;
  expiryDate?: string;
  unitCostPaise: number;
  receivedDate: string;
  status: 'Active' | 'Expired' | 'Exhausted';
}

export type StockMovementType =
  | 'Opening Balance'
  | 'Purchase Receipt'
  | 'Treatment Session Issue'
  | 'General Consumption'
  | 'Stock Transfer'
  | 'Adjustment'
  | 'Return'
  | 'Write-off';

export interface StockMovement extends BaseEntity {
  itemId: string;
  batchId?: string;
  branchId: string;
  type: StockMovementType;
  quantityDelta: number; // positive or negative
  balanceAfter: number;
  referenceId?: string;
  reason?: string;
  date: string;
  recordedBy: string;
}

export interface Supplier extends BaseEntity {
  referenceNumber: string;
  name: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  paymentTerms: string;
  outstandingPaise: number;
  notes?: string;
  status: 'Active' | 'Inactive';
}

export type PurchaseOrderStatus =
  | 'Draft'
  | 'Submitted'
  | 'Approved'
  | 'Rejected'
  | 'Ordered'
  | 'Partially Received'
  | 'Received'
  | 'Closed'
  | 'Cancelled';

export interface PurchaseOrder extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  supplierId: string;
  orderDate: string;
  expectedDeliveryDate: string;
  items: {
    id: string;
    inventoryItemId: string;
    itemName: string;
    orderedQty: number;
    receivedQty: number;
    unitPricePaise: number;
    taxRatePercent: number;
    lineTotalPaise: number;
  }[];
  totalAmountPaise: number;
  notes?: string;
  status: PurchaseOrderStatus;
}

export interface Expense extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  category:
    | 'Clinic Rent'
    | 'Electricity'
    | 'Water'
    | 'Staff Salaries'
    | 'Dental Materials'
    | 'Laboratory Charges'
    | 'Equipment Maintenance'
    | 'Marketing'
    | 'Office Supplies'
    | 'Cleaning'
    | 'Administrative Expenses';
  description: string;
  date: string;
  amountPaise: number;
  payee: string;
  paymentMethod: PaymentMethod;
  receiptReference?: string;
  sourceType?: 'manual' | 'payroll' | 'lab' | 'supplier';
  sourceId?: string;
  notes?: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Paid' | 'Cancelled';
}

export interface Employee extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  name: string;
  designation: string;
  category:
    | 'Dentists'
    | 'Specialists'
    | 'Receptionists'
    | 'Dental Assistants'
    | 'Laboratory Coordinators'
    | 'Accountants'
    | 'Inventory Staff'
    | 'Administrative Staff'
    | 'Housekeeping Staff';
  employmentType: EmploymentType;
  shift: 'Morning (09:00–17:00)' | 'Afternoon (12:00–20:00)' | 'General (10:00–18:00)';
  joiningDate: string;
  phone: string;
  email: string;
  basicSalaryPaise: number;
  allowancesPaise: number;
  deductionsPaise: number;
  status: 'Active' | 'Inactive' | 'Archived';
}

export type AttendanceStatus =
  | 'Present'
  | 'Absent'
  | 'Half Day'
  | 'Approved Leave'
  | 'Weekly Off'
  | 'Holiday'
  | 'Not Recorded';

export interface AttendanceRecord extends BaseEntity {
  employeeId: string;
  branchId: string;
  date: string;
  shift: string;
  checkIn?: string;
  checkOut?: string;
  workedHours: number;
  status: AttendanceStatus;
  notes?: string;
}

export interface LeaveRequest extends BaseEntity {
  referenceNumber: string;
  employeeId: string;
  dentistId?: string;
  branchId: string;
  leaveType: 'Casual Leave' | 'Sick Leave' | 'Earned Leave' | 'Emergency Leave';
  startDate: string;
  endDate: string;
  halfDay?: boolean;
  reason: string;
  approver?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
}

export interface PayrollRecord extends BaseEntity {
  referenceNumber: string;
  employeeId: string;
  branchId: string;
  payPeriod: string; // YYYY-MM
  payableDays: number;
  basicSalaryPaise: number;
  allowancesPaise: number;
  grossPayPaise: number;
  deductionsPaise: number;
  netPayPaise: number;
  paidDate?: string;
  status: 'Draft' | 'Generated' | 'Approved' | 'Marked Paid' | 'Cancelled';
}

export interface FeedbackTicket extends BaseEntity {
  referenceNumber: string;
  branchId: string;
  patientId?: string;
  appointmentId?: string;
  category:
    | 'Appointment Experience'
    | 'Reception'
    | 'Waiting Time'
    | 'Billing'
    | 'Staff Communication'
    | 'Clinic Facilities'
    | 'Follow-up Coordination'
    | 'Other';
  rating: number; // 1-5
  comment: string;
  assignedStaff?: string;
  resolutionNotes?: string;
  date: string;
  status: 'Open' | 'Assigned' | 'Under Review' | 'Resolved' | 'Closed';
}

export interface AppNotification extends BaseEntity {
  title: string;
  message: string;
  category: 'appointments' | 'followUps' | 'inventory' | 'lab' | 'billing' | 'equipment' | 'hr';
  severity: 'info' | 'warning' | 'danger';
  linkTo?: string;
  dedupeKey?: string;
  read: boolean;
  dismissed: boolean;
}

export interface ActivityLog extends BaseEntity {
  timestamp: string;
  module: string;
  action: string;
  recordNumber?: string;
  userName: string;
  userRole: string;
  description: string;
}
