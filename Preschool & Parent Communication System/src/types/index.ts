export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  status?: string;
  archivedAt?: string | null;
}

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  directorName: string;
  operatingHours: string;
  capacity: number;
  status: 'active' | 'inactive';
}

export interface Program extends BaseEntity {
  code: string;
  name: string;
  ageRangeLabel: string;
  careModel: 'preschool' | 'daycare' | 'extended_care' | 'after_school';
  operatingHours: string;
  curriculumFramework: string;
  maxEnrollment: number;
  monthlyFeePaise: number;
  targetRatio: number; // children per staff (configurable demo target)
  description: string;
  status: 'active' | 'inactive';
}

export interface Classroom extends BaseEntity {
  code: string;
  name: string;
  branchId: string;
  programId: string;
  capacity: number;
  leadTeacherId: string;
  assistantIds: string[];
  roomLabel: string;
  expectedArrival: string;
  expectedDeparture: string;
  status: 'active' | 'inactive';
}

export interface Child extends BaseEntity {
  childCode: string;
  firstName: string;
  displayName: string;
  preferredName: string;
  dob: string;
  gender: 'girl' | 'boy' | 'unspecified';
  avatarColor: string;
  branchId: string;
  programId: string;
  classroomId: string;
  joiningDate: string;
  careSchedule: 'Half-Day' | 'Full-Day' | 'Extended-Day' | 'Hourly Care';
  enrollmentStatus:
    | 'active'
    | 'temporarily_absent'
    | 'on_leave'
    | 'paused'
    | 'completed'
    | 'withdrawn'
    | 'archived';
  hasAllergyAlert: boolean;
  allergySummaryRestricted?: string;
  birthdayOptIn: boolean;
  notes?: string;
}

export interface Guardian extends BaseEntity {
  guardianCode: string;
  name: string;
  relationship: 'Mother' | 'Father' | 'Legal guardian' | 'Grandparent' | 'Authorized relative' | 'Other caregiver';
  phone: string; // fictional non-dialable
  email: string;
  communicationPreference: 'App Demo' | 'Email Demo' | 'Phone Demo';
  authorizedCommunication: boolean;
  authorizedPickup: boolean;
  branchId: string;
  status: 'active' | 'inactive';
}

export interface ChildGuardian extends BaseEntity {
  childId: string;
  guardianId: string;
  relationship: string;
  isPrimary: boolean;
  canReceiveUpdates: boolean;
  canPickup: boolean;
}

export interface EmergencyContact extends BaseEntity {
  childId: string;
  name: string;
  relationship: string;
  contactRef: string; // fictional non-dialable
  priorityOrder: number;
  availabilityNotes: string;
  status: 'active' | 'archived';
}

export interface PickupAuthorization extends BaseEntity {
  authCode: string;
  childId: string;
  personName: string;
  relationship: string;
  contactRef: string;
  authorizationType: 'regular' | 'temporary' | 'one_time';
  startDate: string;
  endDate: string;
  parentApprovalRef: string;
  verificationNotes: string;
  status: 'pending_review' | 'active' | 'expired' | 'revoked' | 'used';
  usedAt?: string;
}

export type ConsentCategory =
  | 'internal_photo'
  | 'parent_only_media'
  | 'group_activity'
  | 'outdoor_activity'
  | 'field_trip'
  | 'transport'
  | 'optional_event'
  | 'digital_portfolio';

export interface ConsentRecord extends BaseEntity {
  childId: string;
  guardianId: string;
  category: ConsentCategory;
  decision: 'granted' | 'denied' | 'withdrawn' | 'pending';
  effectiveDate: string;
  expiryDate?: string;
  policyVersion: string;
  recordedBy: string;
  notes?: string;
  status: 'active' | 'expired' | 'withdrawn';
}

export interface Enquiry extends BaseEntity {
  enquiryCode: string;
  enquiryDate: string;
  parentName: string;
  contactNumber: string;
  email: string;
  childDisplayName: string;
  approxAge: string;
  preferredProgramId: string;
  preferredBranchId: string;
  preferredJoiningDate: string;
  careRequirement: string;
  source: 'Walk-in' | 'Website' | 'Phone' | 'Parent referral' | 'Social media' | 'Community event' | 'Other';
  assignedStaffId: string;
  followUpDate: string;
  notes: string;
  status:
    | 'new'
    | 'contacted'
    | 'visit_scheduled'
    | 'visit_completed'
    | 'application_pending'
    | 'admission_pending'
    | 'confirmed'
    | 'waiting_list'
    | 'not_proceeding';
}

