import type { RoleCode, RolePermissionMatrix } from './permissions';
import type { RoundingPolicy } from '@/utils/money';
import type { SupportedDateFormat, SupportedTimeFormat } from '@/utils/format';

export interface BaseEntity {
  id: string;
  referenceNumber?: string;
  branchId?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  archivedAt?: string | null;
  status: string;
  revision: number;
}

export interface HospitalProfile {
  id: string;
  name: string;
  hospitalType: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  contactNumber: string;
  email: string;
  website: string;
  invoiceDisplayName: string;
  adminLogoText: string;
  updatedAt: string;
}

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  city: string;
  address: string;
  workingHours: string;
  departmentIds: string[];
  isPrimary: boolean;
  status: 'Active' | 'Inactive';
}

export interface DemoUser extends BaseEntity {
  username: string;
  displayName: string;
  role: RoleCode;
  branchIds: string[];
  email: string;
  linkedDoctorId?: string;
  linkedEmployeeId?: string;
  status: 'Active' | 'Inactive';
}

export interface Department extends BaseEntity {
  code: string;
  name: string;
  description: string;
  headDoctorId?: string;
  floorLocation: string;
  extension: string;
  workingHours: string;
  associatedServices: string[];
  status: 'Active' | 'Inactive';
}

export interface Doctor extends BaseEntity {
  code: string;
  name: string;
  departmentId: string;
  specialization: string;
  qualification: string;
  experienceDescription: string;
  employmentType: 'Full-time' | 'Visiting' | 'Consultant';
  consultingRoom: string;
  consultationFeePaise: number;
  followUpFeePaise: number;
  workingDays: number[]; // 0=Sun..6=Sat
  sessionStart: string; // HH:mm
  sessionEnd: string; // HH:mm
  slotDurationMinutes: number;
  employeeId?: string;
  status: 'Active' | 'Inactive' | 'On Leave';
}

export interface Patient extends BaseEntity {
  referenceNumber: string; // POEAGE-PAT-000001
  firstName: string;
  lastName: string;
  fullName: string;
  dateOfBirth: string; // yyyy-MM-dd
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'Unknown';
  mobile: string;
  alternateContact?: string;
  street: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactMobile: string;
  occupation?: string;
  preferredLanguage?: string;
  registrationDate: string;
  notes?: string;
  status: 'Active' | 'Archived';
}

export type AppointmentStatus =
  | 'Scheduled'
  | 'Confirmed'
  | 'Checked In'
  | 'Waiting'
  | 'In Consultation'
  | 'Completed'
  | 'Cancelled'
  | 'No Show'
  | 'Rescheduled';

export interface Appointment extends BaseEntity {
  referenceNumber: string; // APT-YYYY-00001
  patientId: string;
  departmentId: string;
  doctorId: string;
  appointmentDate: string; // yyyy-MM-dd
  startTime: string; // HH:mm
  durationMinutes: number;
  visitType:
    | 'New Consultation'
    | 'Follow-up'
    | 'Review'
    | 'Specialist Consultation'
    | 'Diagnostic Appointment';
  bookingSource: 'Walk-in' | 'Reception' | 'Phone Enquiry — Demo' | 'Internal Referral';
  reason: string;
  notes?: string;
  linkedEncounterId?: string;
  rescheduleHistory?: Array<{
    fromDate: string;
    fromTime: string;
    toDate: string;
    toTime: string;
    changedAt: string;
    changedBy: string;
  }>;
  status: AppointmentStatus;
}

export type EncounterStatus =
  | 'Registered'
  | 'Waiting'
  | 'In Consultation'
  | 'Consultation Recorded'
  | 'Investigation Requested'
  | 'Billing Pending'
  | 'Completed'
  | 'Cancelled';

export interface Encounter extends BaseEntity {
  referenceNumber: string; // OPD-YYYY-00001
  queueToken: string;
  patientId: string;
  appointmentId?: string;
  departmentId: string;
  doctorId: string;
  visitDate: string;
  checkInTime: string;
  visitType: string;
  visitReason: string;
  consultationFeePaise: number;
  observationsText?: string;
  consultationNotes?: string;
  clinicalDocumentation?: string;
  followUpNotes?: string;
  invoiceId?: string;
  status: EncounterStatus;
}

