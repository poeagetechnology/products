export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  archivedAt?: string | null;
}

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  city: string;
  district: string;
  state: string;
  address: string;
  phone: string;
  email: string;
  managerName: string;
  openingDate: string;
  workingHours: string;
  classroomCount: number;
  status: 'active' | 'inactive';
}

export type LeadSource =
  | 'Walk-in'
  | 'Website enquiry'
  | 'Phone enquiry'
  | 'Facebook campaign'
  | 'Instagram campaign'
  | 'Google campaign'
  | 'Student referral'
  | 'Parent referral'
  | 'Educational event'
  | 'Seminar'
  | 'School outreach'
  | 'Other';

export type PipelineStage =
  | 'New Enquiry'
  | 'Contacted'
  | 'Counselling Scheduled'
  | 'Counselling Completed'
  | 'Demo Class Scheduled'
  | 'Demo Class Attended'
  | 'Interested'
  | 'Fee Discussion'
  | 'Registration Pending'
  | 'Admission Confirmed'
  | 'Follow-up Later'
  | 'Lost'
  | 'Not Interested';

export interface Enquiry extends BaseEntity {
  enquiryNo: string;
  enquiryDate: string;
  studentName: string;
  phone: string;
  email: string;
  guardianName: string;
  guardianPhone: string;
  educationLevel: string;
  previousQualification: string;
  currentInstitution: string;
  courseId: string;
  targetExam: string;
  preferredTiming: string;
  preferredMode: 'Offline' | 'Online' | 'Hybrid';
  branchId: string;
  leadSource: LeadSource;
  campaignId?: string;
  assignedCounsellor: string;
  priority: 'High' | 'Medium' | 'Low';
  nextFollowUpDate: string;
  lastContactDate: string;
  stage: PipelineStage;
  probability: number;
  lostReason?: string;
  notes: string;
  convertedStudentId?: string;
  status: 'Open' | 'Converted' | 'Archived' | 'Lost';
}

export interface LeadStageHistory extends BaseEntity {
  enquiryId: string;
  fromStage: PipelineStage | null;
  toStage: PipelineStage;
  changedBy: string;
  reason?: string;
}

export interface FollowUp extends BaseEntity {
  enquiryId: string;
  studentName: string;
  branchId: string;
  assignedCounsellor: string;
  followUpDate: string;
  followUpTime: string;
  method: 'Phone' | 'In-person' | 'Email reference' | 'WhatsApp reference' | 'Other';
  priority: 'High' | 'Medium' | 'Low';
  discussionNotes: string;
  outcome: string;
  nextFollowUpDate?: string;
  status: 'Scheduled' | 'Pending' | 'Completed' | 'Overdue' | 'Rescheduled' | 'Cancelled';
}

export interface CounsellingAppointment extends BaseEntity {
  enquiryId: string;
  studentName: string;
  guardianName: string;
  counsellor: string;
  courseId: string;
  recommendedPackageId?: string;
  appointmentDate: string;
  startTime: string;
  durationMinutes: number;
  branchId: string;
  mode: 'In-person' | 'Phone' | 'Online meeting reference';
  academicGoals: string;
  outcome: string;
  nextFollowUpDate?: string;
  notes: string;
  status: 'Scheduled' | 'Completed' | 'Rescheduled' | 'Cancelled' | 'No-show';
}

export interface DemoClass extends BaseEntity {
  demoCode: string;
  title: string;
  courseId: string;
  subjectId: string;
  facultyId: string;
  branchId: string;
  classroomId: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  capacity: number;
  mode: 'Offline' | 'Online' | 'Hybrid';
  status: 'Scheduled' | 'Completed' | 'Cancelled';
}

export interface DemoRegistration extends BaseEntity {
  demoClassId: string;
  enquiryId: string;
  studentName: string;
  registrationDate: string;
  attendanceStatus: 'Registered' | 'Attended' | 'Absent';
  interestLevel: 'High' | 'Medium' | 'Low';
  feedback: string;
  assignedCounsellor: string;
  followUpDate?: string;
}