export interface CentreVisit extends BaseEntity {
  enquiryId: string;
  parentName: string;
  branchId: string;
  programId: string;
  counsellorId: string;
  visitDate: string;
  startTime: string;
  durationMins: number;
  purpose: string;
  questions: string;
  outcome: string;
  followUpDate: string;
  status: 'scheduled' | 'completed' | 'rescheduled' | 'cancelled';
}

export interface WaitingListEntry extends BaseEntity {
  enquiryId?: string;
  childRefName: string;
  programId: string;
  branchId: string;
  desiredStartDate: string;
  careSchedule: string;
  priority: 'normal' | 'sibling' | 'high';
  assignedStaffId: string;
  notes: string;
  status: 'waiting' | 'space_available' | 'offer_recorded' | 'accepted' | 'declined' | 'enrolled' | 'closed';
}

export interface AttendanceSession extends BaseEntity {
  childId: string;
  branchId: string;
  classroomId: string;
  date: string;
  expectedArrival: string;
  expectedDeparture: string;
  checkInTime?: string;
  checkOutTime?: string;
  checkInBy?: string;
  checkOutBy?: string;
  accompanyingPerson?: string;
  pickupPersonName?: string;
  pickupAuthorizationId?: string;
  handoverVerifiedBy?: string;
  handoverNotes?: string;
  arrivalNotes?: string;
  lateArrivalMinutes: number;
  latePickupMinutes: number;
  status:
    | 'not_arrived'
    | 'checked_in'
    | 'late_arrival'
    | 'checked_out'
    | 'absent'
    | 'approved_leave'
    | 'correction_pending';
  correctionReason?: string;
}

export type DailyCareEventType =
  | 'check_in'
  | 'meal'
  | 'snack'
  | 'water'
  | 'nap'
  | 'toileting'
  | 'hygiene'
  | 'learning'
  | 'outdoor_play'
  | 'mood'
  | 'parent_note'
  | 'media'
  | 'incident'
  | 'check_out';

export interface DailyCareEvent extends BaseEntity {
  childId: string;
  classroomId: string;
  branchId: string;
  date: string;
  eventTime: string;
  eventType: DailyCareEventType;
  title: string;
  description: string;
  recordedBy: string;
  visibility: 'parent_visible' | 'staff_only' | 'restricted';
  metadata?: Record<string, string | number | boolean>;
  status: 'draft' | 'published' | 'corrected';
}

export interface MealRecord extends BaseEntity {
  childId: string;
  classroomId: string;
  date: string;
  mealTime: string;
  mealType: 'Breakfast' | 'Morning snack' | 'Lunch' | 'Afternoon snack' | 'Evening snack' | 'Parent-provided';
  foodServed: string;
  intakeObservation: 'Ate some' | 'Ate most' | 'Ate all served' | 'Declined' | 'Not observed';
  recordedBy: string;
  notes: string;
  allergyWarningShown?: boolean;
}

export interface NapRecord extends BaseEntity {
  childId: string;
  classroomId: string;
  date: string;
  restStart: string;
  restEnd?: string;
  durationMins: number;
  restStatus: 'resting' | 'completed' | 'quiet_rest' | 'did_not_nap' | 'not_recorded';
  caregiverId: string;
  notes: string;
}

export interface HygieneRecord extends BaseEntity {
  childId: string;
  classroomId: string;
  date: string;
  time: string;
  careType: 'Toilet assistance' | 'Toilet visit' | 'Diaper change' | 'Handwashing' | 'Clothing change' | 'General hygiene';
  notes: string;
  recordedBy: string;
  visibility: 'parent_summary' | 'staff_only';
}