export type EmergencyStatus =
  | 'Registered'
  | 'Awaiting Assessment'
  | 'Under Review'
  | 'Observation Recorded'
  | 'Admitted'
  | 'Referred'
  | 'Administratively Completed';

export interface EmergencyVisit extends BaseEntity {
  referenceNumber: string; // ER-YYYY-00001
  patientId?: string;
  tempPatientName?: string;
  tempAge?: number;
  tempGender?: string;
  arrivalDateTime: string;
  arrivalMethod: 'Walk-in' | 'Ambulance' | 'Referred' | 'Other';
  departmentId: string;
  doctorId?: string;
  manualPriorityLabel: 'Routine Admin' | 'Priority Admin' | 'Immediate Admin';
  bayOrBedLabel: string;
  notes?: string;
  linkedAdmissionId?: string;
  status: EmergencyStatus;
}

export interface Ward extends BaseEntity {
  code: string;
  name: string;
  category:
    | 'General Ward'
    | 'Private'
    | 'Semi-Private'
    | 'Paediatric'
    | 'Maternity'
    | 'ICU Area'
    | 'Emergency Observation';
  floor: string;
  defaultDailyChargePaise: number;
  status: 'Active' | 'Inactive';
}

export interface Room extends BaseEntity {
  wardId: string;
  roomNumber: string;
  category: string;
  dailyChargePaise: number;
  status: 'Active' | 'Inactive';
}

export type BedStatus =
  | 'Available'
  | 'Reserved'
  | 'Occupied'
  | 'Cleaning'
  | 'Maintenance'
  | 'Inactive';

export interface Bed extends BaseEntity {
  bedNumber: string;
  wardId: string;
  roomId: string;
  dailyChargePaise: number;
  currentAdmissionId?: string | null;
  currentPatientId?: string | null;
  assignedConsultantId?: string | null;
  status: BedStatus;
}

export type AdmissionStatus =
  | 'Planned'
  | 'Admitted'
  | 'In Transfer'
  | 'Discharge Planned'
  | 'Discharged'
  | 'Cancelled';

export interface Admission extends BaseEntity {
  referenceNumber: string; // IPD-YYYY-00001
  patientId: string;
  sourceEncounterId?: string;
  admissionType: 'Planned' | 'Emergency' | 'OPD Referral' | 'Internal Transfer';
  departmentId: string;
  doctorId: string;
  wardId: string;
  roomCategory: string;
  bedId: string;
  admissionDateTime: string;
  expectedDischargeDate?: string;
  actualDischargeDateTime?: string;
  attendantContact?: string;
  billingCategory: 'Self-Pay' | 'Insurance — Demo' | 'Corporate — Demo';
  insuranceReference?: string;
  notes?: string;
  doctorNotes?: string;
  invoiceId?: string;
  status: AdmissionStatus;
}

export interface BedAssignment extends BaseEntity {
  admissionId: string;
  patientId: string;
  wardId: string;
  bedId: string;
  assignedAt: string;
  releasedAt?: string;
  dailyChargePaise: number;
  reason: string;
  status: 'Active' | 'Transferred' | 'Released';
}

export interface NursingObservation extends BaseEntity {
  admissionId: string;
  patientId: string;
  recordedAt: string;
  recordedByStaff: string;
  temperatureText?: string;
  pulseText?: string;
  bloodPressureText?: string;
  respiratoryRateText?: string;
  spo2Text?: string;
  notes?: string;
  status: 'Recorded';
}

export interface NursingTask extends BaseEntity {
  admissionId?: string;
  patientId?: string;
  wardId?: string;
  title: string;
  taskCategory:
    | 'Documentation Pending'
    | 'Record Review'
    | 'Ward Handover'
    | 'Patient Transfer Coordination'
    | 'Discharge Preparation';
  assignedNurse: string;
  dueDateTime: string;
  priorityLabel: 'Low' | 'Medium' | 'High';
  notes?: string;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
}

