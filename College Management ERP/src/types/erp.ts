export interface BaseEntity {
  id: string
  createdAt: string
  updatedAt: string
  createdBy: string
  updatedBy: string
  status?: string
  archivedAt?: string
}

export interface Institution extends BaseEntity {
  name: string
  shortName: string
  code: string
  type: string
  affiliatedUniversity: string
  address: string
  city: string
  state: string
  country: string
  pincode: string
  email: string
  phone: string
  website: string
  principalName: string
  controllerName: string
  establishedYear: number
  activeAcademicYearId: string
  activeSemesterNumber: number
  logoDataUrl?: string
}

export interface Campus extends BaseEntity {
  code: string
  name: string
  location: string
  address: string
  phone: string
  status: 'Active' | 'Inactive'
}

export interface Department extends BaseEntity {
  campusId: string
  code: string
  name: string
  shortName: string
  hodName: string
  establishedYear: number
  email: string
  officeLocation: string
  status: 'Active' | 'Archived'
}

export interface DegreeProgram extends BaseEntity {
  departmentId: string
  campusId: string
  code: string
  degreeType:
    | 'B.E.' | 'B.Tech.' | 'B.Sc.' | 'B.Com.' | 'B.A.' | 'BBA' | 'BCA'
    | 'M.E.' | 'M.Tech.' | 'M.Sc.' | 'M.Com.' | 'MBA' | 'MCA' | 'Diploma' | 'Ph.D.'
  name: string
  durationYears: number
  totalSemesters: number
  approvedIntake: number
  totalCredits: number
  regulationId: string
  academicMode: 'Regular' | 'Part-Time' | 'Integrated'
  eligibility: string
  status: 'Active' | 'Archived'
}

export interface AcademicYear extends BaseEntity {
  code: string
  label: string
  startDate: string
  endDate: string
  isCurrent: boolean
  status: 'Active' | 'Completed' | 'Upcoming'
}

export interface GradeBand {
  letter: string
  gradePoint: number
  minMarks: number
  maxMarks: number
  description: string
  isPass: boolean
}

export interface AcademicRegulation extends BaseEntity {
  code: string
  name: string
  effectiveYear: string
  creditSystem: 'CBCS' | 'Semester Credit' | 'Annual'
  internalWeight: number
  externalWeight: number
  maxMarks: number
  minInternalPass: number
  minExternalPass: number
  minTotalPass: number
  attendanceThreshold: number
  promotionMaxArrears: number
  gradeScale: GradeBand[]
  status: 'Active' | 'Archived'
}

export interface Section extends BaseEntity {
  campusId: string
  departmentId: string
  programId: string
  batch: string
  semester: number
  name: string
  capacity: number
  advisorName: string
  roomNo: string
  status: 'Active' | 'Archived'
}

export interface Subject extends BaseEntity {
  code: string
  name: string
  departmentId: string
  programId: string
  regulationId: string
  semester: number
  category:
    | 'Core' | 'Professional Elective' | 'Open Elective' | 'Laboratory'
    | 'Project' | 'Internship' | 'Seminar' | 'Mandatory' | 'Non-Credit' | 'Audit'
  lectureHours: number
  tutorialHours: number
  practicalHours: number
  credits: number
  internalMax: number
  externalMax: number
  coordinatorId?: string
  status: 'Active' | 'Archived'
}

export type StudentStatus =
  | 'Active' | 'On Leave' | 'Suspended' | 'Discontinued' | 'Transferred' | 'Graduated' | 'Alumni' | 'Archived'

export interface Student extends BaseEntity {
  admissionNumber: string
  registerNumber: string
  firstName: string
  lastName: string
  fullName: string
  gender: 'Male' | 'Female' | 'Other'
  dob: string
  bloodGroup?: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  pincode: string
  guardianName: string
  guardianRelation: string
  guardianPhone: string
  campusId: string
  departmentId: string
  programId: string
  regulationId: string
  batch: string
  currentSemester: number
  sectionId: string
  admissionQuota: 'Government' | 'Management' | 'Sports' | 'NRI' | 'Lateral'
  admissionDate: string
  attendancePct: number
  cgpa: number
  sgpa: number
  activeArrears: number
  hostelAllocated: boolean
  transportAllocated: boolean
  photoColor: string
  status: StudentStatus
}