export interface MoodObservation extends BaseEntity {
  childId: string;
  classroomId: string;
  date: string;
  time: string;
  mood: 'Cheerful' | 'Calm' | 'Engaged' | 'Resting' | 'Seeking reassurance' | 'Unsettled' | 'Quiet';
  context: string;
  supportProvided: string;
  recordedBy: string;
  visibility: 'parent_visible' | 'staff_only';
}

export interface DailyReport extends BaseEntity {
  childId: string;
  classroomId: string;
  branchId: string;
  date: string;
  attendanceSummary: string;
  mealsSummary: string;
  napSummary: string;
  learningSummary: string;
  moodSummary: string;
  teacherSummary: string;
  parentAcknowledgedAt?: string;
  publishedBy?: string;
  status: 'draft' | 'pending_review' | 'ready' | 'published' | 'corrected';
}

export interface DailyRoutine extends BaseEntity {
  classroomId: string;
  activityType: string;
  title: string;
  startTime: string;
  endTime: string;
  responsibleStaff: string;
  instructions: string;
  status: 'active' | 'cancelled';
}

export interface LearningTheme extends BaseEntity {
  code: string;
  title: string;
  programId: string;
  learningArea: string;
  durationWeeks: number;
  description: string;
  status: 'active' | 'upcoming' | 'completed';
}

export interface LearningActivity extends BaseEntity {
  activityCode: string;
  title: string;
  themeId: string;
  programId: string;
  classroomId: string;
  learningArea: string;
  activityType: string;
  plannedDate: string;
  durationMins: number;
  materialsNeeded: string;
  description: string;
  responsibleTeacherId: string;
  status: 'planned' | 'in_progress' | 'completed' | 'rescheduled' | 'cancelled';
}

export interface DevelopmentObservation extends BaseEntity {
  childId: string;
  classroomId: string;
  date: string;
  learningArea: string;
  activityContext: string;
  factualObservation: string;
  educatorSupport: string;
  category:
    | 'Not Yet Observed'
    | 'Observed with Support'
    | 'Observed Independently'
    | 'Observed Consistently in Recorded Contexts';
  recordedBy: string;
  visibility: 'parent_visible' | 'staff_only';
}

export interface PortfolioItem extends BaseEntity {
  childId: string;
  title: string;
  learningArea: string;
  date: string;
  teacherDescription: string;
  artifactColor: string;
  artifactType: 'Drawing' | 'Paper craft' | 'Building activity' | 'Early writing' | 'Storytelling' | 'Group moment';
  consentVerified: boolean;
  visibility: 'parent_visible' | 'draft';
  status: 'draft' | 'published' | 'archived';
}

export interface ParentMeeting extends BaseEntity {
  childId: string;
  guardianId: string;
  teacherId: string;
  purpose: string;
  meetingDate: string;
  startTime: string;
  durationMins: number;
  mode: 'In-person' | 'Phone call' | 'Video call';
  agenda: string;
  discussionSummary: string;
  agreedActions: string;
  status: 'requested' | 'scheduled' | 'completed' | 'rescheduled' | 'cancelled';
}

export interface WellnessRecord extends BaseEntity {
  childId: string;
  date: string;
  recordType: 'Allergy information' | 'Dietary preference' | 'Food restriction' | 'Wellness observation' | 'Care instruction';
  ingredientRef?: string;
  description: string;
  parentInstruction: string;
  reviewedDate: string;
  recordedBy: string;
  status: 'active' | 'needs_review' | 'archived';
}

export interface IncidentReport extends BaseEntity {
  incidentCode: string;
  childId: string;
  branchId: string;
  classroomId: string;
  date: string;
  time: string;
  location: string;
  category: 'Accidental injury' | 'Health observation' | 'Property damage' | 'Care concern' | 'Handover concern' | 'Other';
  factualDescription: string;
  immediateActions: string;
  reportingStaff: string;
  parentContacted: boolean;
  parentAcknowledgedAt?: string;
  supervisorReview?: string;
  status: 'draft' | 'reported' | 'under_review' | 'parent_update_prepared' | 'acknowledged' | 'closed';
}

export interface SafeguardingRecord extends BaseEntity {
  concernCode: string;
  childId: string;
  branchId: string;
  reportedDate: string;
  reportingStaff: string;
  factualObservation: string;
  assignedDesignatedStaff: string;
  actionRecord: string;
  status: 'open' | 'under_review' | 'action_documented' | 'closed';
}

