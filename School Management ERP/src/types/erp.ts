export type DemoRoleId =
  | 'super_admin'
  | 'school_admin'
  | 'correspondent'
  | 'principal'
  | 'vice_principal'
  | 'academic_coordinator'
  | 'admission_officer'
  | 'receptionist'
  | 'class_teacher'
  | 'subject_teacher'
  | 'exam_controller'
  | 'accountant'
  | 'cashier'
  | 'hr_manager'
  | 'librarian'
  | 'transport_manager'
  | 'hostel_warden'
  | 'inventory_manager'
  | 'school_nurse'
  | 'counsellor'
  | 'parent'
  | 'student';

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  archivedAt?: string | null;
}

export interface SchoolProfile extends BaseEntity {
  schoolName: string;
  shortName: string;
  schoolCode: string;
  logoUrl?: string;
  board: string;
  schoolType: string;
  medium: string;
  establishmentYear: number;
  address: string;
  city: string;
  district: string;
  state: string;
  postalCode: string;
  phone: string;
  email: string;
  website: string;
  principalName: string;
  correspondentName: string;
  recognitionRef?: string;
  motto: string;
  workingHours: string;
  hostelEnabled: boolean;
  lowAttendanceThreshold: number;
  enableRanking: boolean;
}

export interface Campus extends BaseEntity {
  code: string;
  name: string;
  address: string;
  city: string;
  headName: string;
  phone: string;
  email: string;
  capacity: number;
  availableGrades: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface AcademicYear extends BaseEntity {
  name: string;
  startDate: string;
  endDate: string;
  admissionOpenDate: string;
  admissionCloseDate: string;
  isCurrent: boolean;
  status: 'Planned' | 'Active' | 'Completed' | 'Archived';
  notes?: string;
}

export interface AcademicTerm extends BaseEntity {
  academicYearId: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  workingDays: number;
  examWindow?: string;
  resultDate?: string;
  status: 'Planned' | 'Active' | 'Completed';
}

export interface Grade extends BaseEntity {
  campusId: string;
  code: string;
  name: string;
  displayOrder: number;
  level: 'Kindergarten' | 'Primary' | 'Middle' | 'High School' | 'Higher Secondary';
  curriculum: string;
  defaultCapacity: number;
  nextGradeId?: string | null;
  status: 'Active' | 'Archived';
}

export interface Section extends BaseEntity {
  campusId: string;
  academicYearId: string;
  gradeId: string;
  code: string;
  name: string;
  classTeacherId?: string | null;
  classroomId?: string | null;
  capacity: number;
  status: 'Active' | 'Archived';
}

export interface Subject extends BaseEntity {
  code: string;
  name: string;
  category:
    | 'Language'
    | 'Mathematics'
    | 'Science'
    | 'Social Science'
    | 'Computer Science'
    | 'Commerce'
    | 'Arts'
    | 'Physical Education'
    | 'Practical'
    | 'Elective'
    | 'Co-curricular';
  applicableLevels: string[];
  weeklyPeriods: number;
  maxMarksDefault: number;
  passMarksDefault: number;
  isElective: boolean;
  hasPractical: boolean;
  status: 'Active' | 'Archived';
}

export interface Classroom extends BaseEntity {
  campusId: string;
  code: string;
  name: string;
  building: string;
  floor: string;
  type:
    | 'Classroom'
    | 'Science Lab'
    | 'Computer Lab'
    | 'Library'
    | 'Auditorium'
    | 'Sports Facility'
    | 'Activity Room'
    | 'Exam Hall';
  capacity: number;
  equipment?: string;
  status: 'Available' | 'Occupied' | 'Maintenance';
}

export interface TeacherAssignment extends BaseEntity {
  campusId: string;
  academicYearId: string;
  teacherId: string;
  gradeId: string;
  sectionId: string;
  subjectId: string;
  weeklyPeriods: number;
  status: 'Active' | 'Inactive';
}

export interface TimetableEntry extends BaseEntity {
  campusId: string;
  academicYearId: string;
  sectionId: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  teacherId: string;
  classroomId: string;
  status: 'Draft' | 'Published';
}

export interface Substitution extends BaseEntity {
  campusId: string;
  date: string;
  timetableEntryId: string;
  absentTeacherId: string;
  substituteTeacherId?: string | null;
  sectionId: string;
  subjectId: string;
  periodNumber: number;
  reason: string;
  status: 'Required' | 'Assigned' | 'Confirmed' | 'Completed' | 'Cancelled';
}

export interface CurriculumChapter extends BaseEntity {
  academicYearId: string;
  gradeId: string;
  subjectId: string;
  chapterNumber: number;
  title: string;
  objectives: string;
  plannedPeriods: number;
  completedPeriods: number;
  plannedStart?: string;
  plannedEnd?: string;
  teacherId?: string | null;
  status: 'Not Started' | 'In Progress' | 'Completed' | 'Deferred';
}

export interface LessonPlan extends BaseEntity {
  academicYearId: string;
  termId?: string;
  teacherId: string;
  gradeId: string;
  sectionId: string;
  subjectId: string;
  chapterId?: string;
  title: string;
  objectives: string;
  methodology: string;
  plannedDate: string;
  estimatedPeriods: number;
  homeworkRef?: string;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Revision Required' | 'Completed';
}

export interface Homework extends BaseEntity {
  academicYearId: string;
  campusId: string;
  gradeId: string;
  sectionId: string;
  subjectId: string;
  teacherId: string;
  title: string;
  instructions: string;
  assignedDate: string;
  dueDate: string;
  estimatedMinutes: number;
  status: 'Draft' | 'Published' | 'Closed' | 'Archived';
}

export interface StudyMaterial extends BaseEntity {
  gradeId: string;
  subjectId: string;
  title: string;
  materialType:
    | 'Notes'
    | 'Worksheet'
    | 'Presentation'
    | 'Question Bank'
    | 'Revision Guide'
    | 'Reference'
    | 'Educational Link';
  description: string;
  resourceUrl?: string;
  uploadedBy: string;
  publishedDate: string;
  status: 'Published' | 'Draft' | 'Archived';
}

// Front Office & Admissions
export interface AdmissionEnquiry extends BaseEntity {
  enquiryNo: string;
  enquiryDate: string;
  studentName: string;
  dateOfBirth: string;
  guardianName: string;
  phone: string;
  email?: string;
  campusId: string;
  academicYearId: string;
  requestedGradeId: string;
  previousSchool?: string;
  source:
    | 'Walk-in'
    | 'Phone Enquiry'
    | 'Website'
    | 'Referral'
    | 'School Event'
    | 'Social Media'
    | 'Other';
  officerName: string;
  nextFollowUpDate?: string;
  notes?: string;
  status:
    | 'New'
    | 'Contacted'
    | 'Follow-up Scheduled'
    | 'Campus Visit Scheduled'
    | 'Interested'
    | 'Application Submitted'
    | 'Converted'
    | 'Not Interested'
    | 'Closed';
}

export interface AdmissionFollowUp extends BaseEntity {
  enquiryId: string;
  followUpDate: string;
  method: 'Phone' | 'In-Person' | 'Email' | 'Video Call';
  officerName: string;
  summary: string;
  outcome: string;
  nextAction?: string;
  nextFollowUpDate?: string;
  status: 'Scheduled' | 'Completed' | 'Overdue' | 'Cancelled';
}

export interface AdmissionApplication extends BaseEntity {
  applicationNo: string;
  enquiryId?: string | null;
  applicationDate: string;
  studentName: string;
  dateOfBirth: string;
  gender?: 'Male' | 'Female' | 'Other';
  campusId: string;
  academicYearId: string;
  requestedGradeId: string;
  previousSchool?: string;
  guardianName: string;
  relationship: string;
  phone: string;
  email?: string;
  address: string;
  transportRequired: boolean;
  hostelRequired: boolean;
  documentsStatus: 'Pending' | 'Partial' | 'Verified';
  testScore?: number | null;
  testMaxMarks?: number | null;
  interviewDate?: string | null;
  interviewRemarks?: string;
  status:
    | 'Draft'
    | 'Submitted'
    | 'Under Review'
    | 'Documents Pending'
    | 'Test Scheduled'
    | 'Interview Scheduled'
    | 'Selected'
    | 'Waitlisted'
    | 'Rejected'
    | 'Admitted'
    | 'Withdrawn';
  convertedStudentId?: string | null;
}

export interface Visitor extends BaseEntity {
  visitorRef: string;
  campusId: string;
  name: string;
  purpose: string;
  phone?: string;
  personToMeet: string;
  passNumber: string;
  checkInTime: string;
  checkOutTime?: string | null;
  status: 'Expected' | 'Checked In' | 'Checked Out' | 'Cancelled';
}

export interface GatePass extends BaseEntity {
  passNo: string;
  campusId: string;
  studentId: string;
  date: string;
  requestedTime: string;
  reason: string;
  pickupContact: string;
  requestedBy: string;
  approvedBy?: string;
  actualDeparture?: string;
  status: 'Requested' | 'Approved' | 'Rejected' | 'Used' | 'Returned' | 'Cancelled';
}

export interface SupportTicket extends BaseEntity {
  ticketNo: string;
  campusId: string;
  submittedBy: string;
  studentId?: string | null;
  category: 'Academic' | 'Fees' | 'Transport' | 'Hostel' | 'Facilities' | 'Administration' | 'Other';
  subject: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  assignedDepartment: string;
  dueDate: string;
  resolution?: string;
  status: 'Open' | 'Assigned' | 'In Progress' | 'Awaiting Response' | 'Resolved' | 'Closed';
}

// Students & Guardians
export interface Guardian extends BaseEntity {
  guardianCode: string;
  fullName: string;
  relationship: 'Father' | 'Mother' | 'Guardian' | 'Grandparent' | 'Other';
  phone: string;
  altPhone?: string;
  email?: string;
  occupation?: string;
  address: string;
  preferredLanguage: 'English' | 'Tamil';
  authorizedPickup: boolean;
  status: 'Active' | 'Archived';
}

export interface Student extends BaseEntity {
  admissionNo: string;
  fullName: string;
  preferredName?: string;
  dateOfBirth: string;
  gender?: 'Male' | 'Female' | 'Other';
  admissionDate: string;
  campusId: string;
  primaryGuardianId: string;
  emergencyContact: string;
  address: string;
  city: string;
  district: string;
  state: string;
  postalCode: string;
  previousSchool?: string;
  medium: string;
  bloodGroup?: string;
  supportNotes?: string;
  status: 'Active' | 'On Leave' | 'Transferred' | 'Withdrawn' | 'Graduated' | 'Archived';
}

export interface StudentEnrollment extends BaseEntity {
  studentId: string;
  academicYearId: string;
  campusId: string;
  gradeId: string;
  sectionId: string;
  rollNo: number;
  enrollmentDate: string;
  status: 'Active' | 'Promoted' | 'Retained' | 'Graduated' | 'Transferred' | 'Withdrawn';
  exitDate?: string | null;
  exitReason?: string | null;
}

export interface Certificate extends BaseEntity {
  certificateNo: string;
  type:
    | 'Bonafide Certificate'
    | 'Transfer Certificate'
    | 'Study Certificate'
    | 'Character Certificate'
    | 'Conduct Certificate'
    | 'Attendance Certificate'
    | 'Participation Certificate'
    | 'Achievement Certificate'
    | 'School Leaving Certificate';
  studentId: string;
  academicYearId: string;
  issueDate: string;
  purpose: string;
  signatoryLabel: string;
  status: 'Draft' | 'Pending Approval' | 'Issued' | 'Cancelled';
}

export interface StudentTransfer extends BaseEntity {
  studentId: string;
  enrollmentId: string;
  transferType: 'Transfer Out' | 'Withdrawal';
  effectiveDate: string;
  reason: string;
  destinationSchool?: string;
  pendingFeesPaise: number;
  pendingLibraryLoans: number;
  certificateRef?: string;
  status: 'Requested' | 'Under Review' | 'Approved' | 'Completed' | 'Rejected';
}

export interface AlumniRecord extends BaseEntity {
  alumniCode: string;
  studentId: string;
  fullName: string;
  graduationYear: number;
  finalClass: string;
  higherEducation?: string;
  achievements?: string;
  contactEmail?: string;
  status: 'Active' | 'Archived';
}

// Attendance
export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Half Day' | 'Approved Leave' | 'Not Marked';

export interface StudentAttendance extends BaseEntity {
  campusId: string;
  academicYearId: string;
  enrollmentId: string;
  studentId: string;
  sectionId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  arrivalTime?: string;
  remarks?: string;
  submitted: boolean;
}

export interface AttendanceCorrection extends BaseEntity {
  attendanceId: string;
  studentId: string;
  date: string;
  originalStatus: AttendanceStatus;
  requestedStatus: AttendanceStatus;
  reason: string;
  requestedBy: string;
  approvedBy?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface StudentLeave extends BaseEntity {
  studentId: string;
  campusId: string;
  leaveType: 'Medical' | 'Family Event' | 'Personal' | 'Other';
  startDate: string;
  endDate: string;
  reason: string;
  requestedDate: string;
  approver?: string;
  remarks?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
}

// Examinations
export interface ExamType extends BaseEntity {
  code: string;
  name: string;
  category: 'Periodic' | 'Term' | 'Annual' | 'Practical' | 'Internal';
  defaultMaxMarks: number;
  defaultPassMarks: number;
  defaultWeightage: number;
  status: 'Active' | 'Archived';
}

export interface ExamGroup extends BaseEntity {
  code: string;
  name: string;
  academicYearId: string;
  termId: string;
  examTypeId: string;
  startDate: string;
  endDate: string;
  gradingSchemeId: string;
  status: 'Draft' | 'Scheduled' | 'In Progress' | 'Completed' | 'Published';
}

export interface ExamSchedule extends BaseEntity {
  examGroupId: string;
  academicYearId: string;
  campusId: string;
  gradeId: string;
  subjectId: string;
  examDate: string;
  startTime: string;
  endTime: string;
  maxMarks: number;
  passMarks: number;
  roomId?: string;
  invigilatorId?: string;
  status: 'Draft' | 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
}

export interface GradeBand {
  grade: string;
  minPercent: number;
  maxPercent: number;
  gradePoint: number;
  description: string;
  isPass: boolean;
}

export interface GradingScheme extends BaseEntity {
  name: string;
  description: string;
  bands: GradeBand[];
  isDefault: boolean;
  status: 'Active' | 'Archived';
}

export interface MarksRecord extends BaseEntity {
  examGroupId: string;
  examScheduleId: string;
  enrollmentId: string;
  studentId: string;
  sectionId: string;
  subjectId: string;
  maxMarks: number;
  passMarks: number;
  obtainedMarks: number | null;
  assessmentStatus: 'Not Entered' | 'Present' | 'Absent' | 'Exempt' | 'Withheld' | 'Entered';
  remarks?: string;
  submitted: boolean;
  version: number;
}

export interface MarksCorrection extends BaseEntity {
  marksRecordId: string;
  studentId: string;
  examGroupId: string;
  subjectId: string;
  originalMarks: number | null;
  requestedMarks: number;
  reason: string;
  requestedBy: string;
  reviewer?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface ResultRecord extends BaseEntity {
  examGroupId: string;
  enrollmentId: string;
  studentId: string;
  sectionId: string;
  academicYearId: string;
  totalObtained: number;
  totalMax: number;
  percentage: number;
  grade: string;
  passStatus: 'Pass' | 'Needs Review' | 'Incomplete';
  teacherRemarks?: string;
  publishedVersion: number;
  status: 'Draft' | 'Incomplete' | 'Ready for Review' | 'Approved' | 'Published' | 'Correction Pending';
}

// Fees & Finance (ALL monetary values in integer paise!)
export interface FeeCategory extends BaseEntity {
  code: string;
  name: string;
  description: string;
  mandatory: boolean;
  refundable: boolean;
  accountingCategory: string;
  status: 'Active' | 'Archived';
}

export interface FeeStructureComponent {
  feeCategoryId: string;
  amountPaise: number;
}

export interface FeeStructure extends BaseEntity {
  name: string;
  academicYearId: string;
  campusId: string;
  gradeId: string;
  frequency: 'Annual' | 'Term-wise' | 'Quarterly' | 'Monthly';
  components: FeeStructureComponent[];
  totalPaise: number;
  lateFeePerDayPaise: number;
  status: 'Active' | 'Archived';
}

export interface FeeDemand extends BaseEntity {
  demandNo: string;
  studentId: string;
  enrollmentId: string;
  academicYearId: string;
  campusId: string;
  feeCategoryId: string;
  installmentName: string;
  dueDate: string;
  originalPaise: number;
  concessionPaise: number;
  adjustmentPaise: number;
  lateFeePaise: number;
  paidPaise: number;
  netPaise: number;
  balancePaise: number;
  status: 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled' | 'Adjusted';
}

export interface Payment extends BaseEntity {
  receiptNo: string;
  studentId: string;
  enrollmentId: string;
  academicYearId: string;
  campusId: string;
  paymentDate: string;
  amountPaise: number;
  method: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque' | 'Card' | 'Other';
  referenceNo?: string;
  accountId: string;
  receivedBy: string;
  notes?: string;
  allocations: { feeDemandId: string; amountPaise: number }[];
  status: 'Completed' | 'Reversed' | 'Cancelled';
}

export interface FeeConcession extends BaseEntity {
  studentId: string;
  academicYearId: string;
  feeCategoryId: string;
  concessionType:
    | 'Sibling Concession'
    | 'Merit Scholarship'
    | 'Staff Child'
    | 'Management Approved'
    | 'Financial Assistance'
    | 'Custom';
  amountPaise: number;
  effectiveDate: string;
  reason: string;
  requestedBy: string;
  approvedBy?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Revoked';
}

export interface Refund extends BaseEntity {
  refundNo: string;
  paymentId: string;
  studentId: string;
  amountPaise: number;
  reason: string;
  method: 'Cash' | 'Bank Transfer' | 'Cheque' | 'UPI';
  requestedBy: string;
  approvedBy?: string;
  approvalDate?: string;
  status: 'Requested' | 'Under Review' | 'Approved' | 'Recorded' | 'Rejected' | 'Cancelled';
}

export interface FinancialAccount extends BaseEntity {
  name: string;
  type: 'Cash Counter' | 'Bank Account' | 'Petty Cash' | 'Other';
  campusId: string;
  openingBalancePaise: number;
  currentBalancePaise: number;
  status: 'Active' | 'Inactive';
}

export interface ExpenseRecord extends BaseEntity {
  expenseNo: string;
  date: string;
  campusId: string;
  category:
    | 'Salaries'
    | 'Rent'
    | 'Electricity'
    | 'Water'
    | 'Internet'
    | 'Stationery'
    | 'Teaching Materials'
    | 'Lab Supplies'
    | 'Transport Fuel'
    | 'Vehicle Maintenance'
    | 'Building Maintenance'
    | 'Events'
    | 'Sports'
    | 'Cleaning'
    | 'Security'
    | 'Other';
  vendorName?: string;
  amountPaise: number;
  paymentMethod: 'Cash' | 'Bank Transfer' | 'UPI' | 'Cheque' | 'Card';
  accountId: string;
  invoiceRef?: string;
  description: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Paid' | 'Rejected' | 'Cancelled';
}

export interface Budget extends BaseEntity {
  name: string;
  academicYearId: string;
  campusId: string;
  department: string;
  category: string;
  allocatedPaise: number;
  spentPaise: number;
  committedPaise: number;
  status: 'Active' | 'Closed';
}

// HR & Payroll
export interface Department extends BaseEntity {
  code: string;
  name: string;
  campusId: string;
  headName?: string;
  description?: string;
  status: 'Active' | 'Archived';
}

export interface Designation extends BaseEntity {
  code: string;
  name: string;
  category: 'Teaching' | 'Administrative' | 'Accounts' | 'Transport' | 'Library' | 'Hostel' | 'Support';
  status: 'Active' | 'Archived';
}

export interface Employee extends BaseEntity {
  employeeCode: string;
  fullName: string;
  employeeType:
    | 'Teaching'
    | 'Administrative'
    | 'Accounts'
    | 'Transport'
    | 'Library'
    | 'Hostel'
    | 'Maintenance'
    | 'Security'
    | 'Support Staff';
  departmentId: string;
  designationId: string;
  campusId: string;
  joiningDate: string;
  qualification: string;
  experienceYears: number;
  specialization?: string;
  phone: string;
  email: string;
  address: string;
  basicSalaryPaise: number;
  workloadLimit: number;
  status: 'Active' | 'On Leave' | 'Probation' | 'Resigned' | 'Retired' | 'Archived';
}

export interface EmployeeAttendance extends BaseEntity {
  employeeId: string;
  campusId: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: 'Present' | 'Absent' | 'Late' | 'Half Day' | 'Approved Leave' | 'Holiday' | 'Not Marked';
  remarks?: string;
}

export interface EmployeeLeave extends BaseEntity {
  employeeId: string;
  leaveType: 'Casual Leave' | 'Sick Leave' | 'Earned Leave' | 'Compensatory Leave' | 'Unpaid Leave';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  approver?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
}

export interface PayrollRun extends BaseEntity {
  periodKey: string; // e.g. "2026-11"
  monthLabel: string;
  campusId: string;
  totalGrossPaise: number;
  totalDeductionsPaise: number;
  totalNetPaise: number;
  employeeCount: number;
  status: 'Draft' | 'Calculated' | 'Pending Approval' | 'Approved' | 'Paid' | 'Cancelled';
}

export interface PayrollEntry extends BaseEntity {
  payrollRunId: string;
  periodKey: string;
  employeeId: string;
  paidDays: number;
  unpaidDays: number;
  basicPaise: number;
  hraPaise: number;
  daPaise: number;
  allowancesPaise: number;
  pfDeductionPaise: number;
  taxDeductionPaise: number;
  lopDeductionPaise: number;
  grossPaise: number;
  deductionsPaise: number;
  netPaise: number;
  status: 'Pending' | 'Approved' | 'Paid';
}

// Library
export interface BookTitle extends BaseEntity {
  isbn?: string;
  title: string;
  author: string;
  publisher: string;
  publicationYear: number;
  language: 'English' | 'Tamil' | 'Hindi' | 'Other';
  category: string;
  subject?: string;
  shelfLocation: string;
  totalCopies: number;
  availableCopies: number;
  status: 'Active' | 'Archived';
}

export interface BookCopy extends BaseEntity {
  bookTitleId: string;
  accessionNo: string;
  condition: 'Good' | 'Fair' | 'Damaged';
  pricePaise: number;
  acquisitionDate: string;
  status: 'Available' | 'Issued' | 'Reserved' | 'Lost' | 'Damaged' | 'Under Repair' | 'Withdrawn';
}

export interface LibraryLoan extends BaseEntity {
  bookCopyId: string;
  bookTitleId: string;
  memberType: 'Student' | 'Employee';
  memberId: string;
  memberName: string;
  issueDate: string;
  dueDate: string;
  returnDate?: string | null;
  renewCount: number;
  finePaise: number;
  finePaid: boolean;
  status: 'Active' | 'Returned' | 'Overdue';
}

export interface LibraryReservation extends BaseEntity {
  bookTitleId: string;
  memberType: 'Student' | 'Employee';
  memberId: string;
  memberName: string;
  reservationDate: string;
  expiryDate: string;
  status: 'Waiting' | 'Ready' | 'Fulfilled' | 'Expired' | 'Cancelled';
}

// Transport
export interface Vehicle extends BaseEntity {
  code: string;
  registrationNo: string;
  vehicleType: 'Bus' | 'Mini Bus' | 'Van';
  makeModel: string;
  capacity: number;
  campusId: string;
  driverName: string;
  driverPhone: string;
  attendantName?: string;
  insuranceExpiry: string;
  fitnessExpiry: string;
  maintenanceDue: string;
  status: 'Active' | 'Available' | 'Assigned' | 'Under Maintenance' | 'Inactive';
}

export interface TransportRoute extends BaseEntity {
  code: string;
  name: string;
  campusId: string;
  vehicleId: string;
  startTime: string;
  endTime: string;
  monthlyFeePaise: number;
  stops: { id: string; name: string; pickupTime: string; dropTime: string; distanceKm: number; landmark: string }[];
  status: 'Active' | 'Inactive';
}

export interface TransportAllocation extends BaseEntity {
  studentId: string;
  enrollmentId: string;
  routeId: string;
  stopName: string;
  serviceType: 'Pickup Only' | 'Drop Only' | 'Both Ways';
  startDate: string;
  status: 'Active' | 'Ended';
}

export interface VehicleMaintenance extends BaseEntity {
  vehicleId: string;
  maintenanceType: string;
  scheduledDate: string;
  completedDate?: string | null;
  odometerKm: number;
  vendorName: string;
  estimatedCostPaise: number;
  actualCostPaise?: number;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Overdue';
}

// Hostel
export interface Hostel extends BaseEntity {
  name: string;
  campusId: string;
  wardenName: string;
  category: 'Boys' | 'Girls' | 'Co-ed Wing';
  capacity: number;
  facilities: string;
  monthlyFeePaise: number;
  status: 'Active' | 'Inactive';
}

export interface HostelRoom extends BaseEntity {
  hostelId: string;
  floor: string;
  roomNo: string;
  roomType: '2-Bed' | '4-Bed' | '6-Bed';
  capacity: number;
  occupied: number;
  status: 'Available' | 'Full' | 'Maintenance';
}

export interface HostelAllocation extends BaseEntity {
  studentId: string;
  enrollmentId: string;
  hostelId: string;
  roomId: string;
  bedNo: string;
  checkInDate: string;
  checkOutDate?: string | null;
  status: 'Active' | 'Checked Out';
}

export interface HostelLeave extends BaseEntity {
  studentId: string;
  hostelId: string;
  departureDate: string;
  expectedReturn: string;
  actualReturn?: string | null;
  reason: string;
  guardianApproved: boolean;
  status: 'Requested' | 'Approved' | 'Returned' | 'Overdue' | 'Rejected';
}

// Student Welfare & Activities
export interface WelfareRecord extends BaseEntity {
  recordType: 'Medical Visit' | 'Counselling' | 'Incident' | 'Achievement';
  studentId: string;
  date: string;
  title: string;
  category: string;
  notes: string;
  staffName: string;
  followUpDate?: string;
  status: 'Open' | 'Under Review' | 'Resolved' | 'Closed' | 'Verified';
}

export interface SchoolHouse extends BaseEntity {
  name: string;
  color: string;
  coordinatorName: string;
  points: number;
  status: 'Active' | 'Archived';
}

export interface SchoolClub extends BaseEntity {
  name: string;
  category: string;
  coordinatorName: string;
  meetingSchedule: string;
  capacity: number;
  memberCount: number;
  status: 'Active' | 'Archived';
}

// Inventory & Procurement
export interface InventoryItem extends BaseEntity {
  code: string;
  name: string;
  category: string;
  unit: string;
  campusId: string;
  storeLocation: string;
  reorderLevel: number;
  unitCostPaise: number;
  availableStock: number;
  status: 'Active' | 'Archived';
}

export interface StockTransaction extends BaseEntity {
  itemId: string;
  campusId: string;
  type: 'Opening Stock' | 'Purchase Receipt' | 'Issue' | 'Return' | 'Adjustment' | 'Damage' | 'Write-off';
  quantity: number;
  unitCostPaise: number;
  date: string;
  reference: string;
  remarks?: string;
}

export interface Supplier extends BaseEntity {
  code: string;
  name: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  paymentTerms: string;
  status: 'Active' | 'Archived';
}

export interface PurchaseOrder extends BaseEntity {
  poNo: string;
  supplierId: string;
  campusId: string;
  orderDate: string;
  expectedDate: string;
  items: { itemId: string; itemName: string; qty: number; receivedQty: number; unitPricePaise: number }[];
  totalPaise: number;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered' | 'Partially Received' | 'Received' | 'Cancelled';
}

export interface Asset extends BaseEntity {
  assetCode: string;
  name: string;
  category: string;
  campusId: string;
  location: string;
  purchaseDate: string;
  purchaseValuePaise: number;
  warrantyExpiry?: string;
  assignedTo?: string;
  condition: 'Excellent' | 'Good' | 'Fair' | 'Needs Repair';
  status: 'Available' | 'Assigned' | 'Under Maintenance' | 'Damaged' | 'Retired';
}

// Communication, Calendar, Tasks, Notifications, Audit
export interface Announcement extends BaseEntity {
  title: string;
  category: 'General' | 'Academic' | 'Examination' | 'Holiday' | 'Event' | 'Fee Reminder' | 'Circular';
  content: string;
  audience: 'All' | 'Staff' | 'Students' | 'Parents';
  campusId?: string | null;
  publishDate: string;
  expiryDate?: string;
  priority: 'Normal' | 'Important' | 'Urgent';
  status: 'Draft' | 'Scheduled' | 'Published' | 'Expired' | 'Archived';
}

export interface CommunicationTemplate extends BaseEntity {
  name: string;
  channel: 'SMS (Simulated)' | 'WhatsApp (Simulated)' | 'Email (Simulated)' | 'Notice';
  language: 'English' | 'Tamil';
  subject: string;
  body: string;
  status: 'Active' | 'Archived';
}

export interface CommunicationLog extends BaseEntity {
  recipientRef: string;
  templateName: string;
  channel: string;
  renderedMessage: string;
  sentBy: string;
  status: 'Draft' | 'Previewed' | 'Simulated' | 'Cancelled';
}

export interface ParentMeeting extends BaseEntity {
  title: string;
  academicYearId: string;
  campusId: string;
  date: string;
  applicableClasses: string;
  location: string;
  teacherName: string;
  slotsBooked: number;
  totalSlots: number;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
}

export interface CalendarEvent extends BaseEntity {
  title: string;
  category:
    | 'Working Day'
    | 'Holiday'
    | 'Examination'
    | 'Parent Meeting'
    | 'School Event'
    | 'Sports Event'
    | 'Staff Meeting'
    | 'Admission Event'
    | 'Fee Due Date'
    | 'Training';
  campusId?: string | null;
  startDate: string;
  endDate: string;
  allDay: boolean;
  description?: string;
  organizer?: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
}

export interface TaskItem extends BaseEntity {
  title: string;
  description: string;
  module: string;
  relatedRef?: string;
  assignedRole: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  dueDate: string;
  status: 'Pending' | 'In Progress' | 'Approved' | 'Rejected' | 'Completed' | 'Cancelled';
}

export interface NotificationItem extends BaseEntity {
  type: string;
  title: string;
  description: string;
  route?: string;
  priority: 'info' | 'warning' | 'danger' | 'success';
  read: boolean;
  dedupKey: string;
}

export interface AuditLog extends BaseEntity {
  timestamp: string;
  demoUser: string;
  role: string;
  action: string;
  entityType: string;
  entityId: string;
  referenceNo?: string;
  summary: string;
}

export interface NumberSequence {
  id: string; // e.g., 'ENQ', 'ADM', 'REC'
  label: string;
  prefix: string;
  yearPart: boolean;
  padLength: number;
  nextNumber: number;
}