export type AdmissionStatus =
  | 'Enquiry' | 'Draft' | 'Submitted' | 'Under Review' | 'Documents Pending'
  | 'Verified' | 'Shortlisted' | 'Counselling Scheduled' | 'Seat Offered'
  | 'Accepted' | 'Admission Confirmed' | 'Rejected' | 'Withdrawn' | 'Waitlisted'

export interface AdmissionApplication extends BaseEntity {
  applicationNumber: string
  applicationDate: string
  academicYearId: string
  campusId: string
  applicantName: string
  dob: string
  gender: 'Male' | 'Female' | 'Other'
  email: string
  phone: string
  address: string
  district: string
  state: string
  pincode: string
  guardianName: string
  guardianRelation: string
  guardianPhone: string
  previousInstitution: string
  qualification: string
  board: string
  passingYear: number
  marksObtained: number
  maxMarks: number
  percentage: number
  departmentId: string
  programId: string
  quota: 'Government' | 'Management' | 'Sports' | 'Lateral'
  entranceScore?: number
  scholarshipPreference: boolean
  hostelRequired: boolean
  transportRequired: boolean
  docsVerified: boolean
  verificationChecklist: { name: string; verified: boolean }[]
  remarks?: string
  rejectionReason?: string
  convertedStudentId?: string
  status: AdmissionStatus
}

export interface Faculty extends BaseEntity {
  employeeId: string
  fullName: string
  gender: 'Male' | 'Female' | 'Other'
  campusId: string
  departmentId: string
  designation:
    | 'Professor' | 'Associate Professor' | 'Assistant Professor'
    | 'Lecturer' | 'Visiting Faculty' | 'Teaching Assistant' | 'Laboratory Instructor'
  employmentType: 'Permanent' | 'Contract' | 'Visiting'
  qualification: string
  specialization: string
  experienceYears: number
  joiningDate: string
  email: string
  phone: string
  officeLocation: string
  weeklyHours: number
  assignedSubjectIds: string[]
  researchInterests: string
  attendanceToday: 'Present' | 'Absent' | 'On Leave' | 'On Duty'
  status: 'Active' | 'On Leave' | 'Resigned' | 'Retired' | 'Inactive'
}

export interface Employee extends BaseEntity {
  employeeId: string
  fullName: string
  gender: 'Male' | 'Female' | 'Other'
  campusId: string
  departmentId: string
  category: 'Teaching' | 'Non-Teaching' | 'Administrative' | 'Support'
  designation: string
  employmentType: 'Permanent' | 'Contract' | 'Temporary'
  joiningDate: string
  email: string
  phone: string
  qualification: string
  basicSalary: number // in rupees
  hra: number
  da: number
  ta: number
  specialAllowance: number
  pfDeduction: number
  esiDeduction: number
  professionalTax: number
  leaveBalance: { casual: number; sick: number; earned: number }
  status: 'Active' | 'Probation' | 'On Leave' | 'Resigned' | 'Retired' | 'Inactive'
}

export interface LessonPlan extends BaseEntity {
  subjectId: string
  facultyId: string
  semester: number
  unit: number
  topic: string
  teachingMethod: string
  plannedDate: string
  actualDate?: string
  requiredHours: number
  completedHours: number
  learningOutcome: string
  status: 'Planned' | 'In Progress' | 'Completed' | 'Rescheduled' | 'Pending'
}

export interface TimetableSlot extends BaseEntity {
  academicYearId: string
  campusId: string
  departmentId: string
  sectionId: string
  semester: number
  subjectId: string
  facultyId: string
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'
  period: number
  startTime: string
  endTime: string
  roomNo: string
  sessionType: 'Lecture' | 'Tutorial' | 'Practical' | 'Seminar' | 'Project' | 'Elective' | 'Mentoring'
  status: 'Active' | 'Cancelled' | 'Substituted'
  substituteFacultyId?: string
}

export type AttendanceStatus =
  | 'Present' | 'Absent' | 'On Duty' | 'Approved Leave' | 'Medical Leave' | 'Late' | 'Not Marked'

