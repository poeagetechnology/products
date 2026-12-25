export type ProductionType =
  | 'Feature Film'
  | 'Short Film'
  | 'Web Series'
  | 'Television Production'
  | 'Advertisement Film'
  | 'Documentary'
  | 'Music Video'
  | 'Corporate Film'
  | 'Digital Content Production';

export type ProjectStatus =
  | 'Concept'
  | 'Development'
  | 'Approved for Demo Production'
  | 'Pre-production'
  | 'Casting'
  | 'Shoot Preparation'
  | 'Shooting'
  | 'Post-production'
  | 'Final Review'
  | 'Delivery Recorded'
  | 'Completed'
  | 'On Hold'
  | 'Cancelled'
  | 'Archived';

export type ScriptElementType =
  | 'scene_heading'
  | 'action'
  | 'character'
  | 'parenthetical'
  | 'dialogue'
  | 'transition';

export interface ProductionCompanyProfile {
  id: string;
  name: string;
  documentDisplayName: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  updatedAt: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  active: boolean;
}

export interface ReferenceCounter {
  key: string;
  prefix: string;
  year?: number;
  lastNumber: number;
  padLength: number;
}

export interface AppSettings {
  id: string;
  companyName: string;
  currency: string;
  locale: string;
  timezone: string;
  dateFormat: string;
  defaultShootHours: number;
  defaultAuditionMinutes: number;
  taxRatePercent: number;
  compactTables: boolean;
  updatedAt: string;
}