export interface Message extends BaseEntity {
  conversationId: string;
  childId?: string;
  senderRole: 'parent' | 'teacher' | 'admin';
  senderName: string;
  recipientName: string;
  text: string;
  sentAt: string;
  read: boolean;
}

export interface Announcement extends BaseEntity {
  title: string;
  description: string;
  category: 'General notice' | 'Holiday' | 'Classroom update' | 'Event' | 'Parent meeting' | 'Fee reminder' | 'Meal menu update';
  branchId: string; // 'all' or branch id
  audience: 'All parents' | 'Branch parents' | 'Classroom parents' | 'Staff';
  publishDate: string;
  expiryDate: string;
  priority: 'normal' | 'important';
  pinned: boolean;
  acknowledgmentRequired: boolean;
  acknowledgedCount: number;
  status: 'draft' | 'published' | 'expired';
}

export interface MediaAlbum extends BaseEntity {
  name: string;
  branchId: string;
  classroomId: string;
  date: string;
  description: string;
  childIds: string[];
  consentCheckPassed: boolean;
  itemCount: number;
  accentColor: string;
  status: 'draft' | 'pending_review' | 'published' | 'withdrawn';
}

export interface ParentRequest extends BaseEntity {
  requestCode: string;
  guardianId: string;
  childId: string;
  branchId: string;
  requestType:
    | 'Leave request'
    | 'Late arrival notice'
    | 'Early pickup notice'
    | 'Temporary pickup authorization request'
    | 'Parent meeting request'
    | 'Fee clarification'
    | 'Care instruction update'
    | 'General enquiry';
  description: string;
  requestedDate: string;
  assignedStaffId: string;
  response?: string;
  status: 'submitted' | 'under_review' | 'approved' | 'rejected' | 'completed';
}

export interface DaycareEnrollment extends BaseEntity {
  childId: string;
  branchId: string;
  planName: 'Half-day care' | 'Full-day care' | 'Extended-day care' | 'After-school care';
  startDate: string;
  scheduledArrival: string;
  scheduledDeparture: string;
  monthlyFeePaise: number;
  hourlyExtensionRatePaise: number;
  gracePeriodMins: number;
  status: 'active' | 'paused' | 'ended';
}

export interface ExtendedCareRecord extends BaseEntity {
  childId: string;
  branchId: string;
  date: string;
  standardDeparture: string;
  recordedDeparture: string;
  gracePeriodMins: number;
  rawExtensionMins: number;
  billableMins: number;
  ratePerHourPaise: number;
  calculatedAmountPaise: number;
  approvalStatus: 'pending_review' | 'approved' | 'waived' | 'billed';
  notes: string;
}

export interface FeeStructure extends BaseEntity {
  code: string;
  programId: string;
  branchId: string;
  session: string;
  category: string;
  amountPaise: number;
  frequency: 'Monthly' | 'Term' | 'Quarterly' | 'One-time';
  version: number;
  status: 'active' | 'archived';
}

export interface FeeDemand extends BaseEntity {
  invoiceNumber: string;
  childId: string;
  branchId: string;
  category: string;
  description: string;
  dueDate: string;
  grossAmountPaise: number;
  discountPaise: number;
  waiverPaise: number;
  paidAmountPaise: number;
  status: 'unpaid' | 'partial' | 'paid' | 'overdue' | 'waived';
}

export interface PaymentRecord extends BaseEntity {
  receiptNumber: string;
  childId: string;
  feeDemandId: string;
  branchId: string;
  amountPaise: number;
  paymentDate: string;
  method: 'Cash' | 'UPI reference' | 'Bank transfer' | 'Cheque' | 'Card reference';
  reference: string;
  collectedBy: string;
  notes: string;
  status: 'completed' | 'reversed' | 'refunded';
}

export interface ExpenseRecord extends BaseEntity {
  voucherNumber: string;
  date: string;
  branchId: string;
  category: string;
  vendor: string;
  description: string;
  amountPaise: number;
  paymentMethod: string;
  approvalStatus: 'approved' | 'pending';
}