export interface ShiftHandover extends BaseEntity {
  wardId: string;
  outgoingStaff: string;
  incomingStaff: string;
  shiftPeriod: string;
  handoverDate: string;
  patientReferences: string[];
  administrativeNotes: string;
  openTaskCount: number;
  status: 'Recorded';
}

export interface MedicalRecord extends BaseEntity {
  patientId: string;
  encounterId?: string;
  admissionId?: string;
  recordDate: string;
  recordType:
    | 'Medical History'
    | 'Encounter Note'
    | 'Examination Documentation'
    | 'Observation'
    | 'Diagnosis Text'
    | 'Discharge Summary'
    | 'Follow-up Plan';
  authorName: string;
  title: string;
  content: string;
  parentRecordId?: string;
  status: 'Draft' | 'Recorded' | 'Revised' | 'Archived';
}

export interface PrescriptionItem {
  id: string;
  medicineId: string;
  medicineName: string;
  strengthText: string;
  dosageText: string;
  frequencyText: string;
  durationText: string;
  quantity: number;
  dispensedQuantity: number;
  notes?: string;
}

export interface Prescription extends BaseEntity {
  referenceNumber: string; // RX-YYYY-00001
  patientId: string;
  encounterId?: string;
  admissionId?: string;
  doctorId: string;
  prescriptionDate: string;
  items: PrescriptionItem[];
  notes?: string;
  status:
    | 'Draft'
    | 'Recorded'
    | 'Pending Dispensing'
    | 'Partially Dispensed'
    | 'Dispensed'
    | 'Cancelled';
}

export interface Referral extends BaseEntity {
  referenceNumber: string; // REF-YYYY-00001
  patientId: string;
  sourceEncounterId?: string;
  referringDoctorId: string;
  referralType: 'Internal' | 'External — Demo';
  receivingDepartmentId?: string;
  receivingDoctorId?: string;
  externalFacilityName?: string;
  reason: string;
  notes?: string;
  linkedAppointmentId?: string;
  referralDate: string;
  status: 'Requested' | 'Scheduled' | 'Acknowledged' | 'Completed' | 'Cancelled';
}

export interface LabTest extends BaseEntity {
  code: string;
  name: string;
  category:
    | 'Haematology'
    | 'Biochemistry'
    | 'Microbiology'
    | 'Clinical Pathology'
    | 'Immunology'
    | 'Other Investigations';
  sampleType: string;
  pricePaise: number;
  turnaroundHours: number;
  status: 'Active' | 'Inactive';
}

export type LabRequestStatus =
  | 'Requested'
  | 'Sample Pending'
  | 'Sample Recorded'
  | 'Processing'
  | 'Result Draft'
  | 'Report Reviewed'
  | 'Completed'
  | 'Cancelled';

export interface LabRequest extends BaseEntity {
  referenceNumber: string; // LAB-YYYY-00001
  sampleId: string;
  patientId: string;
  doctorId: string;
  encounterId?: string;
  admissionId?: string;
  requestDate: string;
  priorityLabel: 'Routine' | 'Priority';
  notes?: string;
  invoiceId?: string;
  billedToInvoice: boolean;
  status: LabRequestStatus;
}

export interface LabRequestItem extends BaseEntity {
  labRequestId: string;
  labTestId: string;
  testName: string;
  pricePaise: number;
  resultText?: string;
  unitsText?: string;
  resultNotes?: string;
  recordedBy?: string;
  recordedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  status: 'Pending' | 'Result Draft' | 'Reviewed' | 'Completed';
}

export interface ImagingService extends BaseEntity {
  code: string;
  name: string;
  category: 'X-Ray' | 'Ultrasound' | 'CT' | 'MRI' | 'Other Imaging Services';
  pricePaise: number;
  turnaroundHours: number;
  status: 'Active' | 'Inactive';
}

export type ImagingStatus =
  | 'Requested'
  | 'Scheduled'
  | 'In Progress'
  | 'Study Recorded'
  | 'Report Pending'
  | 'Completed'
  | 'Cancelled';