export interface FilmProject {
  id: string;
  ref: string;
  title: string;
  workingTitle?: string;
  type: ProductionType;
  genre: string;
  language: string;
  branchId: string;
  posterUrl: string;
  producer: string;
  director: string;
  productionManager: string;
  estimatedDurationMin: number;
  startDate: string;
  plannedShootStart: string;
  plannedShootEnd: string;
  plannedDeliveryDate: string;
  approvedBudget: number;
  description: string;
  notes?: string;
  status: ProjectStatus;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductionMilestone {
  id: string;
  projectId: string;
  category: string;
  title: string;
  owner: string;
  startDate: string;
  targetDate: string;
  dependsOnIds: string[];
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Not Started' | 'In Progress' | 'Awaiting Review' | 'Blocked' | 'Completed';
  notes?: string;
}

export interface ScriptElement {
  id: string;
  type: ScriptElementType;
  text: string;
  sceneNumber?: string;
}

export interface Script {
  id: string;
  ref: string;
  projectId: string;
  title: string;
  writer: string;
  language: string;
  currentVersion: number;
  revisionLabel: string;
  status:
    | 'Concept Draft'
    | 'First Draft'
    | 'Revision Requested'
    | 'Revised Draft'
    | 'Approved for Demo Breakdown'
    | 'Archived';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScriptVersion {
  id: string;
  scriptId: string;
  projectId: string;
  versionNumber: number;
  label: string;
  author: string;
  elements: ScriptElement[];
  changeSummary: string;
  approved: boolean;
  createdAt: string;
}

export interface Scene {
  id: string;
  projectId: string;
  scriptVersionId?: string;
  sceneNumber: string;
  heading: string;
  description: string;
  intExt: 'INT' | 'EXT' | 'INT/EXT';
  dayNight: 'DAY' | 'NIGHT' | 'DAWN' | 'DUSK';
  storyLocation: string;
  shootingLocationId?: string;
  pageCountEighths: number; // e.g., 8 = 1 page
  characterIds: string[];
  backgroundArtistCount: number;
  propNames: string[];
  costumeRefs: string[];
  makeupRefs: string[];
  setRequirements?: string;
  equipmentNotes?: string;
  estimatedMinutes: number;
  status:
    | 'Not Scheduled'
    | 'Breakdown In Progress'
    | 'Breakdown Completed'
    | 'Scheduled'
    | 'Shooting Recorded'
    | 'Partially Recorded'
    | 'Completed'
    | 'Reshoot Required'
    | 'Removed from Current Version';
  notes?: string;
  archived?: boolean;
}

export type CharacterCategory =
  | 'Lead Role'
  | 'Supporting Role'
  | 'Character Role'
  | 'Guest Appearance'
  | 'Background Artist'
  | 'Voice Role'
  | 'Dancer'
  | 'Special Performance Role';

export interface Character {
  id: string;
  ref: string;
  projectId: string;
  name: string;
  category: CharacterCategory;
  description: string;
  playingAgeRange: string;
  performanceRequirements: string;
  languages: string[];
  dialogueNotes: string;
  estimatedSceneCount: number;
  auditionRequired: boolean;
  assignedArtistId?: string;
  notes?: string;
}

export type ArtistCategory =
  | 'Actor'
  | 'Actress'
  | 'Supporting Artist'
  | 'Character Artist'
  | 'Background Artist'
  | 'Theatre Artist'
  | 'Voice Artist'
  | 'Dancer'
  | 'Choreographer'
  | 'Model'
  | 'Anchor'
  | 'Performer'
  | 'Junior Artist'
  | 'Other Creative Talent';

export interface Artist {
  id: string;
  ref: string;
  name: string;
  category: ArtistCategory;
  skills: string[];
  playingAgeRange: string;
  city: string;
  languages: string[];
  experience: string;
  bio: string;
  training: string;
  maskedPhone: string;
  email: string;
  avatarUrl: string;
  portfolioUrls: string[];
  showreelTitle?: string;
  dailyRate: number;
  availability: 'Available' | 'Partially Booked' | 'Booked' | 'On Break';
  unavailableDates: string[]; // YYYY-MM-DD
  notes?: string;
  archived?: boolean;
  createdAt: string;
}

export interface CastingCall {
  id: string;
  ref: string;
  projectId: string;
  characterId: string;
  roleCategory: CharacterCategory;
  requirements: string;
  languages: string[];
  auditionStartDate: string;
  auditionEndDate: string;
  applicationDeadline: string;
  expectedShootWindow: string;
  feeAmount: number;
  locationPlaceholder: string;
  castingDirector: string;
  instructions: string;
  status:
    | 'Draft'
    | 'Internal Review'
    | 'Open — Demo'
    | 'Applications Under Review'
    | 'Auditions Scheduled'
    | 'Casting Decisions Pending'
    | 'Filled'
    | 'Closed'
    | 'Cancelled';
  createdAt: string;
}

export type CastingStage =
  | 'Received'
  | 'Under Review'
  | 'Audition Requested — Demo'
  | 'Audition Scheduled'
  | 'Audition Completed'
  | 'Shortlisted'
  | 'Final Review'
  | 'Selected — Demo'
  | 'Reserve'
  | 'Not Selected'
  | 'Withdrawn';

export interface CastingApplication {
  id: string;
  ref: string;
  castingCallId: string;
  projectId: string;
  characterId: string;
  artistId: string;
  appliedDate: string;
  portfolioStatus: 'Complete' | 'Partial' | 'Sample Attached';
  showreelRef?: string;
  skillSummary: string;
  availabilityNote: string;
  reviewer?: string;
  stage: CastingStage;
  notes?: string;
  history: { date: string; stage: CastingStage; note: string }[];
}

export interface Audition {
  id: string;
  ref: string;
  projectId: string;
  characterId: string;
  applicationId: string;
  artistId: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  modeOrLocation: string;
  reviewer: string;
  materialRef: string;
  status:
    | 'Scheduled'
    | 'Checked In'
    | 'Recorded Complete'
    | 'Review Pending'
    | 'Reviewed'
    | 'Shortlisted'
    | 'Cancelled'
    | 'No Show';
  dialogueNote?: string;
  interpretationNote?: string;
  languageNote?: string;
  sceneNote?: string;
  preparednessNote?: string;
  reviewerComment?: string;
  rating?: number; // optional manual 1-5
}

export interface ArtistEngagement {
  id: string;
  ref: string;
  projectId: string;
  characterId: string;
  artistId: string;
  applicationId?: string;
  backupArtistId?: string;
  startDate: string;
  endDate: string;
  plannedShootDays: number;
  actualShootDays: number;
  feeModel: 'Fixed Project Fee' | 'Per Shoot-Day Fee' | 'Fixed Appearance Fee' | 'Milestone-based Fee' | 'Configured Session Fee';
  agreedRate: number;
  totalAgreedFee: number;
  coordinator: string;
  status: 'Proposed' | 'Pending Approval' | 'Selected — Demo' | 'Engagement Recorded' | 'Active' | 'Completed' | 'Replaced' | 'Cancelled';
  notes?: string;
}

export interface CrewMember {
  id: string;
  ref: string;
  name: string;
  department: string;
  role: string;
  skills: string[];
  experience: string;
  branchId: string;
  availability: 'Available' | 'Assigned' | 'On Leave';
  employmentType: 'Full-Time' | 'Freelance' | 'Contract';
  dailyRate: number;
  maskedPhone: string;
  email: string;
  notes?: string;
  archived?: boolean;
}

export interface CrewAssignment {
  id: string;
  projectId: string;
  shootDayId?: string;
  crewMemberId: string;
  department: string;
  responsibility: string;
  startDate: string;
  endDate: string;
  agreedFee: number;
  reportingManager: string;
  status: 'Assigned' | 'Confirmed' | 'Active' | 'Completed' | 'Released';
  notes?: string;
}

export interface ProductionTask {
  id: string;
  projectId: string;
  department: string;
  category: string;
  title: string;
  assignee: string;
  startDate: string;
  dueDate: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Not Started' | 'Assigned' | 'In Progress' | 'Awaiting Review' | 'Blocked' | 'Completed' | 'Cancelled';
  notes?: string;
}

export interface ShootDay {
  id: string;
  ref: string;
  projectId: string;
  dayNumber: number;
  date: string;
  locationId: string;
  callTime: string;
  wrapTime: string;
  sceneIds: string[];
  artistIds: string[];
  departments: string[];
  productionManager: string;
  transportNote: string;
  cateringCount: number;
  status:
    | 'Draft'
    | 'Planned'
    | 'Assigned'
    | 'Call Sheet Prepared'
    | 'Shooting Recorded'
    | 'Wrap Recorded'
    | 'Daily Report Pending'
    | 'Completed'
    | 'Rescheduled'
    | 'Cancelled';
  notes?: string;
}

export interface CallSheet {
  id: string;
  ref: string;
  projectId: string;
  shootDayId: string;
  revision: number;
  date: string;
  generalCallTime: string;
  wrapTime: string;
  locationName: string;
  instructions: string;
  emergencyPlaceholder: string;
  status: 'Draft' | 'Internal Review' | 'Approved' | 'Distribution Recorded — Demo' | 'Revised' | 'Archived';
  createdAt: string;
  updatedAt: string;
}

export interface DailyProductionReport {
  id: string;
  ref: string;
  projectId: string;
  shootDayId: string;
  date: string;
  plannedStart: string;
  actualStart: string;
  plannedWrap: string;
  actualWrap: string;
  scheduledSceneIds: string[];
  completedSceneIds: string[];
  partialSceneIds: string[];
  rescheduledSceneIds: string[];
  castAttendanceCount: number;
  crewAttendanceCount: number;
  delayMinutes: number;
  delayReason?: string;
  equipmentIssues?: string;
  recordedExpenseAmount: number;
  remarks: string;
  revision: number;
  createdAt: string;
}

export interface Shot {
  id: string;
  projectId: string;
  sceneId: string;
  shotNumber: string;
  description: string;
  framing: string;
  angle: string;
  movement: string;
  estimatedMinutes: number;
  cameraTeam: string;
  status: 'Planned' | 'Ready' | 'Recorded' | 'Alternate' | 'Skipped';
}

export interface StoryboardPanel {
  id: string;
  projectId: string;
  sceneId: string;
  shotId?: string;
  order: number;
  caption: string;
  imageUrl: string;
  notes?: string;
}

export interface ContinuityRecord {
  id: string;
  projectId: string;
  sceneId: string;
  shootDayId?: string;
  takeRef: string;
  characterNote: string;
  costumeRef: string;
  propRef: string;
  setRef: string;
  notes: string;
  status: 'Completed' | 'Partial' | 'Additional Coverage' | 'Reshoot Request';
  recordedBy: string;
  date: string;
}

export interface LocationItem {
  id: string;
  code: string;
  name: string;
  category: string;
  city: string;
  description: string;
  imageUrl: string;
  dailyCost: number;
  contactName: string;
  maskedPhone: string;
  facilities: string[];
  restrictions: string;
  availability: 'Available' | 'Reserved' | 'Under Review';
  notes?: string;
}

export interface LocationReservation {
  id: string;
  projectId: string;
  shootDayId?: string;
  locationId: string;
  date: string;
  startTime: string;
  endTime: string;
  rentalCost: number;
  deposit: number;
  permissionRef: string;
  status: 'Shortlisted' | 'Review Pending' | 'Tentative' | 'Confirmed — Demo' | 'Active' | 'Completed' | 'Cancelled';
  notes?: string;
}

export interface SetRecord {
  id: string;
  projectId: string;
  title: string;
  locationId?: string;
  designDesc: string;
  artDirector: string;
  vendorName?: string;
  estimatedCost: number;
  actualCost: number;
  status: 'Concept' | 'Design Review' | 'Approved — Demo' | 'Preparation' | 'Setup Recorded' | 'Completed' | 'Dismantled';
}

export interface PropItem {
  id: string;
  code: string;
  name: string;
  category: string;
  ownership: 'Owned' | 'Rented' | 'Purchased';
  availableQty: number;
  reservedQty: number;
  dailyRentalCost: number;
  storageLocation: string;
  condition: string;
  department: string;
  notes?: string;
}

export interface CostumeItem {
  id: string;
  code: string;
  projectId: string;
  characterId?: string;
  artistId?: string;
  description: string;
  sizeLabel: string;
  coordinator: string;
  cost: number;
  status: 'Concept' | 'Fitting' | 'Ready' | 'Issued' | 'Returned' | 'Archived';
  notes?: string;
}

export interface EquipmentItem {
  id: string;
  ref: string;
  name: string;
  category: string;
  manufacturer: string;
  model: string;
  serialRef: string;
  ownership: 'Owned' | 'Rented';
  purchaseCost: number;
  dailyRentalCost: number;
  branchId: string;
  storageLocation: string;
  lastMaintenanceDate: string;
  condition: string;
  status: 'Available' | 'Reserved' | 'Issued' | 'In Use' | 'Return Pending' | 'Under Maintenance' | 'Out of Service' | 'Retired';
}

export interface EquipmentReservation {
  id: string;
  projectId: string;
  shootDayId?: string;
  equipmentId: string;
  quantity: number;
  department: string;
  assignedTo: string;
  startDate: string;
  endDate: string;
  status: 'Reserved' | 'Issued' | 'Returned' | 'Partial Return' | 'Overdue' | 'Cancelled';
  notes?: string;
}

export interface LogisticsRecord {
  id: string;
  type: 'transport' | 'accommodation' | 'catering';
  projectId: string;
  shootDayId?: string;
  title: string;
  vendorName: string;
  date: string;
  endDate?: string;
  headcount: number;
  cost: number;
  details: string;
  status: 'Planned' | 'Confirmed — Demo' | 'In Progress' | 'Completed' | 'Cancelled';
}

export interface MediaAsset {
  id: string;
  ref: string;
  projectId: string;
  sceneRef?: string;
  shootDayRef?: string;
  category: string;
  title: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  version: number;
  thumbnailUrl: string;
  rightsNote: string;
  tags: string[];
  reviewStatus: 'Pending' | 'Approved — Demo' | 'Revision Requested' | 'Archived';
  createdAt: string;
}

export interface MediaBlob {
  id: string; // matches MediaAsset.id
  blob: Blob;
  filename: string;
  mimeType: string;
}

export type PostStage =
  | 'Media Import'
  | 'Footage Organization'
  | 'Assembly Edit'
  | 'Rough Cut'
  | 'Fine Cut'
  | 'Picture Review'
  | 'Picture Lock — Demo'
  | 'VFX'
  | 'Sound'
  | 'Music'
  | 'Colour Grading'
  | 'Final Review'
  | 'Master Delivery — Demo';

export interface PostTask {
  id: string;
  projectId: string;
  discipline: 'Editing' | 'VFX' | 'Sound' | 'Music' | 'Colour Grading' | 'Deliverable' | 'Pipeline';
  sequenceOrScene: string;
  title: string;
  assignee: string;
  stage: PostStage;
  version: number;
  startDate: string;
  dueDate: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  estimatedCost: number;
  status: 'Draft' | 'In Progress' | 'Review Pending' | 'Revision Requested' | 'Approved — Demo' | 'Ready for Delivery' | 'Delivery Recorded' | 'Archived';
  notes?: string;
}

export interface BudgetItem {
  id: string;
  projectId: string;
  department: string;
  category: string;
  description: string;
  estimatedAmount: number;
  approvedAmount: number;
  committedAmount: number;
  actualAmount: number;
  paidAmount: number;
  notes?: string;
}

export interface ArtistFee {
  id: string;
  ref: string;
  projectId: string;
  artistId: string;
  engagementId: string;
  characterName: string;
  paymentModel: string;
  agreedFee: number;
  eligibleUnits: number;
  reimbursements: number;
  advances: number;
  deductions: number;
  paidAmount: number;
  status: 'Estimated' | 'Pending Approval' | 'Approved' | 'Partially Paid' | 'Recorded Paid — Demo' | 'Cancelled';
  dueDate: string;
  notes?: string;
}

export interface CrewPayment {
  id: string;
  ref: string;
  projectId: string;
  crewMemberId: string;
  department: string;
  basis: 'Daily' | 'Weekly' | 'Fixed Project' | 'Department Service';
  units: number;
  rate: number;
  reimbursements: number;
  advances: number;
  paidAmount: number;
  status: 'Pending Approval' | 'Approved' | 'Partially Paid' | 'Recorded Paid — Demo';
  dueDate: string;
}

export interface Vendor {
  id: string;
  code: string;
  name: string;
  category: string;
  city: string;
  contactName: string;
  maskedPhone: string;
  email: string;
  paymentTerms: string;
  status: 'Active' | 'Preferred' | 'Inactive';
}

export interface PurchaseOrder {
  id: string;
  ref: string;
  projectId: string;
  vendorId: string;
  description: string;
  quantity: number;
  unitCost: number;
  totalAmount: number;
  billedAmount: number;
  paidAmount: number;
  deliveryDate: string;
  dueDate: string;
  status: 'Draft' | 'Approved' | 'Service Received' | 'Partially Paid' | 'Settled — Demo' | 'Cancelled';
}

export interface Expense {
  id: string;
  ref: string;
  projectId: string;
  shootDayId?: string;
  department: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  payee: string;
  receiptRef: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Recorded Paid — Demo' | 'Rejected';
  paymentMode: 'Bank Transfer — Demo' | 'Petty Cash' | 'Card — Demo';
}

export interface PettyCashEntry {
  id: string;
  projectId: string;
  date: string;
  type: 'opening' | 'inflow' | 'outflow' | 'return';
  description: string;
  amount: number;
  reference: string;
}

export interface InvoiceLine {
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export interface Invoice {
  id: string;
  ref: string;
  projectId: string;
  clientName: string;
  issueDate: string;
  dueDate: string;
  milestone: string;
  lines: InvoiceLine[];
  taxPercent: number;
  paidAmount: number;
  credits: number;
  status: 'Draft' | 'Issued — Demo' | 'Partially Paid' | 'Paid — Demo' | 'Overdue';
  notes?: string;
}

export interface Employee {
  id: string;
  ref: string;
  name: string;
  department: string;
  designation: string;
  branchId: string;
  employmentType: 'Full-Time' | 'Contract';
  joiningDate: string;
  maskedPhone: string;
  email: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  active: boolean;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'On Leave' | 'Shoot Duty';
  hoursWorked: number;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  type: 'Casual' | 'Sick' | 'Earned' | 'Comp Off';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  month: string; // YYYY-MM
  basicSalary: number;
  allowances: number;
  deductions: number;
  netPay: number;
  status: 'Draft' | 'Approved' | 'Recorded Paid — Demo';
}

export interface NotificationItem {
  id: string;
  category: 'Casting' | 'Scheduling' | 'Equipment' | 'Finance' | 'Post-production' | 'System';
  title: string;
  message: string;
  route: string;
  read: boolean;
  dismissed: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  module: string;
  action: string;
  recordRef: string;
  description: string;
  userRole: string;
  timestamp: string;
}
