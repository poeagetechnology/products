export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  archivedAt?: string;
}

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  city: string;
  district: string;
  address: string;
  phone: string;
  managerName: string;
  openingDate: string;
  operatingHours: string;
  classroomCount: number;
  labCount: number;
  status: 'Active' | 'Inactive';
}

export interface AcademicSession extends BaseEntity {
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status: 'Active' | 'Closed';
}

export type LeadStage =
  | 'New Enquiry'
  | 'Contacted'
  | 'Counselling Scheduled'
  | 'Counselling Completed'
  | 'Demo Scheduled'
  | 'Demo Attended'
  | 'Course Recommended'
  | 'Interested'
  | 'Fee Discussion'
  | 'Admission Pending'
  | 'Admission Confirmed'
  | 'Follow-up Later'
  | 'Lost Lead';

export interface Enquiry extends BaseEntity {
  enquiryNo: string;
  date: string;
  studentName: string;
  mobile: string;
  email: string;
  qualification: string;
  occupation: string;
  previousKnowledge: string;
  interestedCourseId: string;
  careerObjective: string;
  preferredMode: 'Classroom' | 'Practical Lab' | 'Online' | 'Hybrid';
  preferredTiming: 'Morning' | 'Afternoon' | 'Evening' | 'Weekend';
  branchId: string;
  leadSource: string;
  assignedCounsellorId: string;
  followUpDate: string;
  priority: 'High' | 'Medium' | 'Low';
  status: LeadStage;
  lostReason?: string;
  linkedStudentId?: string;
  campaignId?: string;
  notes?: string;
}

export interface FollowUp extends BaseEntity {
  enquiryId: string;
  counsellorId: string;
  date: string;
  channel: 'Phone' | 'Walk-in' | 'Simulated WhatsApp' | 'Simulated Email';
  summary: string;
  nextFollowUpDate?: string;
  outcome: string;
}

export interface CounsellingAppointment extends BaseEntity {
  enquiryId: string;
  studentName: string;
  qualification: string;
  existingSkills: string;
  careerInterest: string;
  recommendedCourseId: string;
  recommendedPath: string;
  counsellorId: string;
  appointmentDate: string;
  preferredBatchId?: string;
  proposedFeePaise: number;
  outcome: 'Scheduled' | 'Completed' | 'Admitted' | 'Follow-up Required';
  notes?: string;
}

export interface DemoSession extends BaseEntity {
  courseId: string;
  trainerId: string;
  branchId: string;
  labId?: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  availableSeats: number;
  registeredEnquiryIds: string[];
  topic: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled' | 'Rescheduled';
}

export interface Course extends BaseEntity {
  code: string;
  name: string;
  category: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: number;
  durationUnit: 'Weeks' | 'Months' | 'Hours';
  theoryHours: number;
  practicalHours: number;
  projectHours: number;
  requiredSoftware: string[];
  minComputerSpec: string;
  prerequisites: string[];
  objectives: string[];
  standardFeePaise: number;
  version: string;
  applicableBranchIds: string[];
  status: 'Draft' | 'Active' | 'Under Revision' | 'Inactive' | 'Archived';
}

export interface CoursePackage extends BaseEntity {
  code: string;
  name: string;
  courseIds: string[];
  theoryHours: number;
  practicalHours: number;
  projectHours: number;
  durationMonths: number;
  packageFeePaise: number;
  studyMaterialsIncluded: boolean;
  status: 'Active' | 'Inactive';
}

export interface CourseModule extends BaseEntity {
  code: string;
  courseId: string;
  name: string;
  description: string;
  theoryHours: number;
  practicalHours: number;
  learningOutcomes: string;
  displayOrder: number;
  prerequisiteModuleIds: string[];
}

export interface CourseTopic extends BaseEntity {
  moduleId: string;
  courseId: string;
  name: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  plannedMinutes: number;
  objective: string;
  requiredSoftware?: string;
}

export interface TechnicalSkill extends BaseEntity {
  code: string;
  name: string;
  category: string;
  description: string;
  expectedCompetency: 'Foundation' | 'Developing' | 'Proficient' | 'Advanced';
  courseIds: string[];
}