export interface ImagingRequest extends BaseEntity {
  referenceNumber: string; // RAD-YYYY-00001
  patientId: string;
  doctorId: string;
  encounterId?: string;
  admissionId?: string;
  imagingServiceId: string;
  serviceName: string;
  imagingCategory: string;
  scheduledDateTime?: string;
  assignedTechnician?: string;
  pricePaise: number;
  notes?: string;
  reportText?: string;
  reportedBy?: string;
  reportedAt?: string;
  attachmentIds?: string[];
  invoiceId?: string;
  billedToInvoice: boolean;
  status: ImagingStatus;
}

export interface OperationTheatre extends BaseEntity {
  code: string;
  name: string;
  floor: string;
  hourlyChargePaise: number;
  status: 'Active' | 'Maintenance' | 'Inactive';
}

export interface ProcedureBooking extends BaseEntity {
  referenceNumber: string; // OT-YYYY-00001
  patientId: string;
  admissionId?: string;
  procedureDescription: string;
  departmentId: string;
  doctorId: string;
  assignedPersonnel: string[];
  theatreId: string;
  bookingDate: string; // yyyy-MM-dd
  startTime: string; // HH:mm
  expectedDurationMinutes: number;
  actualStartTime?: string;
  actualEndTime?: string;
  chargePaise: number;
  billedToInvoice: boolean;
  invoiceId?: string;
  notes?: string;
  status: 'Requested' | 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled' | 'Rescheduled';
}

export interface DischargeRecord extends BaseEntity {
  referenceNumber: string; // DIS-YYYY-00001
  admissionId: string;
  patientId: string;
  doctorId: string;
  wardId: string;
  bedId: string;
  admissionDateTime: string;
  dischargeDateTime: string;
  lengthOfStayDays: number;
  dischargeSummaryText: string;
  followUpDocumentation: string;
  invoiceId?: string;
  bedReleasedToCleaning: boolean;
  status:
    | 'Planned'
    | 'Documentation Pending'
    | 'Administrative Review'
    | 'Discharge Recorded'
    | 'Completed';
}

export interface InventoryItem extends BaseEntity {
  sku: string;
  name: string;
  kind: 'Medicine' | 'General';
  category: string;
  form?: string;
  unit: string;
  manufacturer?: string;
  storeLocation: string;
  reorderLevel: number;
  purchasePricePaise: number;
  sellingPricePaise: number;
  preferredSupplierId?: string;
  availableQuantity: number;
  reservedQuantity: number;
  status: 'Active' | 'Inactive';
}

export interface InventoryBatch extends BaseEntity {
  itemId: string;
  batchNumber: string;
  supplierId?: string;
  receivedDate: string;
  expiryDate?: string;
  purchasedQuantity: number;
  availableQuantity: number;
  purchasePricePaise: number;
  sellingPricePaise: number;
  storeLocation: string;
  status: 'Active' | 'Depleted' | 'Expired' | 'Quarantined';
}

export type StockMovementType =
  | 'Opening Balance'
  | 'Purchase Receipt'
  | 'Department Issue'
  | 'Transfer In'
  | 'Transfer Out'
  | 'Adjustment'
  | 'Return'
  | 'Write-off'
  | 'Pharmacy Sale';

export interface StockMovement extends BaseEntity {
  itemId: string;
  batchId?: string;
  movementType: StockMovementType;
  quantityDelta: number; // + for in, - for out
  balanceAfter: number;
  unitCostPaise: number;
  storeLocation: string;
  referenceId?: string;
  reason: string;
  movementDate: string;
  status: 'Posted';
}

export interface Supplier extends BaseEntity {
  code: string;
  name: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  paymentTerms: string;
  outstandingBalancePaise: number;
  lastPurchaseDate?: string;
  notes?: string;
  status: 'Active' | 'Inactive';
}

export interface PurchaseOrderItem {
  id: string;
  itemId: string;
  itemName: string;
  orderedQty: number;
  receivedQty: number;
  unitCostPaise: number;
  discountPaise: number;
  taxRatePercent: number;
}