export interface AttendanceSession extends BaseEntity {
  academicYearId: string
  campusId: string
  departmentId: string
  programId: string
  sectionId: string
  semester: number
  subjectId: string
  facultyId: string
  date: string
  period: number
  totalStudents: number
  presentCount: number
  absentCount: number
  onDutyCount: number
  status: 'Submitted' | 'Draft' | 'Cancelled'
}

export interface AttendanceRecord {
  id: string
  sessionId: string
  studentId: string
  subjectId: string
  date: string
  period: number
  status: AttendanceStatus
  remarks?: string
}

export interface AcademicCalendarEvent extends BaseEntity {
  campusId: string
  departmentId?: string
  title: string
  category:
    | 'Semester' | 'Admission' | 'Exam' | 'Internal' | 'Practical'
    | 'Holiday' | 'Meeting' | 'Symposium' | 'Workshop' | 'Placement' | 'Sports' | 'Graduation'
  startDate: string
  endDate: string
  venue?: string
  description: string
  status: 'Scheduled' | 'Completed' | 'Cancelled'
}

export interface Examination extends BaseEntity {
  code: string
  name: string
  examType: 'Internal' | 'Model' | 'Semester' | 'Practical' | 'Supplementary' | 'Arrear'
  academicYearId: string
  semester: number
  startDate: string
  endDate: string
  departmentId?: string
  status: 'Upcoming' | 'Ongoing' | 'Evaluation' | 'Published' | 'Completed'
}

export interface ExamSchedule extends BaseEntity {
  examinationId: string
  departmentId: string
  programId: string
  semester: number
  subjectId: string
  date: string
  startTime: string
  endTime: string
  durationMins: number
  roomNo: string
  invigilatorName: string
  maxMarks: number
  status: 'Scheduled' | 'Completed' | 'Rescheduled' | 'Cancelled'
}

export interface ExamMark extends BaseEntity {
  examinationId: string
  studentId: string
  subjectId: string
  departmentId: string
  semester: number
  internalMarks: number
  externalMarks: number
  practicalMarks: number
  totalMarks: number
  maxMarks: number
  credits: number
  grade: string
  gradePoint: number
  isAbsent: boolean
  resultStatus: 'Pass' | 'Fail' | 'Absent' | 'Withheld' | 'Incomplete'
  approvalStatus: 'Draft' | 'Submitted' | 'Under Verification' | 'Approved' | 'Rejected' | 'Locked' | 'Published'
  comments?: string
}

export interface ArrearRecord extends BaseEntity {
  studentId: string
  subjectId: string
  subjectCode: string
  subjectName: string
  originalSemester: number
  attempt: number
  credits: number
  lastMarks: number
  latestGrade: string
  clearedDate?: string
  status: 'Pending' | 'Registered' | 'Examination Completed' | 'Result Awaited' | 'Cleared'
}

export interface RevaluationRequest extends BaseEntity {
  requestNumber: string
  studentId: string
  examinationId: string
  subjectId: string
  requestType: 'Revaluation' | 'Retotalling' | 'Answer Script Copy'
  originalMarks: number
  revisedMarks?: number
  feePaise: number
  feePaid: boolean
  requestedDate: string
  decisionDate?: string
  reason?: string
  status: 'Pending' | 'Under Review' | 'Approved' | 'Rejected' | 'Published'
}

export interface FeeStructure extends BaseEntity {
  academicYearId: string
  departmentId: string
  programId: string
  batch: string
  semester: number
  category:
    | 'Admission Fee' | 'Tuition Fee' | 'Semester Fee' | 'Examination Fee'
    | 'Laboratory Fee' | 'Library Fee' | 'Development Fee' | 'Hostel Fee'
    | 'Mess Fee' | 'Transport Fee' | 'Placement Training Fee' | 'Caution Deposit'
  amountPaise: number
  dueDate: string
  refundable: boolean
  mandatory: boolean
  installmentsAllowed: boolean
  status: 'Active' | 'Archived'
}

export interface FeeDemand extends BaseEntity {
  demandNumber: string
  studentId: string
  departmentId: string
  programId: string
  academicYearId: string
  semester: number
  category: string
  grossAmountPaise: number
  waiverPaise: number
  scholarshipPaise: number
  paidPaise: number
  dueDate: string
  status: 'Unpaid' | 'Partial' | 'Paid' | 'Overdue' | 'Waived'
}