export interface Course extends BaseEntity {
  code: string;
  name: string;
  category:
    | 'Competitive Examination'
    | 'School Tuition'
    | 'Entrance Examination'
    | 'Foundation Program'
    | 'Language Training'
    | 'Skill Development'
    | 'Test Series';
  targetExam: string;
  description: string;
  duration: number;
  durationUnit: 'months' | 'weeks';
  plannedHours: number;
  eligibility: string;
  learningMode: 'Offline' | 'Online' | 'Hybrid';
  standardFeePaise: number;
  registrationFeePaise: number;
  materialFeePaise: number;
  maxBatchCapacity: number;
  accessDurationDays: number;
  branchIds: string[];
  coordinatorName: string;
  version: number;
  status: 'Active' | 'Archived';
}

export interface CoursePackage extends BaseEntity {
  courseId: string;
  name: string;
  type: string;
  learningHours: number;
  includesTestSeries: boolean;
  includesMaterial: boolean;
  includesMentoring: boolean;
  accessDurationDays: number;
  baseFeePaise: number;
  installmentAllowed: boolean;
  branchIds: string[];
  status: 'Active' | 'Inactive';
}

export interface Subject extends BaseEntity {
  code: string;
  name: string;
  courseId: string;
  coordinatorId?: string;
  plannedHours: number;
  description: string;
  displayOrder: number;
  status: 'Active' | 'Inactive';
}

export interface SyllabusTopic extends BaseEntity {
  courseId: string;
  subjectId: string;
  unitName: string;
  chapterName: string;
  topicName: string;
  plannedHours: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  sequence: number;
  learningObjectives: string;
  completedBatchIds: string[];
  status: 'Not Started' | 'Planned' | 'In Progress' | 'Completed';
}

export type StudentStatus =
  | 'Active'
  | 'On Hold'
  | 'Temporarily Paused'
  | 'Course Completed'
  | 'Withdrawn'
  | 'Transferred'
  | 'Alumni'
  | 'Archived';

export interface Student extends BaseEntity {
  studentNo: string;
  name: string;
  dob: string;
  gender?: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  email: string;
  phone: string;
  address: string;
  district: string;
  state: string;
  postalCode: string;
  guardianName: string;
  guardianPhone: string;
  guardianRelation: string;
  educationLevel: string;
  currentInstitution: string;
  targetExam: string;
  branchId: string;
  admissionDate: string;
  enquiryId?: string;
  assignedCounsellor: string;
  status: StudentStatus;
  notes?: string;
  photoDataUrl?: string;
}

export interface CourseEnrolment extends BaseEntity {
  enrolmentNo: string;
  studentId: string;
  courseId: string;
  packageId: string;
  branchId: string;
  batchId: string;
  learningMode: 'Offline' | 'Online' | 'Hybrid';
  startDate: string;
  expectedEndDate: string;
  grossFeePaise: number;
  discountPaise: number;
  scholarshipPaise: number;
  netFeePaise: number;
  courseVersion: number;
  status: 'Active' | 'Completed' | 'Withdrawn' | 'Transferred' | 'Expired';
}

export interface Batch extends BaseEntity {
  code: string;
  name: string;
  courseId: string;
  branchId: string;
  academicSession: string;
  category:
    | 'Morning'
    | 'Afternoon'
    | 'Evening'
    | 'Weekend'
    | 'Regular'
    | 'Intensive'
    | 'Crash course'
    | 'Repeaters'
    | 'Foundation'
    | 'Online'
    | 'Hybrid';
  startDate: string;
  endDate: string;
  maxCapacity: number;
  learningMode: 'Offline' | 'Online' | 'Hybrid';
  timingLabel: string;
  facultyIds: string[];
  classroomId?: string;
  coordinatorName: string;
  plannedHours: number;
  color: string;
  status:
    | 'Draft'
    | 'Upcoming'
    | 'Open for Admission'
    | 'Active'
    | 'Full'
    | 'On Hold'
    | 'Completed'
    | 'Cancelled';
}