export interface PurchaseOrder extends BaseEntity {
  referenceNumber: string; // PO-YYYY-00001
  supplierId: string;
  destinationStore: string;
  orderDate: string;
  expectedDeliveryDate: string;
  items: PurchaseOrderItem[];
  additionalChargesPaise: number;
  totalAmountPaise: number;
  notes?: string;
  status:
    | 'Draft'
    | 'Submitted'
    | 'Approved'
    | 'Rejected'
    | 'Ordered'
    | 'Partially Received'
    | 'Received'
    | 'Closed'
    | 'Cancelled';
}

export interface GoodsReceipt extends BaseEntity {
  referenceNumber: string;
  purchaseOrderId: string;
  supplierId: string;
  receivedDate: string;
  storeLocation: string;
  items: Array<{
    poItemId: string;
    itemId: string;
    quantityReceived: number;
    batchNumber: string;
    expiryDate?: string;
    unitCostPaise: number;
  }>;
  notes?: string;
  status: 'Recorded';
}

export interface SupplierBill extends BaseEntity {
  referenceNumber: string;
  supplierId: string;
  purchaseOrderId?: string;
  goodsReceiptId?: string;
  billDate: string;
  dueDate: string;
  totalAmountPaise: number;
  paidAmountPaise: number;
  status: 'Open' | 'Partially Paid' | 'Paid';
}

export interface PharmacySaleItem {
  id: string;
  itemId: string;
  itemName: string;
  batchId: string;
  batchNumber: string;
  quantity: number;
  returnedQuantity: number;
  unitPricePaise: number;
  discountPaise: number;
  taxRatePercent: number;
  lineTotalPaise: number;
}

export interface PharmacySale extends BaseEntity {
  referenceNumber: string;
  patientId?: string;
  prescriptionId?: string;
  saleDate: string;
  items: PharmacySaleItem[];
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  netAmountPaise: number;
  paymentMethod: string;
  invoiceId?: string;
  status: 'Completed' | 'Partially Returned' | 'Returned' | 'Cancelled';
}

export interface PharmacyReturn extends BaseEntity {
  referenceNumber: string;
  pharmacySaleId: string;
  returnDate: string;
  items: Array<{
    saleItemId: string;
    itemId: string;
    batchId: string;
    quantityReturned: number;
    refundAmountPaise: number;
    disposition: 'Restock' | 'Quarantine';
  }>;
  totalRefundPaise: number;
  reason: string;
  status: 'Processed';
}

export type BillableCategory =
  | 'Registration'
  | 'Consultation'
  | 'Room Charges'
  | 'Laboratory'
  | 'Radiology'
  | 'Pharmacy'
  | 'Procedures'
  | 'Ambulance'
  | 'Administrative Services'
  | 'Other Configured Services';

export interface ServiceCatalogueItem extends BaseEntity {
  code: string;
  name: string;
  category: BillableCategory;
  departmentId?: string;
  defaultPricePaise: number;
  taxRatePercent: number;
  status: 'Active' | 'Inactive';
}

export interface InvoiceLine {
  id: string;
  serviceItemId?: string;
  sourceRefKey?: string; // prevents duplicate charging e.g. lab:<id>
  category: BillableCategory;
  description: string;
  quantity: number;
  unitPricePaise: number;
  discountPaise: number;
  taxRatePercent: number;
  lineSubtotalPaise: number;
  taxAmountPaise: number;
  lineTotalPaise: number;
}

export type InvoiceStatus =
  | 'Draft'
  | 'Issued'
  | 'Partially Paid'
  | 'Paid'
  | 'Overdue'
  | 'Cancelled'
  | 'Credited';

export interface Invoice extends BaseEntity {
  referenceNumber: string; // INV-YYYY-00001
  patientId: string;
  encounterId?: string;
  admissionId?: string;
  departmentId?: string;
  invoiceDate: string;
  dueDate: string;
  category: BillableCategory;
  lines: InvoiceLine[];
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  roundOffPaise: number;
  netAmountPaise: number;
  paidAmountPaise: number;
  creditAmountPaise: number;
  balancePaise: number;
  paymentTerms: string;
  notes?: string;
  status: InvoiceStatus;
}