export interface FeePayment extends BaseEntity {
  receiptNumber: string
  demandId: string
  studentId: string
  departmentId: string
  category: string
  amountPaise: number
  paymentDate: string
  paymentMethod: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque' | 'Demand Draft' | 'Card'
  transactionRef: string
  collectedBy: string
  notes?: string
  isReversed: boolean
  reversalReason?: string
  status: 'Posted' | 'Reversed' | 'Refunded'
}

export interface ScholarshipAward extends BaseEntity {
  schemeName: string
  studentId: string
  departmentId: string
  academicYearId: string
  scholarshipType: 'Merit' | 'Need-Based' | 'Sports' | 'Institutional' | 'Government Ref' | 'Management Concession'
  approvedAmountPaise: number
  applicableCategory: string
  applicationDate: string
  approvalDate?: string
  status: 'Applied' | 'Under Review' | 'Approved' | 'Rejected' | 'Fully Applied'
}

export interface FinancialTransaction extends BaseEntity {
  voucherNumber: string
  type: 'Income' | 'Expense'
  date: string
  category: string
  departmentId?: string
  campusId: string
  vendorOrSource: string
  description: string
  amountPaise: number
  paymentMethod: string
  reference: string
  status: 'Posted' | 'Pending Approval' | 'Rejected'
}

export interface LeaveRequest extends BaseEntity {
  applicantType: 'Student' | 'Faculty' | 'Employee'
  applicantId: string
  applicantName: string
  departmentId: string
  leaveType: 'Casual' | 'Sick' | 'Earned' | 'Medical' | 'On-Duty' | 'Unpaid' | 'Compensatory'
  startDate: string
  endDate: string
  workingDays: number
  reason: string
  approverName?: string
  decisionReason?: string
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled'
}

export interface PayrollRecord extends BaseEntity {
  employeeId: string
  employeeName: string
  departmentId: string
  month: string // YYYY-MM
  basicPaise: number
  hraPaise: number
  daPaise: number
  taPaise: number
  specialAllowancePaise: number
  grossPaise: number
  pfPaise: number
  esiPaise: number
  ptPaise: number
  leaveDeductionPaise: number
  otherDeductionPaise: number
  totalDeductionPaise: number
  netPaise: number
  unpaidLeaveDays: number
  status: 'Draft' | 'Approved' | 'Paid'
}

export interface Book extends BaseEntity {
  isbn: string
  title: string
  author: string
  publisher: string
  edition: string
  publicationYear: number
  category: string
  departmentId: string
  language: string
  shelfLocation: string
  priceRupees: number
  totalCopies: number
  availableCopies: number
  status: 'Active' | 'Archived'
}

export interface BookCopy extends BaseEntity {
  bookId: string
  accessionNumber: string
  barcode: string
  acquisitionDate: string
  condition: 'Good' | 'Fair' | 'Damaged'
  shelfLocation: string
  status: 'Available' | 'Issued' | 'Reserved' | 'Lost' | 'Damaged' | 'Under Maintenance'
}

export interface BookIssue extends BaseEntity {
  bookId: string
  copyId: string
  accessionNumber: string
  bookTitle: string
  memberId: string
  memberType: 'Student' | 'Faculty'
  memberName: string
  issueDate: string
  dueDate: string
  returnDate?: string
  overdueDays: number
  finePaise: number
  finePaid: boolean
  renewCount: number
  status: 'Issued' | 'Returned' | 'Overdue' | 'Lost'
}

export interface Recruiter extends BaseEntity {
  companyName: string
  industry: string
  contactPerson: string
  email: string
  phone: string
  location: string
  website: string
  status: 'Active' | 'Inactive'
}

export interface PlacementDrive extends BaseEntity {
  driveCode: string
  recruiterId: string
  companyName: string
  jobRole: string
  employmentType: 'Full-Time' | 'Internship + PPO' | 'Internship'
  location: string
  ctcLakhs: number
  eligibleDepartmentIds: string[]
  minCgpa: number
  maxArrears: number
  graduationBatch: string
  deadline: string
  driveDate: string
  venue: string
  status: 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled'
}

