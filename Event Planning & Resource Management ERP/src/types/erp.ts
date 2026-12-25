import type { DemoRoleId } from '@/config/roles';

export interface BaseEntity {
  id: string;
  refNumber?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  branchId?: string;
  status: string;
  archivedAt?: string | null;
}

export interface Branch extends BaseEntity {
  name: string;
  city: string;
  state: string;
  code: string;
  address: string;
  phone: string;
  email: string;
  managerName: string;
}

export interface DemoUser extends BaseEntity {
  name: string;
  email: string;
  phone: string;
  roleId: DemoRoleId;
  designation: string;
  department: string;
  branchId: string;
  avatarInitials: string;
}

export type ClientCategory =
  | 'Corporate Client'
  | 'Individual Client'
  | 'Educational Institution'
  | 'Government or Public Organization'
  | 'Exhibition Organizer'
  | 'Association'
  | 'Entertainment Agency'
  | 'Event Partner';

export interface Client extends BaseEntity {
  refNumber: string;
  name: string;
  companyName: string;
  category: ClientCategory;
  contactPerson: string;
  phone: string;
  alternatePhone?: string;
  email: string;
  billingAddress: string;
  city: string;
  state: string;
  postalCode: string;
  gstin?: string;
  paymentTerms: string;
  accountManagerId: string;
  notes?: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface ClientContact {
  id: string;
  clientId: string;
  name: string;
  designation: string;
  phone: string;
  email: string;
  isPrimary: boolean;
}

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Requirement Collected'
  | 'Proposal Requested'
  | 'Quotation Sent'
  | 'Negotiation'
  | 'Client Approved'
  | 'Converted'
  | 'Lost'
  | 'Archived';

export type PipelineStage =
  | 'New'
  | 'Requirement Discussion'
  | 'Proposal Preparation'
  | 'Quotation Sent'
  | 'Negotiation'
  | 'Approved'
  | 'Won';

export interface Lead extends BaseEntity {
  refNumber: string;
  enquiryDate: string;
  clientName: string;
  organization: string;
  contactPerson: string;
  phone: string;
  email: string;
  eventType: string;
  eventTitle: string;
  preferredDate: string;
  alternativeDate?: string;
  venuePreference?: string;
  city: string;
  expectedGuests: number;
  budgetMinPaise: number;
  budgetMaxPaise: number;
  estimatedValuePaise: number;
  requiredServices: string[];
  eventBrief: string;
  leadSource: string;
  assignedExecutiveId: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  nextFollowUpDate?: string;
  lastInteractionDate?: string;
  pipelineStage: PipelineStage;
  status: LeadStatus;
  lostReason?: string;
  convertedClientId?: string;
  convertedEventId?: string;
  notes?: string;
}

export interface LeadActivity {
  id: string;
  leadId: string;
  type: 'Call' | 'Email' | 'Meeting' | 'Note' | 'Status Change';
  summary: string;
  createdAt: string;
  createdBy: string;
}

export interface LineItem {
  id: string;
  category: string;
  description: string;
  quantity: number;
  unit: string;
  unitRatePaise: number;
  discountType: 'percentage' | 'fixed';
  discountValue: number; // % (0-100) or paise
  taxRatePercent: number;
  lineTotalPaise: number;
}

export type QuotationStatus =
  | 'Draft'
  | 'Internal Review'
  | 'Ready'
  | 'Shared Manually'
  | 'Under Negotiation'
  | 'Approved'
  | 'Rejected'
  | 'Expired'
  | 'Converted';

export interface Quotation extends BaseEntity {
  refNumber: string;
  version: number;
  parentQuotationId?: string;
  clientId: string;
  leadId?: string;
  eventId?: string;
  eventTitle: string;
  eventType: string;
  eventDate: string;
  venueName?: string;
  expectedGuests: number;
  issueDate: string;
  validUntil: string;
  salesExecutiveId: string;
  paymentTerms: string;
  scopeDescription: string;
  termsAndConditions: string;
  items: LineItem[];
  subtotalPaise: number;
  discountTotalPaise: number;
  taxTotalPaise: number;
  grandTotalPaise: number;
  status: QuotationStatus;
  approvedAt?: string;
  rejectionReason?: string;
}

export type ContractStatus =
  | 'Draft'
  | 'Internal Review'
  | 'Client Review'
  | 'Approval Recorded'
  | 'Active'
  | 'Amended'
  | 'Completed'
  | 'Cancelled';

export interface ContractMilestone {
  id: string;
  title: string;
  percentage: number;
  amountPaise: number;
  dueDate: string;
  invoiced?: boolean;
}

export interface Contract extends BaseEntity {
  refNumber: string;
  clientId: string;
  eventId: string;
  quotationId?: string;
  title: string;
  contractValuePaise: number;
  agreementDate: string;
  startDate: string;
  endDate: string;
  depositRequiredPaise: number;
  depositRecordedPaise: number;
  scope: string;
  deliverables: string;
  includedServices: string;
  excludedServices: string;
  clientResponsibilities: string;
  venueResponsibilities: string;
  cancellationTerms: string;
  changeRequestTerms: string;
  milestones: ContractMilestone[];
  responsibleManagerId: string;
  remarks?: string;
  status: ContractStatus;
}

export type EventCategory =
  | 'Corporate Conference'
  | 'Annual General Meeting'
  | 'Product Launch'
  | 'Trade Exhibition'
  | 'Business Networking Event'
  | 'Wedding'
  | 'Reception'
  | 'College Cultural Festival'
  | 'Music Concert'
  | 'Award Ceremony'
  | 'Sports Event'
  | 'Community Festival'
  | 'Private Celebration'
  | 'Promotional Roadshow'
  | 'Government or Institutional Event';

export type EventStatus =
  | 'Draft'
  | 'Tentative'
  | 'Awaiting Approval'
  | 'Confirmed'
  | 'Planning'
  | 'Setup in Progress'
  | 'Ready'
  | 'Live'
  | 'Dismantling'
  | 'Completed'
  | 'Cancelled'
  | 'Archived';

export interface ReadinessItem {
  key: string;
  label: string;
  weight: number;
  completed: boolean;
  linkedModule: string;
  updatedAt?: string;
}

export interface EventRecord extends BaseEntity {
  refNumber: string;
  name: string;
  clientId: string;
  leadId?: string;
  quotationId?: string;
  category: EventCategory;
  description: string;
  objectives?: string;
  startDate: string;
  endDate: string;
  setupStart: string;
  setupEnd: string;
  dismantleStart: string;
  dismantleEnd: string;
  venueId?: string;
  city: string;
  expectedGuests: number;
  eventManagerId: string;
  productionManagerId?: string;
  coordinatorId?: string;
  salesExecutiveId?: string;
  requiredServices: string[];
  contractValuePaise: number;
  approvedBudgetPaise: number;
  depositRequiredPaise: number;
  status: EventStatus;
  readinessChecklist: ReadinessItem[];
  readinessOverrideReason?: string;
  closureExceptionReason?: string;
  operationalClosedAt?: string;
  financiallyClosedAt?: string;
  notes?: string;
}

export interface EventTemplate extends BaseEntity {
  name: string;
  category: EventCategory;
  description: string;
  phases: string[];
  defaultTasks: {
    title: string;
    phase: string;
    category: string;
    daysBeforeEvent: number;
    priority: 'Low' | 'Medium' | 'High' | 'Urgent';
    estimatedHours: number;
  }[];
  defaultMilestones: {
    title: string;
    daysBeforeEvent: number;
    priority: 'Low' | 'Medium' | 'High';
  }[];
  requiredServices: string[];
  equipmentRequirements: string[];
  crewRoles: string[];
  budgetCategories: string[];
  status: 'Active' | 'Archived';
}

export type MilestoneStatus = 'Not Started' | 'In Progress' | 'Waiting' | 'Blocked' | 'Completed' | 'Cancelled';

export interface EventMilestone extends BaseEntity {
  eventId: string;
  title: string;
  phase: string;
  startDate: string;
  dueDate: string;
  ownerId: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  dependencyIds: string[];
  completionCriteria?: string;
  completedAt?: string;
  status: MilestoneStatus;
}

export type TaskStatus = 'To Do' | 'In Progress' | 'Waiting for Approval' | 'Blocked' | 'Completed' | 'Cancelled';

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface EventTask extends BaseEntity {
  refNumber: string;
  eventId: string;
  title: string;
  phase: string;
  category: string;
  description?: string;
  assignedToId: string;
  supportingIds: string[];
  startDate: string;
  dueDate: string;
  estimatedHours: number;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  progress: number;
  dependencyIds: string[];
  subtasks: TaskSubtask[];
  notes?: string;
  status: TaskStatus;
  completedAt?: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export type SegmentStatus = 'Scheduled' | 'Standby' | 'In Progress' | 'Completed' | 'Delayed' | 'Skipped';

export interface RunOfShowSegment extends BaseEntity {
  eventId: string;
  sequence: number;
  title: string;
  description?: string;
  scheduledStart: string;
  plannedDurationMin: number;
  scheduledEnd: string;
  actualStart?: string;
  actualEnd?: string;
  stage: string;
  speakerOrPerformer?: string;
  coordinatorId?: string;
  audioCue?: string;
  lightingCue?: string;
  videoCue?: string;
  technicalInstructions?: string;
  contingencyNotes?: string;
  skipReason?: string;
  status: SegmentStatus;
}

export type IncidentStatus = 'Reported' | 'Assigned' | 'In Progress' | 'Resolved' | 'Closed';

export interface EventIncident extends BaseEntity {
  refNumber: string;
  eventId: string;
  title: string;
  category: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  location: string;
  reportedAt: string;
  assignedToId?: string;
  description: string;
  resolutionNotes?: string;
  resolvedAt?: string;
  status: IncidentStatus;
}

export interface EventChangeRequest extends BaseEntity {
  refNumber: string;
  eventId: string;
  source: 'Client' | 'Internal' | 'Venue' | 'Vendor';
  requestedBy: string;
  requestDate: string;
  category: string;
  existingScope: string;
  proposedChange: string;
  costImpactPaise: number;
  revenueImpactPaise: number;
  scheduleImpact?: string;
  resourceImpact?: string;
  vendorImpact?: string;
  reason: string;
  approvedBy?: string;
  approvedAt?: string;
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Approved' | 'Rejected' | 'Implemented' | 'Cancelled';
}

export interface EventRisk extends BaseEntity {
  refNumber: string;
  eventId: string;
  title: string;
  description: string;
  category: string;
  probability: number; // 1-5
  impact: number; // 1-5
  score: number;
  ownerId: string;
  mitigationNotes: string;
  contingencyNotes?: string;
  reviewDate: string;
  status: 'Identified' | 'Under Review' | 'Mitigation Planned' | 'Monitoring' | 'Resolved' | 'Closed';
}

export interface Venue extends BaseEntity {
  refNumber: string;
  name: string;
  category: string;
  address: string;
  city: string;
  contactPerson: string;
  phone: string;
  email: string;
  floorAreaSqFt: number;
  maxCapacity: number;
  theatreCapacity: number;
  classroomCapacity: number;
  banquetCapacity: number;
  indoorOutdoor: 'Indoor' | 'Outdoor' | 'Hybrid';
  parkingAvailable: boolean;
  parkingCapacity: number;
  accessibleEntrances: boolean;
  powerAvailability: string;
  stageDimensions: string;
  loadingAccess: string;
  greenRooms: number;
  airConditioned: boolean;
  internetAvailable: boolean;
  baseRentalRatePaise: number;
  depositRequiredPaise: number;
  allowedHours: string;
  restrictions?: string;
  notes?: string;
  spaces: string[];
  status: 'Active' | 'Maintenance' | 'Inactive';
}

export type VenueReservationStatus =
  | 'Tentative Hold'
  | 'Requested'
  | 'Confirmed Internally'
  | 'Released'
  | 'Completed'
  | 'Cancelled';

export interface VenueReservation extends BaseEntity {
  refNumber: string;
  venueId: string;
  spaceName: string;
  eventId: string;
  reservationType: 'Full Day' | 'Multi-Day' | 'Half Day' | 'Setup Hold';
  setupStart: string;
  eventStart: string;
  eventEnd: string;
  dismantleEnd: string;
  rentalAmountPaise: number;
  depositRequiredPaise: number;
  depositRecordedPaise: number;
  coordinatorId: string;
  confirmationRef?: string;
  notes?: string;
  status: VenueReservationStatus;
}

export interface FloorPlanObject {
  id: string;
  type:
    | 'Stage'
    | 'LED Screen'
    | 'Registration Desk'
    | 'Guest Table'
    | 'Seating Row'
    | 'Exhibition Booth'
    | 'Buffet Counter'
    | 'Audio Console'
    | 'Lighting Console'
    | 'Entry'
    | 'Exit'
    | 'Equipment Zone'
    | 'Annotation';
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  seatCount?: number;
  color?: string;
}

export interface FloorPlan extends BaseEntity {
  name: string;
  venueId: string;
  eventId?: string;
  canvasWidth: number;
  canvasHeight: number;
  objects: FloorPlanObject[];
  notes?: string;
  status: 'Draft' | 'Review' | 'Approved';
}

export type GuestCategory =
  | 'General Attendee'
  | 'VIP'
  | 'Speaker'
  | 'Performer'
  | 'Sponsor'
  | 'Exhibitor'
  | 'Media'
  | 'Organizer'
  | 'Staff'
  | 'Invitee';

export interface Guest extends BaseEntity {
  refNumber: string;
  eventId: string;
  name: string;
  organization: string;
  designation?: string;
  phone: string;
  email: string;
  category: GuestCategory;
  invitationRef: string;
  invitationStatus: 'Not Sent' | 'Sent Manually' | 'Delivered';
  rsvpStatus: 'Pending' | 'Accepted' | 'Declined' | 'Maybe';
  registrationStatus: 'Registered' | 'Walk-In' | 'Cancelled';
  accompanyingGuests: number;
  mealPreference: 'Vegetarian' | 'Non-Vegetarian' | 'Jain' | 'Vegan' | 'No Preference';
  accessibilityNotes?: string;
  seatingZone?: string;
  tableOrRow?: string;
  seatNumber?: string;
  checkedIn: boolean;
  checkedInAt?: string;
  checkInUndoReason?: string;
  notes?: string;
  status: 'Active' | 'Cancelled';
}

export interface SeatingZone {
  id: string;
  eventId: string;
  name: string;
  configuration: 'Theatre Seating' | 'Classroom Seating' | 'Round Table Seating' | 'Banquet Seating' | 'VIP Rows' | 'Custom Seating';
  rowsOrTables: number;
  seatsPerRowOrTable: number;
  totalSeats: number;
  notes?: string;
}

export interface SeatAssignment {
  id: string;
  eventId: string;
  zoneId: string;
  tableOrRow: string;
  seatNumber: string;
  guestId?: string;
  reservedForVip: boolean;
  status: 'Available' | 'Reserved' | 'Assigned';
  notes?: string;
}

export interface Warehouse extends BaseEntity {
  name: string;
  code: string;
  city: string;
  address: string;
  managerName: string;
  status: 'Active' | 'Inactive';
}

export interface Equipment extends BaseEntity {
  refNumber: string;
  name: string;
  category: string;
  subcategory?: string;
  trackingType: 'Serialized' | 'Quantity' | 'Consumable' | 'Kit';
  brand: string;
  model: string;
  assetTag?: string;
  serialNumbers?: string[];
  totalQuantity: number;
  serviceableQuantity: number;
  maintenanceQuantity: number;
  damagedQuantity: number;
  unit: string;
  purchaseDate?: string;
  purchaseCostPaise: number;
  internalRatePaise: number;
  externalRentalRatePaise: number;
  warehouseId: string;
  storageLocation: string;
  condition: 'Excellent' | 'Good' | 'Fair' | 'Needs Repair';
  minStockThreshold: number;
  maintenanceIntervalDays: number;
  notes?: string;
  status: 'Available' | 'Reserved' | 'Dispatched' | 'Under Maintenance' | 'Damaged' | 'Retired';
}

export type ReservationStatus =
  | 'Requested'
  | 'Tentative'
  | 'Confirmed'
  | 'Partially Allocated'
  | 'Dispatched'
  | 'Returned'
  | 'Cancelled';

export interface ResourceReservation extends BaseEntity {
  refNumber: string;
  eventId: string;
  equipmentId: string;
  requestedQty: number;
  allocatedQty: number;
  startDate: string;
  endDate: string;
  setupBufferHours: number;
  returnBufferHours: number;
  warehouseId: string;
  coordinatorId: string;
  purpose?: string;
  serializedUnitIds?: string[];
  hasConflict: boolean;
  conflictNote?: string;
  overrideReason?: string;
  notes?: string;
  status: ReservationStatus;
}

export interface DispatchItem {
  equipmentId: string;
  equipmentName: string;
  reservedQty: number;
  dispatchedQty: number;
  returnedGoodQty: number;
  returnedDamagedQty: number;
  missingQty: number;
  conditionAtDispatch: string;
}

export interface EquipmentDispatch extends BaseEntity {
  refNumber: string;
  eventId: string;
  warehouseId: string;
  dispatchDate: string;
  expectedReturnDate: string;
  vehicleId?: string;
  driverName?: string;
  responsibleCrewId?: string;
  items: DispatchItem[];
  packingNotes?: string;
  status: 'Prepared' | 'Dispatched' | 'Partially Returned' | 'Returned' | 'Discrepancy';
}

export interface EquipmentReturn extends BaseEntity {
  refNumber: string;
  dispatchId: string;
  eventId: string;
  returnDate: string;
  receivedById: string;
  items: {
    equipmentId: string;
    equipmentName: string;
    returnedQty: number;
    goodQty: number;
    damagedQty: number;
    missingQty: number;
    inspectionNotes?: string;
  }[];
  notes?: string;
  status: 'Inspected' | 'Completed' | 'Discrepancy Logged';
}

export interface MaintenanceRecord extends BaseEntity {
  refNumber: string;
  equipmentId: string;
  quantityAffected: number;
  serialNumber?: string;
  maintenanceType: 'Preventive' | 'Corrective' | 'Calibration' | 'Inspection';
  problemDescription: string;
  reportedById: string;
  reportedDate: string;
  scheduledStart: string;
  expectedCompletion: string;
  actualCompletion?: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  technicianName: string;
  vendorId?: string;
  estimatedCostPaise: number;
  actualCostPaise: number;
  resolutionNotes?: string;
  status: 'Reported' | 'Scheduled' | 'In Progress' | 'Awaiting Parts' | 'Completed' | 'Cancelled';
}

export interface Vehicle extends BaseEntity {
  refNumber: string;
  name: string;
  vehicleType: 'Mini Truck' | 'Pickup Vehicle' | 'Cargo Van' | 'Medium Goods Vehicle' | 'Staff Car' | 'Tempo Traveller' | 'Vendor Transport Vehicle';
  registrationRef: string;
  capacity: string;
  assignedDriver: string;
  ownershipType: 'Owned' | 'Leased' | 'Vendor';
  status: 'Available' | 'Assigned' | 'In Transit' | 'Maintenance' | 'Inactive';
}

export interface TransportTrip extends BaseEntity {
  refNumber: string;
  eventId: string;
  purpose: string;
  vehicleId: string;
  driverName: string;
  pickupLocation: string;
  deliveryLocation: string;
  scheduledDeparture: string;
  scheduledArrival: string;
  actualDeparture?: string;
  actualArrival?: string;
  dispatchId?: string;
  loadDescription: string;
  estimatedCostPaise: number;
  actualCostPaise: number;
  notes?: string;
  status: 'Planned' | 'Assigned' | 'Loading' | 'In Transit' | 'Delivered' | 'Return Scheduled' | 'Completed' | 'Cancelled';
}

export interface Vendor extends BaseEntity {
  refNumber: string;
  name: string;
  businessName: string;
  categories: string[];
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  gstin?: string;
  paymentTerms: string;
  serviceDescription: string;
  defaultRateInfo?: string;
  internalRating: number; // 1-5 fictional evaluation
  availabilityNotes?: string;
  status: 'Active' | 'Preferred' | 'Inactive' | 'Blacklisted';
}

export interface VendorQuote extends BaseEntity {
  refNumber: string;
  eventId: string;
  vendorId: string;
  requirementRef: string;
  serviceTitle: string;
  quantity: number;
  basePricePaise: number;
  additionalChargesPaise: number;
  taxPaise: number;
  grandTotalPaise: number;
  quoteDate: string;
  validUntil: string;
  availabilityStatus: 'Available' | 'Limited' | 'Unavailable';
  paymentTerms: string;
  deliveryTerms: string;
  selected: boolean;
  selectionReason?: string;
  notes?: string;
  status: 'Received' | 'Under Comparison' | 'Selected' | 'Rejected' | 'Expired';
}

export interface VendorBooking extends BaseEntity {
  refNumber: string;
  eventId: string;
  vendorId: string;
  vendorQuoteId?: string;
  serviceTitle: string;
  serviceDescription: string;
  quantity: number;
  serviceStart: string;
  serviceEnd: string;
  deliveryTime?: string;
  coordinatorId: string;
  agreedAmountPaise: number;
  advanceRequiredPaise: number;
  specialRequirements?: string;
  arrivedAt?: string;
  notes?: string;
  status: 'Draft' | 'Requested' | 'Pending Confirmation' | 'Confirmation Recorded' | 'In Progress' | 'Service Delivered' | 'Cancelled';
}

export interface PurchaseOrder extends BaseEntity {
  refNumber: string;
  eventId: string;
  vendorId: string;
  vendorQuoteId?: string;
  warehouseId?: string;
  purchaseType:
    | 'Equipment Purchase'
    | 'Equipment Rental'
    | 'Consumable Materials'
    | 'Vendor Services'
    | 'Event Branding Materials'
    | 'Transportation Services'
    | 'Other Operational Purchases';
  issueDate: string;
  expectedDelivery: string;
  items: LineItem[];
  subtotalPaise: number;
  discountTotalPaise: number;
  taxTotalPaise: number;
  deliveryChargesPaise: number;
  totalAmountPaise: number;
  receivedAmountPaise: number;
  paymentTerms: string;
  approvalNotes?: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered Manually' | 'Partially Received' | 'Received' | 'Closed' | 'Cancelled';
}

export interface GoodsReceipt extends BaseEntity {
  refNumber: string;
  receiptType: 'Goods' | 'Service';
  purchaseOrderId?: string;
  vendorBookingId?: string;
  vendorId: string;
  eventId: string;
  warehouseId?: string;
  receiptDate: string;
  itemDescription: string;
  orderedQty: number;
  receivedQty: number;
  acceptedQty: number;
  rejectedQty: number;
  receivedById: string;
  inspectionNotes?: string;
  status: 'Draft' | 'Under Inspection' | 'Accepted' | 'Partially Accepted' | 'Rejected' | 'Closed';
}

export interface Employee extends BaseEntity {
  refNumber: string;
  name: string;
  department: string;
  designation: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract';
  branchId: string;
  phone: string;
  email: string;
  joiningDate: string;
  reportingManager?: string;
  skills: string[];
  dailyCostRatePaise: number;
  hourlyCostRatePaise: number;
  workingSchedule: string;
  availability: 'Available' | 'Assigned' | 'On Leave' | 'Unavailable';
  notes?: string;
  status: 'Active' | 'Inactive';
}

export interface Freelancer extends BaseEntity {
  refNumber: string;
  name: string;
  category: string;
  skills: string[];
  city: string;
  phone: string;
  email: string;
  hourlyRatePaise: number;
  dailyRatePaise: number;
  paymentTerms: string;
  internalRating: number;
  availability: 'Available' | 'Booked' | 'Unavailable';
  notes?: string;
  status: 'Active' | 'Inactive';
}

export interface CrewAssignment extends BaseEntity {
  refNumber: string;
  eventId: string;
  personType: 'Employee' | 'Freelancer';
  personId: string;
  personName: string;
  roleTitle: string;
  phase: string;
  shiftStart: string;
  shiftEnd: string;
  reportingLocation: string;
  supervisorName?: string;
  rateSnapshotPaise: number;
  rateType: 'Daily' | 'Hourly';
  breakMinutes: number;
  hasConflict: boolean;
  conflictNote?: string;
  notes?: string;
  status: 'Requested' | 'Assigned' | 'Confirmed Internally' | 'Checked In' | 'On Duty' | 'Completed' | 'Absent' | 'Cancelled';
}

export interface AttendanceRecord extends BaseEntity {
  date: string;
  personType: 'Employee' | 'Freelancer';
  personId: string;
  personName: string;
  eventId: string;
  assignmentId?: string;
  scheduledCheckIn: string;
  actualCheckIn?: string;
  actualCheckOut?: string;
  breakMinutes: number;
  supervisorName?: string;
  notes?: string;
  status: 'Present' | 'Late' | 'Absent' | 'Partial Shift' | 'Excused' | 'Not Marked';
}

export interface TimesheetRecord extends BaseEntity {
  refNumber: string;
  personType: 'Employee' | 'Freelancer';
  personId: string;
  personName: string;
  eventId: string;
  assignmentId?: string;
  workDate: string;
  actualHours: number;
  approvedHours: number;
  additionalHours: number;
  rateType: 'Hourly' | 'Daily';
  rateSnapshotPaise: number;
  approvedAmountPaise: number;
  includedInPaymentId?: string;
  notes?: string;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Included in Payment';
}

export interface StaffPayment extends BaseEntity {
  refNumber: string;
  personType: 'Employee' | 'Freelancer';
  personId: string;
  personName: string;
  eventId: string;
  workPeriod: string;
  timesheetIds: string[];
  approvedAmountPaise: number;
  adjustmentsPaise: number;
  paidPaise: number;
  paymentMethod: string;
  paymentDate?: string;
  transactionRef?: string;
  notes?: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Partially Recorded' | 'Paid Recorded' | 'Cancelled';
}

export interface BudgetLineItem {
  id: string;
  category: string;
  description: string;
  plannedQty: number;
  plannedUnitRatePaise: number;
  originalBudgetPaise: number;
  revisedBudgetPaise: number;
  committedPaise: number;
  actualRecognizedPaise: number;
  estimatedUncommittedPaise: number;
  responsibleManagerId?: string;
  notes?: string;
}

export interface EventBudget extends BaseEntity {
  refNumber: string;
  eventId: string;
  version: number;
  items: BudgetLineItem[];
  totalOriginalPaise: number;
  totalRevisedPaise: number;
  approvedAt?: string;
  notes?: string;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Revised';
}

export type InvoiceType =
  | 'Advance Invoice'
  | 'Milestone Invoice'
  | 'Event Service Invoice'
  | 'Additional Service Invoice'
  | 'Final Invoice';

export type InvoiceStatus = 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Void';

export interface Invoice extends BaseEntity {
  refNumber: string;
  clientId: string;
  eventId: string;
  quotationId?: string;
  invoiceType: InvoiceType;
  billingAddressSnapshot: string;
  issueDate: string;
  dueDate: string;
  paymentMilestone?: string;
  items: LineItem[];
  subtotalPaise: number;
  discountTotalPaise: number;
  taxTotalPaise: number;
  additionalChargesPaise: number;
  grandTotalPaise: number;
  terms?: string;
  notes?: string;
  voidReason?: string;
  status: InvoiceStatus;
}

export type PaymentMethod =
  | 'Cash Recorded'
  | 'Bank Transfer Recorded'
  | 'UPI Recorded'
  | 'Cheque Recorded'
  | 'Card Payment Recorded'
  | 'Other Recorded Method';

export interface PaymentAllocation {
  targetId: string; // invoiceId or vendorBillId
  amountPaise: number;
}

export interface ClientPayment extends BaseEntity {
  refNumber: string;
  clientId: string;
  eventId: string;
  recordedDate: string;
  amountPaise: number;
  paymentMethod: PaymentMethod;
  transactionRef: string;
  receivedById: string;
  allocations: PaymentAllocation[];
  remarks?: string;
  reversedAt?: string;
  reversalReason?: string;
  status: 'Recorded' | 'Reversed';
}

export interface Expense extends BaseEntity {
  refNumber: string;
  eventId: string;
  category: string;
  description: string;
  vendorOrPerson: string;
  amountPaise: number;
  expenseDate: string;
  paymentMethod: PaymentMethod;
  receiptRef?: string;
  submittedById: string;
  approvalStatus: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Void';
  paymentStatus: 'Unpaid' | 'Partially Recorded' | 'Paid Recorded';
  notes?: string;
}

export interface VendorBill extends BaseEntity {
  refNumber: string;
  vendorId: string;
  eventId: string;
  purchaseOrderId?: string;
  vendorBookingId?: string;
  billDate: string;
  dueDate: string;
  description: string;
  subtotalPaise: number;
  taxPaise: number;
  totalAmountPaise: number;
  notes?: string;
  status: 'Draft' | 'Under Review' | 'Approved' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Void';
}

export interface VendorPayment extends BaseEntity {
  refNumber: string;
  vendorId: string;
  eventId: string;
  recordedDate: string;
  amountPaise: number;
  paymentMethod: PaymentMethod;
  transactionRef: string;
  recordedById: string;
  allocations: PaymentAllocation[];
  remarks?: string;
  reversedAt?: string;
  reversalReason?: string;
  status: 'Recorded' | 'Reversed';
}

export interface EventReview extends BaseEntity {
  eventId: string;
  actualAttendees: number;
  clientFeedbackSummary: string;
  overallScore: number; // 1-5
  scheduleScore: number;
  resourceScore: number;
  vendorScore: number;
  teamScore: number;
  majorIssues: string;
  lessonsLearned: string;
  recommendations: string;
  completionDate: string;
  reviewedById: string;
  closureChecklist: { label: string; completed: boolean }[];
  status: 'Draft' | 'Completed';
}

export interface DocumentRecord extends BaseEntity {
  refNumber: string;
  title: string;
  category: string;
  eventId?: string;
  clientId?: string;
  vendorId?: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  version: number;
  uploadedBy: string;
  description?: string;
  blobKey?: string;
  status: 'Active' | 'Archived';
}

export interface NotificationItem {
  id: string;
  dedupeKey?: string;
  title: string;
  message: string;
  category:
    | 'Event Reminder'
    | 'Task Deadline'
    | 'Pending Approval'
    | 'Equipment Conflict'
    | 'Crew Conflict'
    | 'Vendor Confirmation'
    | 'Maintenance Reminder'
    | 'Payment Due'
    | 'Overdue Invoice'
    | 'Outstanding Equipment Return'
    | 'Budget Warning'
    | 'Operational Incident'
    | 'Event Completion';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  linkPath?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  module: string;
  recordRef: string;
  actionType: string;
  summary: string;
  reason?: string;
}

export interface AppSettings {
  id: string;
  companyName: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  gstin: string;
  currency: string;
  timezone: string;
  dateFormat: string;
  defaultTaxRate: number;
  defaultPaymentTerms: string;
  budgetWarningThresholdPercent: number;
  expenseApprovalLimitPaise: number;
  setupBufferHours: number;
  returnBufferHours: number;
  invoicePrefix: string;
  quotationPrefix: string;
  pdfFooterNote: string;
  tableDensity: 'comfortable' | 'compact';
  stageProbabilities: Record<PipelineStage, number>;
}

export interface SequenceCounter {
  prefix: string;
  year: number;
  current: number;
}