export interface Student extends BaseEntity {
  studentId: string;
  admissionNo: string;
  admissionDate: string;
  name: string;
  dob: string;
  email: string;
  mobile: string;
  address: string;
  district: string;
  state: string;
  qualification: string;
  occupation: string;
  guardianName?: string;
  guardianPhone?: string;
  branchId: string;
  existingSkills: string[];
  counsellorId?: string;
  enquiryId?: string;
  academicStatus: 'Active' | 'On Hold' | 'Course Completed' | 'Withdrawn' | 'Alumni' | 'Archived';
  careerStatus: 'Not Registered' | 'Job Seeking' | 'Internship' | 'Interviewing' | 'Placed' | 'Higher Studies';
}

export interface CourseEnrollment extends BaseEntity {
  studentId: string;
  courseId: string;
  courseVersion: string;
  packageId?: string;
  branchId: string;
  batchId?: string;
  trainingMode: 'Classroom' | 'Practical Lab' | 'Online' | 'Hybrid';
  startDate: string;
  expectedEndDate: string;
  grossFeePaise: number;
  discountPaise: number;
  scholarshipPaise: number;
  netFeePaise: number;
  theoryProgressPct: number;
  practicalHoursVerified: number;
  status: 'Active' | 'On Hold' | 'Completed' | 'Withdrawn';
}

export interface Batch extends BaseEntity {
  code: string;
  name: string;
  courseId: string;
  branchId: string;
  startDate: string;
  endDate: string;
  maxStudents: number;
  trainerId: string;
  labId?: string;
  classroom: string;
  batchType: 'Morning' | 'Afternoon' | 'Evening' | 'Weekend' | 'Fast Track' | 'Regular' | 'Corporate' | 'Online' | 'Hybrid';
  theorySchedule: string;
  practicalSchedule: string;
  status: 'Draft' | 'Upcoming' | 'Open for Admission' | 'Active' | 'Full' | 'On Hold' | 'Completed' | 'Cancelled';
}

export interface BatchMembership extends BaseEntity {
  batchId: string;
  enrollmentId: string;
  studentId: string;
  joinedDate: string;
  leftDate?: string;
  status: 'Active' | 'Transferred' | 'Completed' | 'Dropped';
}

export interface BatchTransfer extends BaseEntity {
  enrollmentId: string;
  studentId: string;
  fromBatchId: string;
  toBatchId: string;
  transferDate: string;
  reason: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
}

export interface WaitingListEntry extends BaseEntity {
  studentName: string;
  studentId?: string;
  courseId: string;
  preferredBatchId?: string;
  preferredTiming: string;
  branchId: string;
  requestedDate: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Waiting' | 'Allocated' | 'Cancelled';
}