export interface BatchTransfer extends BaseEntity {
  enrolmentId: string;
  studentId: string;
  fromBatchId: string;
  toBatchId: string;
  effectiveDate: string;
  reason: string;
  feeDiffPaise: number;
  approvedBy?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface WaitingListEntry extends BaseEntity {
  studentId?: string;
  enquiryId?: string;
  studentName: string;
  phone: string;
  courseId: string;
  preferredBatchId: string;
  preferredTiming: string;
  branchId: string;
  requestedDate: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Waiting' | 'Seat Offered' | 'Offer Accepted' | 'Offer Declined' | 'Expired' | 'Converted';
}

export interface Classroom extends BaseEntity {
  code: string;
  name: string;
  branchId: string;
  floor: string;
  capacity: number;
  type:
    | 'Standard classroom'
    | 'Smart classroom'
    | 'Computer laboratory'
    | 'Seminar room'
    | 'Individual tutoring room'
    | 'Online session workspace';
  facilities: string[];
  status: 'Available' | 'Maintenance' | 'Inactive';
}

export interface TimetableSlot extends BaseEntity {
  batchId: string;
  courseId: string;
  subjectId: string;
  facultyId: string;
  branchId: string;
  classroomId: string;
  dayOfWeek: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  startTime: string;
  endTime: string;
  sessionType:
    | 'Regular class'
    | 'Revision class'
    | 'Practical class'
    | 'Doubt-clearing session'
    | 'Mock test'
    | 'Mentoring'
    | 'Demo class'
    | 'Workshop';
  effectiveFrom: string;
  effectiveTo: string;
  status: 'Active' | 'Inactive';
}

export interface ClassSession extends BaseEntity {
  sessionCode: string;
  timetableSlotId?: string;
  batchId: string;
  subjectId: string;
  facultyId: string;
  branchId: string;
  classroomId: string;
  date: string;
  startTime: string;
  endTime: string;
  actualDurationMinutes: number;
  topicName: string;
  mode: 'Offline' | 'Online' | 'Hybrid';
  meetingUrl?: string;
  notes: string;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Rescheduled' | 'Cancelled';
}

export type AttendanceStatus =
  | 'Present'
  | 'Absent'
  | 'Late'
  | 'Approved Leave'
  | 'Excused'
  | 'Not Marked';

export interface AttendanceRecord extends BaseEntity {
  sessionId: string;
  batchId: string;
  studentId: string;
  date: string;
  status: AttendanceStatus;
  notes?: string;
  correctionReason?: string;
}

export interface StudentLeave extends BaseEntity {
  studentId: string;
  enrolmentId: string;
  branchId: string;
  startDate: string;
  endDate: string;
  reason: string;
  appliedDate: string;
  approvedBy?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
}

export interface Assignment extends BaseEntity {
  assignmentCode: string;
  title: string;
  courseId: string;
  batchId: string;
  subjectId: string;
  chapterName: string;
  facultyId: string;
  description: string;
  assignedDate: string;
  dueDate: string;
  maxMarks: number;
  submissionType: 'Written response' | 'Local file upload' | 'Multiple-choice exercise' | 'Offline submission' | 'Practical activity';
  status: 'Draft' | 'Published' | 'Open' | 'Closed' | 'Archived';
}

export interface AssignmentSubmission extends BaseEntity {
  assignmentId: string;
  studentId: string;
  batchId: string;
  submittedDate?: string;
  responseText?: string;
  marksAwarded?: number;
  feedback?: string;
  status: 'Not Submitted' | 'Submitted' | 'Late Submission' | 'Under Review' | 'Evaluated' | 'Returned for Revision';
}

export interface StudentDoubt extends BaseEntity {
  doubtCode: string;
  studentId: string;
  courseId: string;
  subjectId: string;
  chapterName: string;
  topicName: string;
  question: string;
  assignedFacultyId: string;
  priority: 'High' | 'Medium' | 'Low';
  resolution?: string;
  replies: { id: string; author: string; role: string; text: string; createdAt: string }[];
  status: 'Open' | 'Assigned' | 'In Discussion' | 'Answered' | 'Resolved' | 'Reopened';
}

export interface StudyMaterial extends BaseEntity {
  code: string;
  title: string;
  description: string;
  courseId: string;
  subjectId: string;
  chapterName: string;
  topicName: string;
  facultyId: string;
  type:
    | 'PDF notes'
    | 'Chapter summary'
    | 'Practice worksheet'
    | 'Question paper'
    | 'Model answer sheet'
    | 'Formula sheet'
    | 'Presentation'
    | 'Audio lesson'
    | 'Video lesson'
    | 'Reference link';
  referenceUrl?: string;
  fileName?: string;
  fileSizeKb?: number;
  batchIds: string[];
  publishDate: string;
  version: number;
  status: 'Published' | 'Draft' | 'Archived';
}

export interface LearningLesson extends BaseEntity {
  courseId: string;
  subjectId: string;
  moduleName: string;
  chapterName: string;
  title: string;
  description: string;
  type: 'Reading' | 'Recorded video' | 'Audio' | 'Practice activity' | 'Quiz' | 'Downloadable material';
  durationMinutes: number;
  resourceId?: string;
  displayOrder: number;
  required: boolean;
  completedByStudentIds: string[];
  bookmarkedByStudentIds: string[];
  status: 'Published' | 'Draft';
}

export type QuestionType =
  | 'single_mcq'
  | 'multi_mcq'
  | 'true_false'
  | 'numerical'
  | 'short_answer'
  | 'descriptive';

export interface Question extends BaseEntity {
  code: string;
  title: string;
  text: string;
  courseId: string;
  subjectId: string;
  chapterName: string;
  topicName: string;
  difficulty: 'Easy' | 'Moderate' | 'Difficult';
  type: QuestionType;
  options: { id: string; text: string }[];
  correctAnswer: string; // single option id, comma-separated for multi, numeric value, or text
  numericTolerance?: number;
  explanation: string;
  marks: number;
  negativeMarks: number;
  estimatedSeconds: number;
  tags: string[];
  authorName: string;
  reviewStatus: 'Draft' | 'Approved' | 'Rejected';
  version: number;
  status: 'Active' | 'Archived';
}

export interface TestSeries extends BaseEntity {
  code: string;
  name: string;
  courseId: string;
  targetExam: string;
  category: string;
  description: string;
  startDate: string;
  endDate: string;
  pricePaise: number;
  accessDurationDays: number;
  status: 'Active' | 'Upcoming' | 'Completed';
}

export interface TestQuestionSnapshot {
  questionId: string;
  version: number;
  title: string;
  text: string;
  subjectId: string;
  topicName: string;
  difficulty: 'Easy' | 'Moderate' | 'Difficult';
  type: QuestionType;
  options: { id: string; text: string }[];
  correctAnswer: string;
  numericTolerance?: number;
  explanation: string;
  marks: number;
  negativeMarks: number;
}

export interface TestExam extends BaseEntity {
  code: string;
  name: string;
  courseId: string;
  testSeriesId?: string;
  batchIds: string[];
  type: 'Weekly test' | 'Chapter-wise test' | 'Subject-wise test' | 'Full syllabus test' | 'Mock examination' | 'Practice';
  mode: 'Online' | 'Offline' | 'Practice' | 'Timed mock';
  availableFrom: string;
  availableTo: string;
  durationMinutes: number;
  maxMarks: number;
  qualifyingMarks: number;
  maxAttempts: number;
  negativeMarkingEnabled: boolean;
  allowAnswerReview: boolean;
  randomizeQuestions: boolean;
  instructions: string;
  questionSnapshots: TestQuestionSnapshot[];
  status: 'Draft' | 'Scheduled' | 'Active' | 'Completed' | 'Published';
}

export interface TestAttempt extends BaseEntity {
  testId: string;
  studentId: string;
  batchId: string;
  attemptNo: number;
  startedAt: string;
  deadlineAt: string;
  submittedAt?: string;
  responses: Record<string, string>;
  markedForReview: string[];
  visitedIds: string[];
  status: 'In Progress' | 'Submitted' | 'Evaluated' | 'Expired';
  obtainedMarks?: number;
  maxMarks: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  pendingEvaluationCount: number;
  accuracyPercent?: number;
  attemptRatePercent?: number;
  scorePercent?: number;
  rank?: number;
  resultStatus: 'Pending Evaluation' | 'Evaluated' | 'Approved' | 'Published' | 'Withheld';
  evaluatorNotes?: string;
}

export interface FeeStructure extends BaseEntity {
  code: string;
  courseId: string;
  packageId?: string;
  branchId: string;
  academicSession: string;
  category:
    | 'Registration fee'
    | 'Admission fee'
    | 'Course tuition fee'
    | 'Study material fee'
    | 'Test series fee'
    | 'Online access fee'
    | 'Mentoring fee'
    | 'Hostel fee';
  amountPaise: number;
  effectiveDate: string;
  dueRule: string;
  refundable: boolean;
  mandatory: boolean;
  version: number;
  status: 'Active' | 'Inactive';
}

export interface FeeDemand extends BaseEntity {
  invoiceNo: string;
  studentId: string;
  enrolmentId: string;
  branchId: string;
  courseId: string;
  category: string;
  grossAmountPaise: number;
  discountPaise: number;
  scholarshipPaise: number;
  netAmountPaise: number;
  paidAmountPaise: number;
  refundedAmountPaise: number;
  dueDate: string;
  description: string;
  status: 'Upcoming' | 'Due' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Waived' | 'Cancelled';
}

export interface Payment extends BaseEntity {
  receiptNo: string;
  studentId: string;
  feeDemandId: string;
  branchId: string;
  amountPaise: number;
  paymentDate: string;
  method: 'Cash' | 'UPI' | 'Bank transfer' | 'Card reference' | 'Cheque' | 'Other';
  transactionRef: string;
  collectedBy: string;
  remarks: string;
  reversed: boolean;
  reversalReason?: string;
}

export interface DiscountOrScholarship extends BaseEntity {
  code: string;
  name: string;
  kind: 'Discount' | 'Scholarship';
  category: string;
  studentId?: string;
  courseId?: string;
  branchId?: string;
  discountType: 'Fixed' | 'Percentage';
  value: number; // paise if fixed, percent (0-100) if percentage
  awardedAmountPaise: number;
  approvedBy: string;
  awardDate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface Expense extends BaseEntity {
  voucherNo: string;
  date: string;
  branchId: string;
  category: string;
  vendor: string;
  description: string;
  amountPaise: number;
  method: 'Cash' | 'UPI' | 'Bank transfer' | 'Cheque' | 'Card reference';
  reference: string;
  enteredBy: string;
  status: 'Pending' | 'Approved' | 'Reversed';
}

export interface RenewalRequest extends BaseEntity {
  studentId: string;
  enrolmentId: string;
  courseId: string;
  branchId: string;
  existingEndDate: string;
  newPackageId: string;
  newStartDate: string;
  newEndDate: string;
  renewalFeePaise: number;
  discountPaise: number;
  assignedCounsellor: string;
  status: 'Upcoming' | 'Contact Pending' | 'Contacted' | 'Interested' | 'Renewal Confirmed' | 'Declined' | 'Expired';
}

export interface RefundRecord extends BaseEntity {
  refundNo: string;
  studentId: string;
  paymentId?: string;
  branchId: string;
  requestedPaise: number;
  approvedPaise: number;
  reason: string;
  refundDate?: string;
  methodRef?: string;
  status: 'Requested' | 'Under Review' | 'Approved' | 'Rejected' | 'Recorded' | 'Cancelled';
}

export interface StaffMember extends BaseEntity {
  employeeNo: string;
  name: string;
  kind: 'Faculty' | 'Staff';
  designation: string;
  qualification: string;
  subjectExpertise: string[];
  experienceYears: number;
  branchId: string;
  employmentType: 'Full-time' | 'Part-time' | 'Visiting faculty' | 'Freelance tutor' | 'Hourly faculty';
  joiningDate: string;
  email: string;
  phone: string;
  salaryType: 'Fixed Monthly' | 'Hourly' | 'Per Session';
  baseSalaryPaise: number;
  hourlyRatePaise: number;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export interface PayrollRecord extends BaseEntity {
  payrollNo: string;
  staffId: string;
  branchId: string;
  monthLabel: string; // e.g. 2026-12
  eligibleHours: number;
  baseEarningsPaise: number;
  hourlyEarningsPaise: number;
  incentivesPaise: number;
  deductionsPaise: number;
  netSalaryPaise: number;
  paidDate?: string;
  status: 'Draft' | 'Approved' | 'Paid';
}

export interface MarketingCampaign extends BaseEntity {
  code: string;
  name: string;
  channel: 'Facebook' | 'Instagram' | 'Google' | 'YouTube' | 'Website' | 'Seminar' | 'School outreach' | 'Print' | 'Referral' | 'Walk-in';
  courseId: string;
  branchId: string;
  startDate: string;
  endDate: string;
  budgetPaise: number;
  actualSpendPaise: number;
  responsibleStaff: string;
  objective: string;
  status: 'Planned' | 'Active' | 'Completed' | 'Paused';
}

export interface ReferralRecord extends BaseEntity {
  referralCode: string;
  referrerType: 'Student' | 'Alumni' | 'Guardian' | 'Faculty' | 'Staff' | 'External partner';
  referrerName: string;
  enquiryId?: string;
  referredName: string;
  courseId: string;
  branchId: string;
  referralDate: string;
  rewardPaise: number;
  admissionStatus: 'Pending' | 'Admitted' | 'Declined';
  rewardStatus: 'Pending' | 'Approved' | 'Paid' | 'Rejected';
}

export interface InventoryItem extends BaseEntity {
  code: string;
  name: string;
  category:
    | 'Printed books'
    | 'Course modules'
    | 'Practice workbooks'
    | 'Mock test papers'
    | 'Stationery'
    | 'Student ID cards'
    | 'Learning kits'
    | 'Classroom supplies';
  courseId?: string;
  sku: string;
  unit: string;
  purchaseCostPaise: number;
  sellingPricePaise: number;
  stockQty: number;
  minStockQty: number;
  location: string;
  branchId: string;
  status: 'Active' | 'Inactive';
}

export interface InventoryTransaction extends BaseEntity {
  itemId: string;
  branchId: string;
  type: 'Purchase receipt' | 'Student distribution' | 'Sale' | 'Return' | 'Adjustment' | 'Damaged stock';
  quantity: number; // positive adds, negative deducts
  studentId?: string;
  vendorId?: string;
  reference: string;
  date: string;
  notes: string;
}

export interface Vendor extends BaseEntity {
  code: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  category: string;
  paymentTerms: string;
  status: 'Active' | 'Inactive';
}

export interface HostelRoom extends BaseEntity {
  hostelName: string;
  branchId: string;
  floor: string;
  roomNo: string;
  roomType: 'AC Single' | 'AC Twin' | 'Non-AC Twin' | 'Non-AC Triple' | 'Dormitory';
  capacity: number;
  occupiedBeds: number;
  monthlyFeePaise: number;
  facilities: string[];
  status: 'Available' | 'Full' | 'Maintenance';
}

export interface HostelAllocation extends BaseEntity {
  studentId: string;
  roomId: string;
  branchId: string;
  bedLabel: string;
  joiningDate: string;
  expectedVacatingDate: string;
  monthlyFeePaise: number;
  depositPaise: number;
  status: 'Active' | 'Checked Out';
}

export interface SupportTicket extends BaseEntity {
  ticketNo: string;
  studentId: string;
  branchId: string;
  category:
    | 'Academic support'
    | 'Course access'
    | 'Fee clarification'
    | 'Batch transfer'
    | 'Attendance correction'
    | 'Test issue'
    | 'Study material'
    | 'Hostel request'
    | 'General support';
  subject: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
  assignedStaff: string;
  resolution?: string;
  status: 'Open' | 'Assigned' | 'In Progress' | 'Awaiting Student' | 'Resolved' | 'Closed';
}

export interface CertificateRecord extends BaseEntity {
  certificateNo: string;
  studentId: string;
  courseId: string;
  branchId: string;
  type:
    | 'Course completion'
    | 'Participation'
    | 'Workshop completion'
    | 'Test series completion'
    | 'Skill training completion'
    | 'Achievement';
  completionDate: string;
  issueDate: string;
  approvedBy: string;
  status: 'Pending' | 'Approved' | 'Issued';
}

export interface Announcement extends BaseEntity {
  title: string;
  body: string;
  audience: 'All users' | 'Branch' | 'Course' | 'Batch' | 'Faculty' | 'Students' | 'Guardians';
  branchId?: string;
  priority: 'High' | 'Normal' | 'Low';
  publishedDate: string;
  authorName: string;
  status: 'Published' | 'Draft';
}

export interface NotificationItem extends BaseEntity {
  title: string;
  message: string;
  category: 'Admission' | 'Fee' | 'Attendance' | 'Test' | 'Academic' | 'Approval' | 'System';
  branchId?: string;
  link?: string;
  read: boolean;
}

export interface SimulatedMessage extends BaseEntity {
  channel: 'Email' | 'SMS' | 'WhatsApp';
  recipient: string;
  templateName: string;
  body: string;
  sentAt: string;
  status: 'Simulated Sent';
}

export interface ApprovalRequest extends BaseEntity {
  requestNo: string;
  module:
    | 'Discount'
    | 'Scholarship'
    | 'Refund'
    | 'Batch Transfer'
    | 'Withdrawal'
    | 'Certificate'
    | 'Payroll'
    | 'Leave'
    | 'Purchase';
  relatedRecordId: string;
  relatedLabel: string;
  branchId: string;
  requestedBy: string;
  requestDate: string;
  assignedApprover: string;
  amountPaise?: number;
  decisionReason?: string;
  decisionDate?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Returned';
}

export interface ActivityLog extends BaseEntity {
  timestamp: string;
  user: string;
  role: string;
  branchId: string;
  module: string;
  action: string;
  relatedRecord: string;
  description: string;
}

export interface InstituteSettings {
  id: string;
  instituteName: string;
  instituteShortName: string;
  instituteType: string;
  logoDataUrl?: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  ownerName: string;
  signatoryLabel: string;
  academicSession: string;
  currency: string;
  hostelEnabled: boolean;
  defaultTaxRatePercent: number;
  attendanceLowThreshold: number;
  weakTopicAccuracyThreshold: number;
  rankingTiePolicy: 'competition' | 'dense' | 'equal';
  discountApprovalThresholdPaise: number;
  demoReferenceDate: string;
  updatedAt: string;
}

export interface EventRecord extends BaseEntity {
  code: string;
  title: string;
  category: 'Seminar' | 'Career guidance' | 'Orientation' | 'Revision workshop' | 'Parent meeting' | 'Mock exam';
  branchId: string;
  venue: string;
  coordinator: string;
  startDate: string;
  endDate: string;
  capacity: number;
  registeredCount: number;
  status: 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled';
}