export type PaymentMethod =
  | 'Cash'
  | 'UPI — Simulated'
  | 'Card — Simulated'
  | 'Bank Transfer — Simulated'
  | 'Insurance Allocation — Simulated'
  | 'Advance Balance';

export interface Payment extends BaseEntity {
  referenceNumber: string; // RCT-YYYY-00001
  patientId: string;
  invoiceId?: string;
  paymentDate: string;
  amountPaise: number;
  allocatedAmountPaise: number;
  unallocatedAdvancePaise: number;
  paymentMethod: PaymentMethod;
  transactionReference?: string;
  counterId?: string;
  counterSessionId?: string;
  receivedBy: string;
  notes?: string;
  status: 'Completed' | 'Refunded' | 'Reversed';
}

export interface PaymentAllocation extends BaseEntity {
  paymentId: string;
  invoiceId: string;
  amountPaise: number;
  allocatedAt: string;
  status: 'Active' | 'Reversed';
}

export interface Refund extends BaseEntity {
  referenceNumber: string;
  paymentId: string;
  invoiceId?: string;
  patientId: string;
  refundDate: string;
  amountPaise: number;
  refundMethod: PaymentMethod;
  reason: string;
  status: 'Processed';
}

export interface CreditNote extends BaseEntity {
  referenceNumber: string; // CN-YYYY-00001
  invoiceId: string;
  patientId: string;
  creditDate: string;
  amountPaise: number;
  reason: string;
  status: 'Applied';
}

export interface InsuranceProvider extends BaseEntity {
  code: string;
  name: string;
  type: 'Insurer' | 'TPA';
  contactPerson: string;
  phone: string;
  email: string;
  status: 'Active' | 'Inactive';
}

export type ClaimStatus =
  | 'Draft'
  | 'Submitted — Demo'
  | 'Under Review'
  | 'Information Requested'
  | 'Partially Approved'
  | 'Approved'
  | 'Rejected'
  | 'Settled'
  | 'Closed';

export interface InsuranceClaim extends BaseEntity {
  referenceNumber: string; // CLM-YYYY-00001
  patientId: string;
  admissionId?: string;
  invoiceId?: string;
  providerId: string;
  policyReference: string;
  memberReference: string;
  coverageDescription: string;
  claimedAmountPaise: number;
  approvedAmountPaise: number;
  settledAmountPaise: number;
  notes?: string;
  status: ClaimStatus;
}

export interface InsuranceSettlement extends BaseEntity {
  claimId: string;
  invoiceId?: string;
  settlementDate: string;
  amountPaise: number;
  referenceText: string;
  paymentId?: string;
  status: 'Settled';
}

export interface Expense extends BaseEntity {
  referenceNumber: string; // EXP-YYYY-00001
  category:
    | 'Salaries'
    | 'Rent'
    | 'Electricity'
    | 'Water'
    | 'Maintenance'
    | 'Medical Supplies'
    | 'General Supplies'
    | 'Equipment'
    | 'Housekeeping'
    | 'Transportation'
    | 'Administrative Expenses';
  description: string;
  departmentId?: string;
  expenseDate: string;
  amountPaise: number;
  payee: string;
  paymentMethod: PaymentMethod;
  receiptReference?: string;
  notes?: string;
  approvedBy?: string;
  paidAt?: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Paid' | 'Cancelled';
}

export interface CashCounter extends BaseEntity {
  code: string;
  name: string;
  location: string;
  status: 'Active' | 'Inactive';
}

export interface CashCounterSession extends BaseEntity {
  counterId: string;
  openedBy: string;
  openedAt: string;
  openingBalancePaise: number;
  cashReceiptsPaise: number;
  cashExpensesPaise: number;
  cashRefundsPaise: number;
  expectedClosingPaise: number;
  countedClosingPaise?: number;
  differencePaise?: number;
  closedBy?: string;
  closedAt?: string;
  notes?: string;
  status: 'Open' | 'Closed';
}