export interface Trainer extends BaseEntity {
  trainerId: string;
  name: string;
  qualification: string;
  experienceYears: number;
  specialization: string;
  skills: string[];
  branchId: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Visiting';
  joiningDate: string;
  email: string;
  phone: string;
  salaryType: 'Monthly Fixed' | 'Hourly' | 'Per Session';
  baseSalaryPaise: number;
  hourlyRatePaise: number;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export interface Employee extends BaseEntity {
  employeeId: string;
  name: string;
  role: string;
  department: string;
  branchId: string;
  joiningDate: string;
  phone: string;
  email: string;
  baseSalaryPaise: number;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export type ComputerStatus =
  | 'Available'
  | 'Reserved'
  | 'Allocated'
  | 'Under Maintenance'
  | 'Faulty'
  | 'Out of Service'
  | 'Retired';

export interface ComputerLab extends BaseEntity {
  code: string;
  name: string;
  branchId: string;
  building: string;
  floor: string;
  roomNo: string;
  labType:
    | 'General Computer Lab'
    | 'Programming Lab'
    | 'Web Development Lab'
    | 'AI and Data Science Lab'
    | 'Design and Multimedia Lab'
    | 'Hardware and Networking Lab'
    | 'Examination Lab';
  totalSeats: number;
  rows: number;
  cols: number;
  powerBackup: string;
  networkType: string;
  labAdminName: string;
  operatingHours: string;
  status: 'Available' | 'Reserved' | 'Under Maintenance' | 'Closed' | 'Inactive';
}

export interface ComputerAsset extends BaseEntity {
  assetId: string;
  code: string;
  name: string;
  labId: string;
  branchId: string;
  workstationNo: string;
  row: number;
  col: number;
  manufacturer: string;
  model: string;
  processor: string;
  ramGB: number;
  storageType: 'NVMe SSD' | 'SATA SSD' | 'HDD';
  storageGB: number;
  graphics: string;
  os: string;
  serialNo: string;
  purchaseDate: string;
  purchaseCostPaise: number;
  warrantyExpiry: string;
  lastServiceDate: string;
  condition: 'Excellent' | 'Good' | 'Fair' | 'Requires Maintenance' | 'Unusable';
  status: ComputerStatus;
}

export interface LabReservation extends BaseEntity {
  reservationNo: string;
  labId: string;
  branchId: string;
  courseId: string;
  batchId: string;
  trainerId: string;
  requiredWorkstations: number;
  date: string;
  startTime: string;
  endTime: string;
  purpose:
    | 'Regular practical class'
    | 'Coding practice'
    | 'Practical examination'
    | 'Project work'
    | 'Demo session'
    | 'Corporate training'
    | 'Workshop';
  approvalStatus: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled' | 'Completed';
}

export interface WorkstationAllocation extends BaseEntity {
  studentId: string;
  enrollmentId?: string;
  batchId?: string;
  labId: string;
  computerAssetId: string;
  workstationNo: string;
  date: string;
  startTime: string;
  endTime: string;
  allocationType: 'Scheduled practical session' | 'Individual practice' | 'Examination' | 'Project work' | 'Demo class' | 'Corporate training';
  status: 'Reserved' | 'Allocated' | 'In Use as Recorded' | 'Released' | 'Cancelled';
}

export interface SoftwareProduct extends BaseEntity {
  softwareCode: string;
  name: string;
  publisher: string;
  versionRef: string;
  category: string;
  licenseModel: 'Open-source' | 'Subscription' | 'Perpetual' | 'Educational' | 'Trial';
  minRamGB: number;
  applicableCourseIds: string[];
  installedCount: number;
  renewalDate?: string;
  status: 'Active' | 'Update Required' | 'Deprecated';
}

export interface SoftwareLicenseRecord extends BaseEntity {
  softwareId: string;
  softwareName: string;
  licenseType: 'Open-source reference' | 'Subscription' | 'Perpetual' | 'Educational license' | 'Trial' | 'Device-based license';
  supplier: string;
  purchaseRef: string;
  purchasedSeats: number;
  allocatedSeats: number;
  purchaseDate: string;
  renewalDate: string;
  costPaise: number;
  responsibleStaff: string;
  status: 'Active' | 'Expiring Soon' | 'Expired' | 'Over-Allocated';
}

export interface MaintenanceTicket extends BaseEntity {
  ticketNo: string;
  computerAssetId: string;
  labId: string;
  branchId: string;
  reportedBy: string;
  reportDate: string;
  category: string;
  description: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  assignedTechnician: string;
  expectedResolutionDate: string;
  resolution?: string;
  partsUsed?: string;
  costPaise: number;
  status: 'Reported' | 'Assigned' | 'Diagnosing' | 'Under Repair' | 'Awaiting Parts' | 'Resolved' | 'Verified' | 'Closed';
}

export interface TrainingSession extends BaseEntity {
  sessionNo: string;
  batchId: string;
  courseId: string;
  branchId: string;
  moduleName: string;
  topicName: string;
  trainerId: string;
  sessionType: 'Theory' | 'Practical' | 'Coding practice' | 'Project mentoring' | 'Assessment' | 'Workshop';
  date: string;
  startTime: string;
  endTime: string;
  plannedHours: number;
  deliveredHours: number;
  labId?: string;
  classroom?: string;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled' | 'Rescheduled';
  notes?: string;
}

export interface AttendanceRecord extends BaseEntity {
  sessionId: string;
  batchId: string;
  studentId: string;
  date: string;
  sessionType: 'Theory' | 'Practical';
  status: 'Present' | 'Absent' | 'Late' | 'Approved Leave' | 'Excused';
  verifiedMinutes: number;
  notes?: string;
}

export interface PracticalExercise extends BaseEntity {
  exerciseCode: string;
  title: string;
  courseId: string;
  moduleName: string;
  skillId?: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  language: 'html' | 'css' | 'javascript' | 'python' | 'c' | 'cpp' | 'java' | 'sql' | 'json';
  instructions: string;
  starterCode: string;
  expectedOutput: string;
  estimatedMinutes: number;
  maxMarks: number;
  status: 'Active' | 'Draft' | 'Archived';
}

export interface ExerciseSubmission extends BaseEntity {
  exerciseId: string;
  studentId: string;
  enrollmentId?: string;
  code: string;
  notes?: string;
  submittedDate: string;
  attemptNo: number;
  awardedMarks?: number;
  feedback?: string;
  evaluatedBy?: string;
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Evaluated' | 'Revision Required' | 'Completed';
}

export interface LearningMaterial extends BaseEntity {
  title: string;
  description: string;
  courseId: string;
  moduleName: string;
  resourceType: 'PDF Notes' | 'Video Lesson' | 'Worksheet' | 'Code Reference' | 'Audio Lesson';
  publishDate: string;
  durationOrPages: string;
  status: 'Published' | 'Draft';
}

export interface Project extends BaseEntity {
  projectCode: string;
  title: string;
  description: string;
  courseId: string;
  branchId: string;
  category: 'Individual Mini Project' | 'Team Mini Project' | 'Major Course Project' | 'Capstone Project';
  studentIds: string[];
  mentorTrainerId: string;
  technologies: string[];
  startDate: string;
  endDate: string;
  maxMarks: number;
  awardedMarks?: number;
  feedback?: string;
  status: 'Planned' | 'In Progress' | 'Submitted' | 'Under Review' | 'Evaluated' | 'Completed';
}

export interface ProjectMilestone extends BaseEntity {
  projectId: string;
  title: string;
  dueDate: string;
  deliverable: string;
  status: 'Planned' | 'In Progress' | 'Submitted' | 'Completed' | 'Overdue';
  feedback?: string;
}

export interface StudentDoubt extends BaseEntity {
  studentId: string;
  courseId: string;
  topic: string;
  question: string;
  codeSnippet?: string;
  assignedTrainerId?: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Open' | 'Assigned' | 'Answered' | 'Resolved';
  answer?: string;
}

export interface Question extends BaseEntity {
  questionCode: string;
  courseId: string;
  moduleName: string;
  skillId?: string;
  type: 'MCQ' | 'True/False' | 'Output Prediction' | 'Short Answer';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  content: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  marks: number;
  negativeMarks: number;
  status: 'Approved' | 'Draft' | 'Archived';
}

export interface Assessment extends BaseEntity {
  examCode: string;
  title: string;
  courseId: string;
  batchId: string;
  branchId: string;
  examType: 'Theory' | 'Practical' | 'Skill Test';
  date: string;
  durationMinutes: number;
  maxMarks: number;
  passMarks: number;
  questionIds: string[];
  negativeMarking: boolean;
  labId?: string;
  status: 'Scheduled' | 'Open' | 'Completed' | 'Published';
}

export interface AssessmentAttempt extends BaseEntity {
  assessmentId: string;
  studentId: string;
  startedAt: string;
  deadlineAt: string;
  submittedAt?: string;
  responses: Record<string, string>;
  score?: number;
  maxMarks: number;
  percentage?: number;
  passed?: boolean;
  published: boolean;
  status: 'In Progress' | 'Submitted' | 'Evaluated' | 'Expired';
}

export interface Certificate extends BaseEntity {
  certificateNo: string;
  studentId: string;
  enrollmentId: string;
  courseId: string;
  branchId: string;
  type: 'Course Completion' | 'Practical Training' | 'Project Completion' | 'Internship Completion' | 'Corporate Training';
  completionDate: string;
  issueDate: string;
  approverName: string;
  grade: string;
  status: 'Issued' | 'Pending Approval' | 'Reissued';
}

export interface FeeDemand extends BaseEntity {
  demandNo: string;
  studentId: string;
  enrollmentId: string;
  branchId: string;
  category: string;
  description: string;
  dueDate: string;
  grossAmountPaise: number;
  discountPaise: number;
  scholarshipPaise: number;
  netAmountPaise: number;
  paidAmountPaise: number;
  balancePaise: number;
  status: 'Upcoming' | 'Due' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Waived';
}

export interface Payment extends BaseEntity {
  receiptNo: string;
  studentId: string;
  enrollmentId: string;
  demandId?: string;
  branchId: string;
  paymentDate: string;
  amountPaise: number;
  method: 'Cash' | 'UPI Reference' | 'Bank Transfer' | 'Cheque' | 'Card Reference';
  reference?: string;
  collectedBy: string;
  remarks?: string;
  status: 'Completed' | 'Reversed' | 'Refunded';
}

export interface Expense extends BaseEntity {
  voucherNo: string;
  branchId: string;
  date: string;
  category: string;
  vendor: string;
  description: string;
  amountPaise: number;
  paymentMethod: string;
  status: 'Approved' | 'Pending' | 'Rejected';
}

export interface PayrollRecord extends BaseEntity {
  employeeId: string;
  employeeName: string;
  employeeType: 'Trainer' | 'Staff';
  branchId: string;
  month: string;
  baseSalaryPaise: number;
  hourlyEarningsPaise: number;
  allowancesPaise: number;
  deductionsPaise: number;
  netSalaryPaise: number;
  status: 'Draft' | 'Approved' | 'Paid';
}

export interface Recruiter extends BaseEntity {
  companyName: string;
  industry: string;
  contactPerson: string;
  phone: string;
  email: string;
  location: string;
  hiresCount: number;
  status: 'Active' | 'Inactive';
}

export interface JobOpportunity extends BaseEntity {
  recruiterId: string;
  companyName: string;
  roleTitle: string;
  requiredSkills: string[];
  employmentType: 'Full-Time' | 'Internship' | 'Contract';
  location: string;
  salaryRangeRef: string;
  openings: number;
  deadline: string;
  status: 'Open' | 'Shortlisting' | 'Closed';
}

export interface InternshipRecord extends BaseEntity {
  studentId: string;
  companyName: string;
  role: string;
  startDate: string;
  endDate: string;
  mentorName: string;
  stipendRef: string;
  status: 'Applied' | 'Shortlisted' | 'Selected' | 'Ongoing' | 'Completed';
}

export interface PlacementOffer extends BaseEntity {
  studentId: string;
  recruiterId: string;
  jobId?: string;
  companyName: string;
  roleTitle: string;
  stage: 'Shortlisted' | 'Technical Round' | 'HR Round' | 'Selected' | 'Offer Received' | 'Offer Accepted' | 'Joined' | 'Rejected';
  offerDate: string;
  packageRef: string;
}

export interface CorporateClient extends BaseEntity {
  clientCode: string;
  companyName: string;
  industry: string;
  contactPerson: string;
  email: string;
  phone: string;
  branchId: string;
  programCount: number;
  agreedValuePaise: number;
  status: 'Active' | 'Proposal Sent' | 'Completed';
}

export interface MarketingCampaign extends BaseEntity {
  code: string;
  name: string;
  channel: string;
  branchId: string;
  startDate: string;
  endDate: string;
  budgetPaise: number;
  spendPaise: number;
  leadsCount: number;
  admissionsCount: number;
  status: 'Active' | 'Completed' | 'Planned';
}

export interface InventoryItem extends BaseEntity {
  sku: string;
  name: string;
  category: string;
  unit: string;
  branchId: string;
  storageLocation: string;
  quantity: number;
  minStock: number;
  unitCostPaise: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
}

export interface Vendor extends BaseEntity {
  vendorCode: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  category: string;
  status: 'Active' | 'Inactive';
}

export interface PurchaseOrder extends BaseEntity {
  poNo: string;
  vendorId: string;
  vendorName: string;
  branchId: string;
  orderDate: string;
  expectedDelivery: string;
  itemsSummary: string;
  totalPaise: number;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Partially Received' | 'Received' | 'Cancelled';
}

export interface Announcement extends BaseEntity {
  title: string;
  body: string;
  audience: string;
  branchId: string;
  channel: 'In-App' | 'Simulated SMS' | 'Simulated Email' | 'Simulated WhatsApp';
  publishDate: string;
  status: 'Published' | 'Draft';
}

export interface ApprovalRequest extends BaseEntity {
  requestNo: string;
  type:
    | 'Discount'
    | 'Refund'
    | 'Batch Transfer'
    | 'Purchase Order'
    | 'Course Completion'
    | 'Certificate Issue'
    | 'Payroll'
    | 'Lab Reservation';
  branchId: string;
  requestedBy: string;
  summary: string;
  referenceId: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface ActivityLog extends BaseEntity {
  timestamp: string;
  user: string;
  role: string;
  branchId: string;
  module: string;
  action: string;
  recordRef: string;
  description: string;
}

export interface AppSettings {
  id: string;
  instituteName: string;
  instituteLogoDataUrl?: string;
  headOfficeAddress: string;
  contactPhone: string;
  contactEmail: string;
  website: string;
  signatoryLabel: string;
  currency: string;
  attendanceThresholdPct: number;
  minPassPct: number;
  minPracticalHoursPct: number;
  stationSharingPolicy: '1:1 Dedicated' | '2:1 Shared';
  dateFormat: string;
  editorFontSize: number;
  sidebarCompact: boolean;
  updatedAt: string;
}