export interface PlacementApplication extends BaseEntity {
  driveId: string
  studentId: string
  studentName: string
  departmentId: string
  cgpa: number
  activeArrears: number
  stage:
    | 'Registered' | 'Eligible' | 'Shortlisted' | 'Aptitude Test'
    | 'Technical Round' | 'HR Round' | 'Selected' | 'Rejected'
    | 'Offer Received' | 'Offer Accepted' | 'Offer Declined' | 'Joined'
  offeredCtcLakhs?: number
  status: 'Active' | 'Selected' | 'Rejected' | 'Withdrawn'
}

export interface Internship extends BaseEntity {
  studentId: string
  studentName: string
  departmentId: string
  company: string
  role: string
  industry: string
  startDate: string
  endDate: string
  stipendMonthly: number
  mentorName: string
  status: 'Ongoing' | 'Completed' | 'Pending Approval'
}

export interface Hostel extends BaseEntity {
  code: string
  name: string
  campusId: string
  category: 'Boys' | 'Girls' | 'PG'
  wardenName: string
  totalFloors: number
  phone: string
  status: 'Active' | 'Maintenance'
}

export interface HostelRoom extends BaseEntity {
  hostelId: string
  roomNumber: string
  floor: number
  roomType: 'Single' | 'Double' | 'Triple' | 'Dorm'
  capacity: number
  monthlyFeeRupees: number
  occupiedCount: number
  status: 'Available' | 'Full' | 'Maintenance'
}

export interface HostelBed extends BaseEntity {
  hostelId: string
  roomId: string
  bedNumber: string
  studentId?: string
  studentName?: string
  allocatedDate?: string
  status: 'Available' | 'Occupied' | 'Reserved' | 'Maintenance'
}

export interface Vehicle extends BaseEntity {
  registrationNumber: string
  vehicleType: 'Bus' | 'Mini Bus' | 'Van'
  capacity: number
  driverName: string
  driverPhone: string
  campusId: string
  routeId?: string
  insuranceExpiry: string
  fitnessExpiry: string
  lastServiceDate: string
  status: 'Active' | 'Maintenance' | 'Inactive'
}

export interface TransportRoute extends BaseEntity {
  code: string
  name: string
  startPoint: string
  destination: string
  boardingPoints: string[]
  distanceKm: number
  monthlyFeeRupees: number
  vehicleId?: string
  capacity: number
  allocatedCount: number
  departureTime: string
  status: 'Active' | 'Inactive'
}

export interface Facility extends BaseEntity {
  code: string
  name: string
  campusId: string
  building: string
  floor: number
  roomNo: string
  facilityType: 'Classroom' | 'Laboratory' | 'Seminar Hall' | 'Auditorium' | 'Conference Room' | 'Sports'
  capacity: number
  departmentId?: string
  responsibleStaff: string
  status: 'Available' | 'Occupied' | 'Maintenance'
}

export interface Asset extends BaseEntity {
  assetTag: string
  name: string
  category: 'Computers' | 'Lab Equipment' | 'Furniture' | 'Projectors' | 'Network' | 'Electrical' | 'Office' | 'Sports'
  serialNumber: string
  campusId: string
  departmentId: string
  location: string
  custodian: string
  purchaseDate: string
  purchaseCostRupees: number
  warrantyExpiry: string
  quantity: number
  minStock: number
  condition: 'New' | 'Good' | 'Fair' | 'Damaged' | 'Retired'
  status: 'In Use' | 'In Stock' | 'Under Maintenance' | 'Disposed'
}

export interface Vendor extends BaseEntity {
  vendorCode: string
  companyName: string
  contactPerson: string
  email: string
  phone: string
  category: string
  paymentTerms: string
  city: string
  status: 'Active' | 'Inactive'
}

export interface PurchaseOrder extends BaseEntity {
  poNumber: string
  vendorId: string
  vendorName: string
  departmentId: string
  itemSummary: string
  quantity: number
  unitPriceRupees: number
  totalRupees: number
  orderDate: string
  expectedDeliveryDate: string
  receivedQuantity: number
  status: 'Requested' | 'Approved' | 'Ordered' | 'Partially Received' | 'Received' | 'Cancelled'
}