export interface Employee extends BaseEntity {
  referenceNumber: string; // EMP-00001
  name: string;
  designation: string;
  staffCategory:
    | 'Doctors'
    | 'Nurses'
    | 'Receptionists'
    | 'Pharmacists'
    | 'Laboratory Staff'
    | 'Radiology Staff'
    | 'Accountants'
    | 'Administrative Staff'
    | 'Housekeeping Staff'
    | 'Technicians'
    | 'Drivers'
    | 'Security Staff';
  departmentId: string;
  employmentType: 'Full-time' | 'Part-time' | 'Contract';
  shiftId: string;
  joiningDate: string;
  phone: string;
  email: string;
  basicSalaryPaise: number;
  allowancesPaise: number;
  defaultDeductionsPaise: number;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export interface Shift extends BaseEntity {
  name: string;
  type: 'Morning' | 'Evening' | 'Night' | 'General' | 'Custom';
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  isOvernight: boolean;
  standardMinutes: number;
  status: 'Active' | 'Inactive';
}

export type AttendanceStatus =
  | 'Present'
  | 'Absent'
  | 'Half Day'
  | 'Approved Leave'
  | 'Weekly Off'
  | 'Holiday'
  | 'Not Recorded';

export interface Attendance extends BaseEntity {
  employeeId: string;
  attendanceDate: string; // yyyy-MM-dd
  shiftId: string;
  checkInTime?: string; // HH:mm
  checkOutTime?: string; // HH:mm
  workedMinutes: number;
  notes?: string;
  correctionHistory?: Array<{
    previousStatus: AttendanceStatus;
    newStatus: AttendanceStatus;
    changedBy: string;
    changedAt: string;
    reason: string;
  }>;
  status: AttendanceStatus;
}

export interface LeaveRequest extends BaseEntity {
  employeeId: string;
  doctorId?: string;
  leaveType: 'Casual Leave' | 'Earned Leave' | 'Sick Leave — Demo' | 'Unpaid Leave';
  startDate: string;
  endDate: string;
  isHalfDay: boolean;
  daysCount: number;
  reason: string;
  reviewerName?: string;
  reviewedAt?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
}

export interface PayrollRecord extends BaseEntity {
  employeeId: string;
  payPeriod: string; // YYYY-MM
  payableDays: number;
  unpaidLeaveDays: number;
  basicSalaryPaise: number;
  allowancesPaise: number;
  manualAdjustmentPaise: number;
  grossPayPaise: number;
  deductionsPaise: number;
  netPayPaise: number;
  paidAt?: string;
  status: 'Draft' | 'Generated' | 'Approved' | 'Marked Paid' | 'Cancelled';
}

export interface Asset extends BaseEntity {
  referenceNumber: string; // AST-00001
  name: string;
  category: string;
  manufacturer: string;
  model: string;
  serialReference: string;
  departmentId: string;
  location: string;
  purchaseDate: string;
  purchaseCostPaise: number;
  warrantyEndDate: string;
  maintenanceIntervalDays: number;
  nextMaintenanceDate: string;
  assignedTechnician?: string;
  notes?: string;
  status: 'Available' | 'In Use' | 'Under Maintenance' | 'Out of Service' | 'Retired';
}

export interface MaintenanceTask extends BaseEntity {
  assetId: string;
  scheduledDate: string;
  completedDate?: string;
  assignedTechnician: string;
  costPaise: number;
  description: string;
  completionNotes?: string;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
}

export interface Ambulance extends BaseEntity {
  vehicleNumber: string;
  vehicleModel: string;
  driverEmployeeId?: string;
  driverName: string;
  baseRatePaise: number;
  status: 'Available' | 'Assigned' | 'In Transit — Demo' | 'Maintenance';
}

export interface AmbulanceTrip extends BaseEntity {
  referenceNumber: string;
  ambulanceId: string;
  driverEmployeeId?: string;
  driverName: string;
  patientId?: string;
  pickupLocation: string;
  destination: string;
  scheduledDateTime: string;
  tripCategory: 'Patient Transfer — Demo' | 'Emergency Pickup — Demo' | 'Inter-Branch';
  chargePaise: number;
  notes?: string;
  status: 'Assigned' | 'In Transit — Demo' | 'Completed' | 'Cancelled';
}

export interface HousekeepingTask extends BaseEntity {
  referenceNumber: string;
  wardId: string;
  bedId?: string;
  roomLabel?: string;
  taskType:
    | 'Bed Turnover'
    | 'General Cleaning'
    | 'Room Cleaning'
    | 'Administrative Maintenance Request';
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  requestedAt: string;
  dueAt: string;
  completedAt?: string;
  notes?: string;
  status: 'Pending' | 'Assigned' | 'In Progress' | 'Completed' | 'Cancelled';
}

export interface FeedbackTicket extends BaseEntity {
  referenceNumber: string;
  patientId?: string;
  patientReferenceName: string;
  departmentId?: string;
  category:
    | 'Reception'
    | 'Waiting Time'
    | 'Billing'
    | 'Pharmacy'
    | 'Ward Experience'
    | 'Facilities'
    | 'Staff Communication'
    | 'Other';
  submittedDate: string;
  assignedEmployeeName?: string;
  rating: number; // 1..5
  comments: string;
  internalNotes?: string;
  status: 'Open' | 'Assigned' | 'Under Review' | 'Resolved' | 'Closed';
}

export interface AppNotification {
  id: string;
  dedupeKey: string;
  category:
    | 'Appointment'
    | 'Investigation'
    | 'Inventory'
    | 'Finance'
    | 'HR'
    | 'Maintenance'
    | 'Inpatient'
    | 'Housekeeping';
  title: string;
  message: string;
  route: string;
  severity: 'info' | 'warning' | 'danger';
  read: boolean;
  dismissed: boolean;
  branchId?: string;
  createdAt: string;
}

export interface Attachment {
  id: string;
  entityType: string;
  entityId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  module: string;
  action: string;
  recordId: string;
  recordReference: string;
  demoUser: string;
  role: RoleCode;
  branchId?: string;
  summary: string;
  route?: string;
}

export interface ReferenceCounter {
  key: string; // e.g. patient, appointment_2026
  prefix: string;
  year?: number;
  lastSequence: number;
}

export interface AppSettings {
  id: 'singleton';
  prefixes: {
    patient: string;
    appointment: string;
    opd: string;
    admission: string;
    emergency: string;
    lab: string;
    radiology: string;
    prescription: string;
    invoice: string;
    receipt: string;
    creditNote: string;
    purchaseOrder: string;
    employee: string;
    asset: string;
    discharge: string;
  };
  appointments: {
    defaultSlotDuration: number;
    bookingWindowDays: number;
    reminderLeadHours: number;
  };
  patients: {
    requireEmergencyContact: boolean;
    duplicateWarningEnabled: boolean;
  };
  admissions: {
    roomChargePolicy: 'calendar_day' | '24_hour_block';
    autoCreateCleaningOnDischarge: boolean;
    allowBedReservation: boolean;
  };
  billing: {
    defaultPaymentTerms: string;
    defaultTaxRatePercent: number;
    roundingPolicy: RoundingPolicy;
    maxDiscountPercent: number;
    invoiceNotes: string;
    printFooter: string;
  };
  inventory: {
    defaultReorderThreshold: number;
    expiryReminderDays: number;
    requireAdjustmentApproval: boolean;
  };
  hr: {
    attendanceBasedPayroll: boolean;
    workingDaysPerMonth: number;
  };
  notifications: {
    appointmentReminders: boolean;
    stockReminders: boolean;
    expiryReminders: boolean;
    invoiceAlerts: boolean;
    maintenanceAlerts: boolean;
  };
  regional: {
    dateFormat: SupportedDateFormat;
    timeFormat: SupportedTimeFormat;
    timezone: 'Asia/Kolkata';
  };
  permissionsMatrix: RolePermissionMatrix;
  updatedAt: string;
}