export interface StaffMember extends BaseEntity {
  staffCode: string;
  name: string;
  role: string;
  branchId: string;
  classroomId?: string;
  qualificationRef: string;
  experienceYears: number;
  joiningDate: string;
  shiftName: string;
  shiftStart: string;
  shiftEnd: string;
  basicSalaryPaise: number;
  attendanceToday: 'present' | 'absent' | 'leave' | 'off_duty';
  employmentStatus: 'active' | 'on_leave' | 'inactive';
  trainingCompletedCount: number;
  trainingDueCount: number;
}

export interface PayrollRecord extends BaseEntity {
  staffId: string;
  branchId: string;
  monthLabel: string;
  basicPaise: number;
  allowancesPaise: number;
  deductionsPaise: number;
  netPayPaise: number;
  paymentRef?: string;
  status: 'draft' | 'approved' | 'paid';
}

export interface MealPlanItem extends BaseEntity {
  branchId: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  mealType: 'Morning snack' | 'Lunch' | 'Afternoon snack';
  foodItems: string;
  ingredients: string;
  potentialAllergens: string;
  status: 'published' | 'draft';
}

export interface TransportRoute extends BaseEntity {
  routeCode: string;
  routeName: string;
  branchId: string;
  vehicleRef: string;
  driverName: string;
  attendantName: string;
  boardingPoints: string[];
  capacity: number;
  allocatedChildrenCount: number;
  status: 'active' | 'inactive';
}

export interface TransportEvent extends BaseEntity {
  routeId: string;
  childId: string;
  date: string;
  boardingPoint: string;
  eventType: 'Boarded as Recorded' | 'Arrived at Centre' | 'Departure Recorded' | 'Drop-off Handover Recorded' | 'Exception Review';
  eventTime: string;
  recordedBy: string;
  notes: string;
}

export interface SchoolEvent extends BaseEntity {
  eventCode: string;
  title: string;
  type: string;
  branchId: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  coordinator: string;
  permissionRequired: boolean;
  participantCount: number;
  status: 'upcoming' | 'completed' | 'cancelled';
}

export interface InventoryItem extends BaseEntity {
  itemCode: string;
  name: string;
  category: string;
  branchId: string;
  classroomId?: string;
  quantity: number;
  minStock: number;
  condition: 'Good' | 'Fair' | 'Needs repair';
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
}

export interface MaintenanceTask extends BaseEntity {
  taskCode: string;
  branchId: string;
  facility: string;
  taskType: 'Cleaning checklist' | 'Toy sanitization' | 'Maintenance' | 'Inspection';
  assignedTo: string;
  scheduledDate: string;
  completedDate?: string;
  notes: string;
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
}

export interface VisitorRecord extends BaseEntity {
  visitorCode: string;
  visitorName: string;
  purpose: string;
  branchId: string;
  hostStaff: string;
  arrivalTime: string;
  departureTime?: string;
  date: string;
  status: 'on_site' | 'checked_out';
}

export interface ApprovalRequest extends BaseEntity {
  requestCode: string;
  module: string;
  sourceRecordId: string;
  title: string;
  requestedBy: string;
  requestDate: string;
  branchId: string;
  decisionNotes?: string;
  status: 'pending' | 'approved' | 'rejected' | 'returned';
}

export interface NotificationItem extends BaseEntity {
  title: string;
  message: string;
  category: 'attendance' | 'handover' | 'care' | 'finance' | 'communication' | 'operations';
  targetRoute: string;
  read: boolean;
  branchId: string;
}

export interface ActivityLog extends BaseEntity {
  userName: string;
  roleLabel: string;
  branchId: string;
  module: string;
  recordRef: string;
  action: string;
  description: string;
}

export interface InstitutionSettings {
  id: 'default';
  institutionName: string;
  logoDataUrl?: string;
  address: string;
  phone: string;
  email: string;
  directorName: string;
  operatingHours: string;
  academicSession: string;
  currency: string;
  lateArrivalThresholdMins: number;
  pickupReminderThresholdMins: number;
  defaultGracePeriodMins: number;
  defaultCoverageTarget: number;
  consentPolicyVersion: string;
  parentReadingSize: 'normal' | 'large';
  tableDensity: 'comfortable' | 'compact';
  updatedAt: string;
}