export interface ResearchProject extends BaseEntity {
  projectCode: string
  title: string
  departmentId: string
  piName: string
  fundingAgency: string
  sanctionedAmountRupees: number
  utilizedAmountRupees: number
  startDate: string
  endDate: string
  researchArea: string
  status: 'Proposed' | 'Under Review' | 'Approved' | 'Ongoing' | 'Completed'
}

export interface Publication extends BaseEntity {
  title: string
  authors: string
  departmentId: string
  pubType: 'Journal Article' | 'Conference Paper' | 'Book' | 'Book Chapter' | 'Patent' | 'Technical Report'
  venueName: string
  publicationDate: string
  referenceId: string
  indexedCategory: string
  status: 'Published' | 'Accepted' | 'Under Review'
}

export interface CertificateRequest extends BaseEntity {
  requestNumber: string
  studentId: string
  studentName: string
  departmentId: string
  certificateType:
    | 'Bonafide Certificate' | 'Conduct Certificate' | 'Course Completion Certificate'
    | 'Transfer Certificate' | 'Fee Payment Certificate' | 'Internship Completion Certificate'
    | 'Event Participation Certificate'
  purpose: string
  requestDate: string
  issueDate?: string
  status: 'Requested' | 'Under Review' | 'Approved' | 'Rejected' | 'Issued'
}

export interface Grievance extends BaseEntity {
  grievanceCode: string
  studentRef: string
  studentName: string
  departmentId: string
  category: 'Academic' | 'Fees' | 'Examination' | 'Hostel' | 'Transport' | 'Library' | 'Facilities' | 'General'
  subject: string
  description: string
  priority: 'Low' | 'Medium' | 'High'
  assignedOfficer: string
  resolution?: string
  status: 'Submitted' | 'Under Review' | 'In Progress' | 'Resolved' | 'Closed'
}

export interface QualityInitiative extends BaseEntity {
  initiativeCode: string
  title: string
  academicYearId: string
  departmentId: string
  framework: 'IQAC' | 'NAAC' | 'NBA' | 'NIRF'
  category: string
  coordinatorName: string
  target: string
  progressPct: number
  startDate: string
  targetDate: string
  status: 'Planned' | 'In Progress' | 'Completed' | 'Under Review'
}

export interface Survey extends BaseEntity {
  title: string
  feedbackType: 'Faculty' | 'Course' | 'Curriculum' | 'Library' | 'Hostel' | 'Transport' | 'Satisfaction' | 'Alumni'
  targetGroup: string
  responseCount: number
  targetCount: number
  avgRating: number
  anonymous: boolean
  deadline: string
  status: 'Active' | 'Closed' | 'Draft'
}

export interface Announcement extends BaseEntity {
  title: string
  content: string
  category: 'General' | 'Academic' | 'Examination' | 'Finance' | 'Placement' | 'Event' | 'Urgent'
  audience: string
  campusId?: string
  departmentId?: string
  authorName: string
  publishedDate: string
  isPinned: boolean
  simulatedChannel: 'In-App' | 'SMS (Simulated)' | 'Email (Simulated)' | 'WhatsApp (Simulated)'
  status: 'Published' | 'Draft' | 'Archived'
}

export interface ApprovalRequest extends BaseEntity {
  requestCode: string
  module: 'Admissions' | 'Leave' | 'Examinations' | 'Finance' | 'Procurement' | 'Certificates' | 'Payroll' | 'Research'
  title: string
  description: string
  requestedBy: string
  requestDate: string
  relatedRecordId: string
  decisionBy?: string
  decisionDate?: string
  decisionReason?: string
  status: 'Pending' | 'Approved' | 'Rejected' | 'Returned'
}

export interface ActivityLog {
  id: string
  timestamp: string
  user: string
  role: string
  module: string
  action: string
  relatedRecord: string
  description: string
}

export interface AppSettings {
  id: 'default'
  attendanceThreshold: number
  dailyLibraryFinePaise: number
  libraryGraceDays: number
  libraryMaxFinePaise: number
  libraryStudentLimit: number
  libraryIssueDays: number
  receiptPrefix: string
  admissionPrefix: string
  poPrefix: string
  currencySymbol: string
  dateFormat: string
  updatedAt: string
}
