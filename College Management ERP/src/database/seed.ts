import { db } from './db'
import { BRAND } from '@/config/brand'
import { DEFAULT_GRADE_SCALE, computeMarkOutcome } from '@/services/grading.service'
import { calculatePayroll } from '@/services/payroll.service'
import type {
  Campus, Department, DegreeProgram, AcademicYear, AcademicRegulation,
  Section, Subject, Student, AdmissionApplication, Faculty, Employee, LessonPlan,
  TimetableSlot, AttendanceSession, AttendanceRecord, AcademicCalendarEvent,
  Examination, ExamSchedule, ExamMark, ArrearRecord, RevaluationRequest,
  FeeStructure, FeeDemand, FeePayment, ScholarshipAward, FinancialTransaction,
  LeaveRequest, PayrollRecord, Book, BookCopy, BookIssue, Recruiter, PlacementDrive,
  PlacementApplication, Internship, Hostel, HostelRoom, HostelBed, Vehicle,
  TransportRoute, Facility, Asset, Vendor, PurchaseOrder, ResearchProject,
  Publication, CertificateRequest, Grievance, QualityInitiative, Survey,
  Announcement, ApprovalRequest, ActivityLog, AppSettings,
} from '@/types/erp'

// Deterministic Mulberry32 PRNG
function createRng(seed = 20261221) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FIRST_NAMES_M = [
  'Harishankar', 'Karthik', 'Aravind', 'Vignesh', 'Senthil', 'Prakash', 'Surya',
  'Dinesh', 'Naveen', 'Gokul', 'Aakash', 'Bharath', 'Manoj', 'Deepak', 'Santhosh',
  'Ajay', 'Vikram', 'Roshan', 'Kavin', 'Nitin', 'Praveen', 'Sarath', 'Yogesh', 'Mithun', 'Raghav',
]
const FIRST_NAMES_F = [
  'Divya', 'Priya', 'Keerthana', 'Swathi', 'Ananya', 'Aishwarya', 'Pavithra',
  'Harini', 'Shruti', 'Nandhini', 'Kavya', 'Sneha', 'Meera', 'Deepika', 'Janani',
  'Varsha', 'Subhiksha', 'Revathi', 'Archana', 'Lakshmi', 'Nithya', 'Roshni', 'Vidya', 'Bhavani', 'Sowmya',
]
const LAST_NAMES = [
  'Ramesh', 'Krishnan', 'Subramanian', 'Murugan', 'Natarajan', 'Selvam', 'Balasubramanian',
  'Venkatesh', 'Sundaram', 'Narayanan', 'Rajendran', 'Srinivasan', 'Gopal', 'Shanmugam',
  'Manickam', 'Palanisamy', 'Arjun', 'Rajan', 'Kumar', 'Sivakumar', 'Mohan', 'Dhanapal',
]
const CITIES = ['Salem', 'Coimbatore', 'Erode', 'Namakkal', 'Dharmapuri', 'Tiruppur', 'Karur', 'Chennai', 'Madurai', 'Trichy']
const COLORS = ['#193B60', '#4F46E5', '#0D9488', '#2563EB', '#7C3AED', '#B45309', '#0F766E', '#1D4ED8']

const NOW = '2026-12-21T09:00:00.000Z'
const BASE = {
  createdAt: NOW,
  updatedAt: NOW,
  createdBy: 'system-seed',
  updatedBy: 'system-seed',
}

function isoDateOffset(daysFromRef: number): string {
  const ref = new Date('2026-12-21T00:00:00.000Z')
  ref.setUTCDate(ref.getUTCDate() + daysFromRef)
  return ref.toISOString().slice(0, 10)
}

export async function ensureSeeded(force = false): Promise<boolean> {
  const existingCount = await db.departments.count()
  if (existingCount > 0 && !force) return false

  const rng = createRng(20261221)
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)]
  const randInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min

  // Clear all tables if forced
  if (force) {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        await table.clear()
      }
    })
  }

  // 1. Institution & Campuses
  const institution = { ...BRAND.defaultInstitution, ...BASE }
  const campuses: Campus[] = [
    { ...BASE, id: 'camp-main', code: 'MAIN', name: 'Main Academic Campus', location: 'Salem NH-44', address: 'Academic Knowledge Corridor, Salem - 636001', phone: '+91 427 240 1900', status: 'Active' },
    { ...BASE, id: 'camp-sec', code: 'NORTH', name: 'Secondary Academic Campus', location: 'Salem North', address: 'Innovation Park Road, Salem - 636011', phone: '+91 427 240 1950', status: 'Active' },
  ]

  // 2. Academic Years & Regulations
  const academicYears: AcademicYear[] = [
    { ...BASE, id: 'ay-2024-25', code: '2024-25', label: '2024–2025', startDate: '2024-07-01', endDate: '2025-05-31', isCurrent: false, status: 'Completed' },
    { ...BASE, id: 'ay-2025-26', code: '2025-26', label: '2025–2026', startDate: '2025-07-01', endDate: '2026-05-31', isCurrent: false, status: 'Completed' },
    { ...BASE, id: 'ay-2026-27', code: '2026-27', label: '2026–2027', startDate: '2026-07-01', endDate: '2027-05-31', isCurrent: true, status: 'Active' },
  ]

  const regulations: AcademicRegulation[] = [
    {
      ...BASE, id: 'reg-2023', code: 'R2023', name: 'Autonomous CBCS Regulation 2023',
      effectiveYear: '2023-24', creditSystem: 'CBCS', internalWeight: 40, externalWeight: 60,
      maxMarks: 100, minInternalPass: 0, minExternalPass: 24, minTotalPass: 50,
      attendanceThreshold: 75, promotionMaxArrears: 4, gradeScale: DEFAULT_GRADE_SCALE, status: 'Active',
    },
    {
      ...BASE, id: 'reg-2025', code: 'R2025', name: 'NEP Aligned Outcome Regulation 2025',
      effectiveYear: '2025-26', creditSystem: 'CBCS', internalWeight: 40, externalWeight: 60,
      maxMarks: 100, minInternalPass: 16, minExternalPass: 24, minTotalPass: 50,
      attendanceThreshold: 75, promotionMaxArrears: 3, gradeScale: DEFAULT_GRADE_SCALE, status: 'Active',
    },
  ]

  // 3. 10 Departments
  const deptDefs = [
    { id: 'dept-cse', code: 'CSE', name: 'Computer Science and Engineering', shortName: 'CSE', campusId: 'camp-main', year: 2004 },
    { id: 'dept-aids', code: 'AIDS', name: 'Artificial Intelligence and Data Science', shortName: 'AI&DS', campusId: 'camp-main', year: 2020 },
    { id: 'dept-it', code: 'IT', name: 'Information Technology', shortName: 'IT', campusId: 'camp-main', year: 2006 },
    { id: 'dept-ece', code: 'ECE', name: 'Electronics and Communication Engineering', shortName: 'ECE', campusId: 'camp-main', year: 2004 },
    { id: 'dept-eee', code: 'EEE', name: 'Electrical and Electronics Engineering', shortName: 'EEE', campusId: 'camp-main', year: 2005 },
    { id: 'dept-mech', code: 'MECH', name: 'Mechanical Engineering', shortName: 'MECH', campusId: 'camp-main', year: 2004 },
    { id: 'dept-civil', code: 'CIVIL', name: 'Civil Engineering', shortName: 'CIVIL', campusId: 'camp-main', year: 2008 },
    { id: 'dept-sh', code: 'S&H', name: 'Science and Humanities', shortName: 'S&H', campusId: 'camp-sec', year: 2004 },
    { id: 'dept-mba', code: 'MBA', name: 'Management Studies', shortName: 'MBA', campusId: 'camp-sec', year: 2010 },
    { id: 'dept-mca', code: 'MCA', name: 'Computer Applications', shortName: 'MCA', campusId: 'camp-sec', year: 2009 },
  ]
  const departments: Department[] = deptDefs.map((d, i) => ({
    ...BASE,
    id: d.id,
    campusId: d.campusId,
    code: d.code,
    name: d.name,
    shortName: d.shortName,
    hodName: `Dr. ${pick(FIRST_NAMES_F)} ${pick(LAST_NAMES)}`,
    establishedYear: d.year,
    email: `hod.${d.code.toLowerCase()}@poeage-its.demo.edu.in`,
    officeLocation: `Block ${String.fromCharCode(65 + (i % 5))}, Floor ${(i % 3) + 1}`,
    status: 'Active',
  }))

  // 4. 12 Degree Programs
  const progDefs: Array<{ id: string; code: string; deg: DegreeProgram['degreeType']; name: string; dept: string; yrs: number; sems: number; intake: number; credits: number }> = [
    { id: 'prog-be-cse', code: 'BE-CSE', deg: 'B.E.', name: 'Computer Science and Engineering', dept: 'dept-cse', yrs: 4, sems: 8, intake: 180, credits: 165 },
    { id: 'prog-btech-aids', code: 'BTECH-AIDS', deg: 'B.Tech.', name: 'Artificial Intelligence & Data Science', dept: 'dept-aids', yrs: 4, sems: 8, intake: 120, credits: 165 },
    { id: 'prog-btech-it', code: 'BTECH-IT', deg: 'B.Tech.', name: 'Information Technology', dept: 'dept-it', yrs: 4, sems: 8, intake: 120, credits: 165 },
    { id: 'prog-be-ece', code: 'BE-ECE', deg: 'B.E.', name: 'Electronics and Communication Engineering', dept: 'dept-ece', yrs: 4, sems: 8, intake: 120, credits: 165 },
    { id: 'prog-be-eee', code: 'BE-EEE', deg: 'B.E.', name: 'Electrical and Electronics Engineering', dept: 'dept-eee', yrs: 4, sems: 8, intake: 60, credits: 165 },
    { id: 'prog-be-mech', code: 'BE-MECH', deg: 'B.E.', name: 'Mechanical Engineering', dept: 'dept-mech', yrs: 4, sems: 8, intake: 120, credits: 165 },
    { id: 'prog-be-civil', code: 'BE-CIVIL', deg: 'B.E.', name: 'Civil Engineering', dept: 'dept-civil', yrs: 4, sems: 8, intake: 60, credits: 165 },
    { id: 'prog-me-cse', code: 'ME-CSE', deg: 'M.E.', name: 'Computer Science and Engineering (PG)', dept: 'dept-cse', yrs: 2, sems: 4, intake: 24, credits: 72 },
    { id: 'prog-bsc-cs', code: 'BSC-CS', deg: 'B.Sc.', name: 'Computer Science', dept: 'dept-sh', yrs: 3, sems: 6, intake: 60, credits: 132 },
    { id: 'prog-bca', code: 'BCA', deg: 'BCA', name: 'Bachelor of Computer Applications', dept: 'dept-mca', yrs: 3, sems: 6, intake: 60, credits: 132 },
    { id: 'prog-mba', code: 'MBA', deg: 'MBA', name: 'Master of Business Administration', dept: 'dept-mba', yrs: 2, sems: 4, intake: 60, credits: 90 },
    { id: 'prog-mca', code: 'MCA', deg: 'MCA', name: 'Master of Computer Applications', dept: 'dept-mca', yrs: 2, sems: 4, intake: 60, credits: 88 },
  ]
  const programs: DegreeProgram[] = progDefs.map((p) => ({
    ...BASE,
    id: p.id,
    departmentId: p.dept,
    campusId: departments.find((d) => d.id === p.dept)?.campusId || 'camp-main',
    code: p.code,
    degreeType: p.deg,
    name: p.name,
    durationYears: p.yrs,
    totalSemesters: p.sems,
    approvedIntake: p.intake,
    totalCredits: p.credits,
    regulationId: 'reg-2023',
    academicMode: 'Regular',
    eligibility: p.yrs === 2 ? 'Relevant UG Degree with min 50%' : 'HSC / 10+2 with relevant subjects',
    status: 'Active',
  }))

  // 5. 40 Sections
  const batches = ['2023-2027', '2024-2028', '2025-2029', '2026-2030']
  const sections: Section[] = []
  let secIdx = 1
  for (const dept of departments) {
    const deptProg = programs.find((p) => p.departmentId === dept.id) || programs[0]
    for (let b = 0; b < 4; b++) {
      const sem = (4 - b) * 2 - 1 // 7, 5, 3, 1
      sections.push({
        ...BASE,
        id: `sec-${String(secIdx).padStart(2, '0')}`,
        campusId: dept.campusId,
        departmentId: dept.id,
        programId: deptProg.id,
        batch: batches[b],
        semester: Math.min(sem, deptProg.totalSemesters),
        name: b % 2 === 0 ? 'A' : 'B',
        capacity: 60,
        advisorName: `Prof. ${pick(FIRST_NAMES_M)} ${pick(LAST_NAMES)}`,
        roomNo: `${dept.code}-${100 + b * 10 + (secIdx % 5)}`,
        status: 'Active',
      })
      secIdx++
    }
  }

  // 6. 80 Faculty
  const designations: Faculty['designation'][] = [
    'Professor', 'Associate Professor', 'Assistant Professor', 'Assistant Professor',
    'Assistant Professor', 'Lecturer', 'Laboratory Instructor',
  ]
  const faculty: Faculty[] = []
  for (let i = 1; i <= 80; i++) {
    const dept = departments[(i - 1) % departments.length]
    const isFemale = rng() > 0.52
    const fullName = `${i <= 20 ? 'Dr.' : 'Prof.'} ${pick(isFemale ? FIRST_NAMES_F : FIRST_NAMES_M)} ${pick(LAST_NAMES)}`
    faculty.push({
      ...BASE,
      id: `fac-${String(i).padStart(3, '0')}`,
      employeeId: `FAC${String(1000 + i)}`,
      fullName,
      gender: isFemale ? 'Female' : 'Male',
      campusId: dept.campusId,
      departmentId: dept.id,
      designation: designations[i % designations.length],
      employmentType: i % 10 === 0 ? 'Visiting' : i % 7 === 0 ? 'Contract' : 'Permanent',
      qualification: i <= 25 ? 'Ph.D.' : 'M.E. / M.Tech.',
      specialization: `${dept.shortName} Core Systems`,
      experienceYears: randInt(2, 22),
      joiningDate: isoDateOffset(-randInt(200, 3600)),
      email: `fac${i}@poeage-its.demo.edu.in`,
      phone: `+91 9${randInt(100000000, 999999999)}`,
      officeLocation: dept.officeLocation,
      weeklyHours: randInt(12, 20),
      assignedSubjectIds: [],
      researchInterests: 'Applied Computing, Sustainability, Analytics',
      attendanceToday: rng() > 0.08 ? 'Present' : rng() > 0.5 ? 'On Leave' : 'On Duty',
      status: rng() > 0.04 ? 'Active' : 'On Leave',
    })
  }

  // 7. 150 Subjects
  const subjectNames = [
    'Data Structures & Algorithms', 'Database Management Systems', 'Operating Systems',
    'Computer Networks', 'Software Engineering', 'Machine Learning Fundamentals',
    'Artificial Intelligence', 'Cloud Computing', 'Web Technologies', 'Discrete Mathematics',
    'Digital Signal Processing', 'Microprocessors & Controllers', 'VLSI Design',
    'Power Systems Analysis', 'Control Systems', 'Thermodynamics', 'Fluid Mechanics',
    'Structural Analysis', 'Engineering Mechanics', 'Financial Accounting',
    'Organizational Behaviour', 'Marketing Management', 'Business Analytics',
    'Embedded Systems', 'Cyber Security', 'Big Data Analytics', 'Compiler Design',
    'Object Oriented Programming', 'Python Programming', 'Engineering Physics',
  ]
  const subjects: Subject[] = []
  for (let i = 1; i <= 150; i++) {
    const dept = departments[(i - 1) % departments.length]
    const prog = programs.find((p) => p.departmentId === dept.id) || programs[0]
    const sem = ((i - 1) % Math.min(8, prog.totalSemesters)) + 1
    const isLab = i % 5 === 0
    const fac = faculty.find((f) => f.departmentId === dept.id)
    const subId = `sub-${String(i).padStart(3, '0')}`
    if (fac && fac.assignedSubjectIds.length < 4) fac.assignedSubjectIds.push(subId)
    subjects.push({
      ...BASE,
      id: subId,
      code: `${dept.code}${sem}${String(i % 9 + 1).padStart(2, '0')}`,
      name: `${subjectNames[(i - 1) % subjectNames.length]}${isLab ? ' Laboratory' : ''}`,
      departmentId: dept.id,
      programId: prog.id,
      regulationId: 'reg-2023',
      semester: sem,
      category: isLab ? 'Laboratory' : i % 7 === 0 ? 'Professional Elective' : 'Core',
      lectureHours: isLab ? 0 : 3,
      tutorialHours: isLab ? 0 : 1,
      practicalHours: isLab ? 4 : 0,
      credits: isLab ? 2 : 3,
      internalMax: 40,
      externalMax: 60,
      coordinatorId: fac?.id,
      status: 'Active',
    })
  }

  // 8. 1,000 Students
  const students: Student[] = []
  for (let i = 1; i <= 1000; i++) {
    const sec = sections[(i - 1) % sections.length]
    const dept = departments.find((d) => d.id === sec.departmentId)!
    const isFemale = rng() > 0.48
    const firstName = pick(isFemale ? FIRST_NAMES_F : FIRST_NAMES_M)
    const lastName = pick(LAST_NAMES)
    const batchYear = sec.batch.slice(2, 4)
    const att = Number((58 + rng() * 41).toFixed(1))
    const cgpa = Number((5.8 + rng() * 4.0).toFixed(2))
    const activeArrears = cgpa < 6.7 ? randInt(1, 3) : 0
    const isGraduated = i > 965
    students.push({
      ...BASE,
      id: `stu-${String(i).padStart(4, '0')}`,
      admissionNumber: `Poeage-${sec.batch.slice(0, 4)}-${String(i).padStart(4, '0')}`,
      registerNumber: `${batchYear}${dept.code.slice(0, 3)}${String(i).padStart(3, '0')}`,
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      gender: isFemale ? 'Female' : 'Male',
      dob: `${2003 + randInt(0, 4)}-${String(randInt(1, 12)).padStart(2, '0')}-${String(randInt(1, 28)).padStart(2, '0')}`,
      bloodGroup: pick(['O+', 'A+', 'B+', 'AB+', 'O-', 'A-']),
      email: `${firstName.toLowerCase()}.${i}@poeage-its.demo.edu.in`,
      phone: `+91 9${randInt(100000000, 999999999)}`,
      address: `${randInt(12, 240)}, Main Road`,
      city: pick(CITIES),
      state: 'Tamil Nadu',
      pincode: `636${String(randInt(1, 400)).padStart(3, '0')}`,
      guardianName: `${pick(FIRST_NAMES_M)} ${lastName}`,
      guardianRelation: rng() > 0.2 ? 'Father' : 'Mother',
      guardianPhone: `+91 9${randInt(100000000, 999999999)}`,
      campusId: sec.campusId,
      departmentId: sec.departmentId,
      programId: sec.programId,
      regulationId: 'reg-2023',
      batch: sec.batch,
      currentSemester: sec.semester,
      sectionId: sec.id,
      admissionQuota: pick(['Government', 'Government', 'Management', 'Sports', 'Lateral']),
      admissionDate: `${sec.batch.slice(0, 4)}-08-0${randInt(1, 9)}`,
      attendancePct: att,
      cgpa,
      sgpa: Number(Math.min(10, Math.max(5.0, cgpa + (rng() - 0.5) * 0.5)).toFixed(2)),
      activeArrears,
      hostelAllocated: rng() > 0.72,
      transportAllocated: rng() > 0.55,
      photoColor: COLORS[i % COLORS.length],
      status: isGraduated ? 'Graduated' : i % 85 === 0 ? 'On Leave' : 'Active',
    })
  }

  // 9. 40 Non-Teaching Employees + Combined Payroll
  const employees: Employee[] = []
  const staffRoles = ['Lab Assistant', 'Office Clerk', 'Accountant', 'Librarian Assistant', 'IT Technician', 'Driver', 'Warden Staff', 'Security Supervisor']
  for (let i = 1; i <= 40; i++) {
    const dept = departments[(i - 1) % departments.length]
    const basic = randInt(18000, 42000)
    employees.push({
      ...BASE,
      id: `emp-${String(i).padStart(3, '0')}`,
      employeeId: `EMP${String(2000 + i)}`,
      fullName: `${pick(rng() > 0.5 ? FIRST_NAMES_M : FIRST_NAMES_F)} ${pick(LAST_NAMES)}`,
      gender: rng() > 0.5 ? 'Male' : 'Female',
      campusId: dept.campusId,
      departmentId: dept.id,
      category: 'Non-Teaching',
      designation: staffRoles[i % staffRoles.length],
      employmentType: i % 6 === 0 ? 'Contract' : 'Permanent',
      joiningDate: isoDateOffset(-randInt(180, 2500)),
      email: `emp${i}@poeage-its.demo.edu.in`,
      phone: `+91 9${randInt(100000000, 999999999)}`,
      qualification: pick(['B.Sc.', 'Diploma', 'B.Com.', 'M.C.A.', 'ITI']),
      basicSalary: basic,
      hra: Math.round(basic * 0.2),
      da: Math.round(basic * 0.15),
      ta: 2500,
      specialAllowance: 3000,
      pfDeduction: Math.round(basic * 0.12),
      esiDeduction: basic <= 21000 ? Math.round(basic * 0.0075) : 0,
      professionalTax: 200,
      leaveBalance: { casual: randInt(4, 12), sick: randInt(3, 10), earned: randInt(5, 18) },
      status: 'Active',
    })
  }

  // Payroll records for latest month
  const payrollRecords: PayrollRecord[] = employees.slice(0, 30).map((e, idx) => {
    const unpaid = idx % 7 === 0 ? 2 : 0
    const calc = calculatePayroll({
      basicRupees: e.basicSalary,
      hraRupees: e.hra,
      daRupees: e.da,
      taRupees: e.ta,
      specialAllowanceRupees: e.specialAllowance,
      pfRupees: e.pfDeduction,
      esiRupees: e.esiDeduction,
      professionalTaxRupees: e.professionalTax,
      unpaidLeaveDays: unpaid,
    })
    return {
      ...BASE,
      id: `pay-${e.id}-2026-12`,
      employeeId: e.employeeId,
      employeeName: e.fullName,
      departmentId: e.departmentId,
      month: '2026-12',
      basicPaise: e.basicSalary * 100,
      hraPaise: e.hra * 100,
      daPaise: e.da * 100,
      taPaise: e.ta * 100,
      specialAllowancePaise: e.specialAllowance * 100,
      grossPaise: calc.grossPaise,
      pfPaise: e.pfDeduction * 100,
      esiPaise: e.esiDeduction * 100,
      ptPaise: e.professionalTax * 100,
      leaveDeductionPaise: calc.leaveDeductionPaise,
      otherDeductionPaise: 0,
      totalDeductionPaise: calc.totalDeductionPaise,
      netPaise: calc.netPaise,
      unpaidLeaveDays: unpaid,
      status: idx < 18 ? 'Paid' : idx < 25 ? 'Approved' : 'Draft',
    }
  })

  // 10. 250 Admission Applications
  const admStatuses: AdmissionApplication['status'][] = [
    'Enquiry', 'Submitted', 'Under Review', 'Documents Pending', 'Verified',
    'Shortlisted', 'Counselling Scheduled', 'Seat Offered', 'Accepted',
    'Admission Confirmed', 'Rejected', 'Waitlisted',
  ]
  const admissions: AdmissionApplication[] = []
  for (let i = 1; i <= 250; i++) {
    const dept = departments[(i - 1) % departments.length]
    const prog = programs.find((p) => p.departmentId === dept.id) || programs[0]
    const marks = randInt(410, 595)
    const status = admStatuses[i % admStatuses.length]
    admissions.push({
      ...BASE,
      id: `adm-${String(i).padStart(4, '0')}`,
      applicationNumber: `APP-2026-${String(i).padStart(4, '0')}`,
      applicationDate: isoDateOffset(-randInt(5, 160)),
      academicYearId: 'ay-2026-27',
      campusId: dept.campusId,
      applicantName: `${pick(rng() > 0.5 ? FIRST_NAMES_M : FIRST_NAMES_F)} ${pick(LAST_NAMES)}`,
      dob: `2008-${String(randInt(1, 12)).padStart(2, '0')}-${String(randInt(1, 28)).padStart(2, '0')}`,
      gender: rng() > 0.5 ? 'Male' : 'Female',
      email: `applicant${i}@demo.mail.in`,
      phone: `+91 9${randInt(100000000, 999999999)}`,
      address: `${randInt(1, 90)}, West Street`,
      district: pick(CITIES),
      state: 'Tamil Nadu',
      pincode: '636001',
      guardianName: `${pick(FIRST_NAMES_M)} ${pick(LAST_NAMES)}`,
      guardianRelation: 'Father',
      guardianPhone: `+91 9${randInt(100000000, 999999999)}`,
      previousInstitution: 'Govt. Model Higher Secondary School',
      qualification: 'HSC (Class XII)',
      board: pick(['State Board', 'CBSE', 'ISC']),
      passingYear: 2026,
      marksObtained: marks,
      maxMarks: 600,
      percentage: Number(((marks / 600) * 100).toFixed(2)),
      departmentId: dept.id,
      programId: prog.id,
      quota: pick(['Government', 'Management', 'Sports']),
      entranceScore: randInt(110, 195),
      scholarshipPreference: rng() > 0.65,
      hostelRequired: rng() > 0.6,
      transportRequired: rng() > 0.5,
      docsVerified: ['Verified', 'Shortlisted', 'Seat Offered', 'Accepted', 'Admission Confirmed'].includes(status),
      verificationChecklist: [
        { name: '10th Mark Sheet', verified: true },
        { name: '12th Mark Sheet', verified: status !== 'Documents Pending' },
        { name: 'Transfer Certificate', verified: ['Verified', 'Admission Confirmed'].includes(status) },
        { name: 'Community Certificate', verified: true },
      ],
      status,
    })
  }

  // 11. 400 Timetable Slots
  const days: TimetableSlot['day'][] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  const periodTimes = [
    ['09:00', '09:50'], ['09:50', '10:40'], ['11:00', '11:50'],
    ['11:50', '12:40'], ['13:30', '14:20'], ['14:20', '15:10'],
  ]
  const timetableSlots: TimetableSlot[] = []
  let ttIdx = 1
  for (let s = 0; s < 20; s++) {
    const sec = sections[s]
    const deptSubs = subjects.filter((sub) => sub.departmentId === sec.departmentId)
    const deptFacs = faculty.filter((f) => f.departmentId === sec.departmentId)
    for (let d = 0; d < 5; d++) {
      for (let p = 0; p < 4; p++) {
        const sub = deptSubs[(d * 4 + p) % Math.max(1, deptSubs.length)] || subjects[0]
        const fac = deptFacs[(d + p) % Math.max(1, deptFacs.length)] || faculty[0]
        timetableSlots.push({
          ...BASE,
          id: `tt-${String(ttIdx).padStart(4, '0')}`,
          academicYearId: 'ay-2026-27',
          campusId: sec.campusId,
          departmentId: sec.departmentId,
          sectionId: sec.id,
          semester: sec.semester,
          subjectId: sub.id,
          facultyId: fac.id,
          day: days[d],
          period: p + 1,
          startTime: periodTimes[p][0],
          endTime: periodTimes[p][1],
          roomNo: sec.roomNo,
          sessionType: sub.category === 'Laboratory' ? 'Practical' : 'Lecture',
          status: 'Active',
        })
        ttIdx++
      }
    }
  }

  // 12. 500 Attendance Sessions & 15,000+ Attendance Records
  const attendanceSessions: AttendanceSession[] = []
  const attendanceRecords: AttendanceRecord[] = []
  const stuBySection = new Map<string, Student[]>()
  for (const st of students) {
    const list = stuBySection.get(st.sectionId) || []
    list.push(st)
    stuBySection.set(st.sectionId, list)
  }

  for (let i = 1; i <= 500; i++) {
    const sec = sections[(i - 1) % sections.length]
    const secStudents = (stuBySection.get(sec.id) || []).slice(0, 30)
    const deptSubs = subjects.filter((s) => s.departmentId === sec.departmentId)
    const sub = deptSubs[i % Math.max(1, deptSubs.length)] || subjects[0]
    const fac = faculty.find((f) => f.departmentId === sec.departmentId) || faculty[0]
    const date = isoDateOffset(-((i % 45) + 1))
    const sessionId = `atts-${String(i).padStart(4, '0')}`
    let present = 0, absent = 0, od = 0

    for (const st of secStudents) {
      const r = rng()
      let status: AttendanceRecord['status'] = 'Present'
      if (r > 0.90) { status = 'Absent'; absent++ }
      else if (r > 0.85) { status = 'On Duty'; od++ }
      else if (r > 0.82) { status = 'Late'; present++ }
      else { present++ }

      attendanceRecords.push({
        id: `attr-${i}-${st.id}`,
        sessionId,
        studentId: st.id,
        subjectId: sub.id,
        date,
        period: (i % 6) + 1,
        status,
      })
    }

    attendanceSessions.push({
      ...BASE,
      id: sessionId,
      academicYearId: 'ay-2026-27',
      campusId: sec.campusId,
      departmentId: sec.departmentId,
      programId: sec.programId,
      sectionId: sec.id,
      semester: sec.semester,
      subjectId: sub.id,
      facultyId: fac.id,
      date,
      period: (i % 6) + 1,
      totalStudents: secStudents.length,
      presentCount: present,
      absentCount: absent,
      onDutyCount: od,
      status: 'Submitted',
    })
  }

  // 13. 30 Academic Calendar Events
  const calCategories: AcademicCalendarEvent['category'][] = [
    'Semester', 'Exam', 'Internal', 'Practical', 'Holiday', 'Symposium', 'Workshop', 'Placement', 'Sports', 'Meeting',
  ]
  const calendarEvents: AcademicCalendarEvent[] = Array.from({ length: 30 }, (_, i) => {
    const startOffset = -20 + i * 3
    return {
      ...BASE,
      id: `cal-${String(i + 1).padStart(2, '0')}`,
      campusId: i % 3 === 0 ? 'camp-sec' : 'camp-main',
      departmentId: i % 2 === 0 ? departments[i % departments.length].id : undefined,
      title: `${calCategories[i % calCategories.length]} — ${['Odd Sem Review', 'Tech Fest POEAGE-X', 'Campus Drive', 'IA Test Series', 'Faculty FDP', 'Annual Sports Day', 'Lab Model Exam', 'Industry Talk'][i % 8]}`,
      category: calCategories[i % calCategories.length],
      startDate: isoDateOffset(startOffset),
      endDate: isoDateOffset(startOffset + (i % 3 === 0 ? 1 : 0)),
      venue: i % 2 === 0 ? 'Main Auditorium' : 'Academic Block A',
      description: 'Scheduled institutional activity tracked in the shared academic calendar.',
      status: startOffset < 0 ? 'Completed' : 'Scheduled',
    }
  })

  // 14. 20 Examinations, Schedules, 5,000 Exam Marks, Arrears, Revaluations
  const examinations: Examination[] = Array.from({ length: 20 }, (_, i) => ({
    ...BASE,
    id: `exam-${String(i + 1).padStart(2, '0')}`,
    code: `EX-2026-${String(i + 1).padStart(2, '0')}`,
    name: `${['Internal Assessment I', 'Internal Assessment II', 'Model Examination', 'End Semester Examination', 'Practical Examination'][i % 5]} — Sem ${(i % 8) + 1}`,
    examType: (['Internal', 'Internal', 'Model', 'Semester', 'Practical'] as const)[i % 5],
    academicYearId: 'ay-2026-27',
    semester: (i % 8) + 1,
    startDate: isoDateOffset(-30 + i * 5),
    endDate: isoDateOffset(-25 + i * 5),
    departmentId: i % 4 === 0 ? departments[i % departments.length].id : undefined,
    status: i < 8 ? 'Published' : i < 12 ? 'Evaluation' : 'Upcoming',
  }))

  const examSchedules: ExamSchedule[] = examinations.slice(0, 6).flatMap((ex, ei) =>
    subjects.slice(ei * 6, ei * 6 + 6).map((sub, si) => ({
      ...BASE,
      id: `exs-${ei + 1}-${si + 1}`,
      examinationId: ex.id,
      departmentId: sub.departmentId,
      programId: sub.programId,
      semester: ex.semester,
      subjectId: sub.id,
      date: isoDateOffset(5 + si * 2 + ei),
      startTime: si % 2 === 0 ? '09:30' : '14:00',
      endTime: si % 2 === 0 ? '12:30' : '17:00',
      durationMins: 180,
      roomNo: `HALL-${101 + si}`,
      invigilatorName: faculty[(ei * 6 + si) % faculty.length].fullName,
      maxMarks: 100,
      status: 'Scheduled',
    })),
  )

  const examMarks: ExamMark[] = []
  const arrears: ArrearRecord[] = []
  let arrIdx = 1
  for (let i = 0; i < 1000; i++) {
    const stu = students[i]
    const deptSubs = subjects.filter((s) => s.departmentId === stu.departmentId)
    for (let j = 0; j < 5; j++) {
      const sub = deptSubs[j % Math.max(1, deptSubs.length)] || subjects[0]
      const internal = randInt(20, 40)
      const external = rng() > 0.1 ? randInt(24, 59) : randInt(10, 23)
      const outcome = computeMarkOutcome({
        internalMarks: internal,
        externalMarks: external,
        maxMarks: 100,
        minExternalPass: 24,
        minTotalPass: 50,
      })
      examMarks.push({
        ...BASE,
        id: `mk-${i + 1}-${j + 1}`,
        examinationId: examinations[j % 8].id,
        studentId: stu.id,
        subjectId: sub.id,
        departmentId: stu.departmentId,
        semester: stu.currentSemester,
        internalMarks: internal,
        externalMarks: external,
        practicalMarks: 0,
        totalMarks: outcome.totalMarks,
        maxMarks: 100,
        credits: sub.credits,
        grade: outcome.grade,
        gradePoint: outcome.gradePoint,
        isAbsent: false,
        resultStatus: outcome.resultStatus,
        approvalStatus: j < 4 ? 'Published' : 'Approved',
      })

      if (outcome.resultStatus === 'Fail' && arrIdx <= 180) {
        arrears.push({
          ...BASE,
          id: `arr-${String(arrIdx).padStart(3, '0')}`,
          studentId: stu.id,
          subjectId: sub.id,
          subjectCode: sub.code,
          subjectName: sub.name,
          originalSemester: stu.currentSemester,
          attempt: randInt(1, 2),
          credits: sub.credits,
          lastMarks: outcome.totalMarks,
          latestGrade: 'U',
          status: pick(['Pending', 'Registered', 'Result Awaited']),
        })
        arrIdx++
      }
    }
  }

  const revaluations: RevaluationRequest[] = arrears.slice(0, 25).map((a, i) => ({
    ...BASE,
    id: `rev-${i + 1}`,
    requestNumber: `REV-2026-${String(i + 1).padStart(3, '0')}`,
    studentId: a.studentId,
    examinationId: examinations[0].id,
    subjectId: a.subjectId,
    requestType: pick(['Revaluation', 'Retotalling', 'Answer Script Copy']),
    originalMarks: a.lastMarks,
    feePaise: 40000,
    feePaid: true,
    requestedDate: isoDateOffset(-randInt(2, 20)),
    status: pick(['Pending', 'Under Review', 'Approved', 'Rejected']),
  }))

  // 15. Fee Structures, 2,000 Demands, 1,500 Payments, 50 Scholarships, 200 Transactions
  const feeStructures: FeeStructure[] = departments.map((d, i) => ({
    ...BASE,
    id: `fs-${d.code.toLowerCase()}`,
    academicYearId: 'ay-2026-27',
    departmentId: d.id,
    programId: programs.find((p) => p.departmentId === d.id)?.id || programs[0].id,
    batch: '2026-2030',
    semester: 1,
    category: i % 2 === 0 ? 'Tuition Fee' : 'Semester Fee',
    amountPaise: (i < 7 ? 55000 : 38000) * 100,
    dueDate: isoDateOffset(20),
    refundable: false,
    mandatory: true,
    installmentsAllowed: true,
    status: 'Active',
  }))

  const feeDemands: FeeDemand[] = []
  const feePayments: FeePayment[] = []
  let paySeq = 1
  for (let i = 0; i < 2000; i++) {
    const stu = students[i % 1000]
    const isTuition = i < 1000
    const gross = (isTuition ? (stu.admissionQuota === 'Government' ? 35000 : 58000) : 12000) * 100
    const waiver = i % 20 === 0 ? 500000 : 0
    const scholarship = i % 25 === 0 ? 1000000 : 0
    const net = Math.max(0, gross - waiver - scholarship)
    const payRatio = i < 1200 ? 1 : i < 1500 ? 0.5 : 0
    const paid = Math.round(net * payRatio)
    const dueDate = isoDateOffset(i % 5 === 0 ? -15 : 25)
    const status: FeeDemand['status'] =
      paid >= net ? 'Paid' : paid > 0 ? 'Partial' : dueDate < '2026-12-21' ? 'Overdue' : 'Unpaid'

    const demandId = `fd-${String(i + 1).padStart(4, '0')}`
    feeDemands.push({
      ...BASE,
      id: demandId,
      demandNumber: `DEM-2026-${String(i + 1).padStart(4, '0')}`,
      studentId: stu.id,
      departmentId: stu.departmentId,
      programId: stu.programId,
      academicYearId: 'ay-2026-27',
      semester: stu.currentSemester,
      category: isTuition ? 'Tuition Fee' : pick(['Examination Fee', 'Laboratory Fee', 'Hostel Fee', 'Transport Fee']),
      grossAmountPaise: gross,
      waiverPaise: waiver,
      scholarshipPaise: scholarship,
      paidPaise: paid,
      dueDate,
      status,
    })

    if (paid > 0 && paySeq <= 1500) {
      feePayments.push({
        ...BASE,
        id: `fp-${String(paySeq).padStart(4, '0')}`,
        receiptNumber: `RCP-2026-${String(paySeq).padStart(4, '0')}`,
        demandId,
        studentId: stu.id,
        departmentId: stu.departmentId,
        category: feeDemands[i].category,
        amountPaise: paid,
        paymentDate: isoDateOffset(-randInt(1, 160)),
        paymentMethod: pick(['UPI', 'Bank Transfer', 'Card', 'Cash', 'Cheque']),
        transactionRef: `TXN${randInt(10000000, 99999999)}`,
        collectedBy: 'Accounts Desk',
        isReversed: false,
        status: 'Posted',
      })
      paySeq++
    }
  }

  const scholarships: ScholarshipAward[] = Array.from({ length: 50 }, (_, i) => {
    const stu = students[i * 15]
    return {
      ...BASE,
      id: `sch-${String(i + 1).padStart(3, '0')}`,
      schemeName: pick(['Merit Excellence Award', 'First Graduate Concession', 'Sports Talent Scholarship', 'Institutional Need Support']),
      studentId: stu.id,
      departmentId: stu.departmentId,
      academicYearId: 'ay-2026-27',
      scholarshipType: pick(['Merit', 'Need-Based', 'Sports', 'Institutional']),
      approvedAmountPaise: randInt(5, 25) * 100000,
      applicableCategory: 'Tuition Fee',
      applicationDate: isoDateOffset(-randInt(10, 90)),
      approvalDate: i % 3 === 0 ? undefined : isoDateOffset(-randInt(1, 15)),
      status: i % 3 === 0 ? 'Under Review' : 'Approved',
    }
  })

  const financialTransactions: FinancialTransaction[] = Array.from({ length: 200 }, (_, i) => {
    const isIncome = i % 3 === 0
    return {
      ...BASE,
      id: `ft-${String(i + 1).padStart(4, '0')}`,
      voucherNumber: `${isIncome ? 'INC' : 'EXP'}-2026-${String(i + 1).padStart(4, '0')}`,
      type: isIncome ? 'Income' : 'Expense',
      date: isoDateOffset(-randInt(1, 180)),
      category: isIncome
        ? pick(['Student Fees', 'Hostel Fees', 'Transport Fees', 'Grants', 'Donations'])
        : pick(['Faculty Salaries', 'Electricity', 'Internet', 'Lab Equipment', 'Campus Maintenance', 'Library Books', 'Events']),
      departmentId: departments[i % departments.length].id,
      campusId: i % 4 === 0 ? 'camp-sec' : 'camp-main',
      vendorOrSource: isIncome ? 'Student Accounts / Grant Body' : `Vendor ${String((i % 25) + 1)}`,
      description: isIncome ? 'Institutional fee receipt consolidation' : 'Operational academic expenditure voucher',
      amountPaise: (isIncome ? randInt(80000, 450000) : randInt(12000, 180000)) * 100,
      paymentMethod: pick(['Bank Transfer', 'UPI', 'Cheque']),
      reference: `REF${randInt(100000, 999999)}`,
      status: i % 10 === 0 ? 'Pending Approval' : 'Posted',
    }
  })

  // 16. Library: 300 Books, 750 Copies, 300 Issues
  const bookCategories = ['Computer Science', 'Artificial Intelligence', 'Electronics', 'Mechanical', 'Mathematics', 'Management', 'Reference', 'Literature']
  const books: Book[] = []
  const bookCopies: BookCopy[] = []
  let copySeq = 1
  for (let i = 1; i <= 300; i++) {
    const total = i <= 150 ? 3 : 2
    const dept = departments[(i - 1) % departments.length]
    const bookId = `bk-${String(i).padStart(3, '0')}`
    books.push({
      ...BASE,
      id: bookId,
      isbn: `978-93-${String(1000 + i)}-${String(i % 9)}`,
      title: `${pick(['Introduction to', 'Fundamentals of', 'Advanced', 'Modern', 'Principles of'])} ${pick(subjectNames)} Vol.${(i % 3) + 1}`,
      author: `${pick(FIRST_NAMES_M)} ${pick(LAST_NAMES)}`,
      publisher: pick(['Tata McGraw Hill', 'Pearson Education', 'Oxford Academic', 'Wiley India', 'PHI Learning']),
      edition: `${(i % 5) + 1}th Edition`,
      publicationYear: randInt(2016, 2025),
      category: bookCategories[i % bookCategories.length],
      departmentId: dept.id,
      language: 'English',
      shelfLocation: `Rack ${String.fromCharCode(65 + (i % 12))}-${(i % 5) + 1}`,
      priceRupees: randInt(350, 1450),
      totalCopies: total,
      availableCopies: total,
      status: 'Active',
    })
    for (let c = 0; c < total; c++) {
      bookCopies.push({
        ...BASE,
        id: `bc-${String(copySeq).padStart(4, '0')}`,
        bookId,
        accessionNumber: `ACC-${String(10000 + copySeq)}`,
        barcode: `Poeage${String(100000 + copySeq)}`,
        acquisitionDate: isoDateOffset(-randInt(60, 1200)),
        condition: rng() > 0.92 ? 'Fair' : 'Good',
        shelfLocation: books[i - 1].shelfLocation,
        status: 'Available',
      })
      copySeq++
    }
  }

  const bookIssues: BookIssue[] = []
  for (let i = 1; i <= 300; i++) {
    const copy = bookCopies[i - 1]
    const book = books.find((b) => b.id === copy.bookId)!
    const stu = students[i % 400]
    const returned = i <= 180
    const overdue = !returned && i > 260
    const issueDate = isoDateOffset(-randInt(5, 45))
    const dueDate = overdue ? isoDateOffset(-randInt(2, 12)) : isoDateOffset(randInt(2, 14))
    if (!returned) {
      copy.status = 'Issued'
      book.availableCopies = Math.max(0, book.availableCopies - 1)
    }
    bookIssues.push({
      ...BASE,
      id: `iss-${String(i).padStart(4, '0')}`,
      bookId: book.id,
      copyId: copy.id,
      accessionNumber: copy.accessionNumber,
      bookTitle: book.title,
      memberId: stu.id,
      memberType: 'Student',
      memberName: stu.fullName,
      issueDate,
      dueDate,
      returnDate: returned ? isoDateOffset(-randInt(1, 5)) : undefined,
      overdueDays: overdue ? randInt(2, 10) : 0,
      finePaise: overdue ? randInt(2, 10) * 500 : 0,
      finePaid: false,
      renewCount: 0,
      status: returned ? 'Returned' : overdue ? 'Overdue' : 'Issued',
    })
  }

  // 17. Placements: 40 Recruiters, 25 Drives, 200 Applications, 100 Internships
  const companyNames = [
    'Infosys', 'TCS Digital', 'Zoho Corporation', 'Wipro', 'HCLTech', 'Cognizant',
    'Accenture', 'Capgemini', 'Freshworks', 'LTIMindtree', 'Tech Mahindra', 'IBM India',
    'Bosch Global', 'Caterpillar', 'Schneider Electric', 'TVS Motor', 'Ashok Leyland', 'Hexaware',
    'Mphasis', 'Virtusa', 'Deloitte', 'EY India', 'KPMG', 'PwC', 'Oracle India',
  ]
  const recruiters: Recruiter[] = Array.from({ length: 40 }, (_, i) => ({
    ...BASE,
    id: `rec-${String(i + 1).padStart(3, '0')}`,
    companyName: i < companyNames.length ? companyNames[i] : `Apex Tech Solutions ${i + 1}`,
    industry: pick(['IT Services', 'Product SaaS', 'Core Engineering', 'Consulting', 'FinTech', 'Automotive']),
    contactPerson: `${pick(FIRST_NAMES_M)} ${pick(LAST_NAMES)}`,
    email: `campus.hr@company${i + 1}.demo.in`,
    phone: `+91 44 28${randInt(100000, 999999)}`,
    location: pick(['Chennai', 'Bengaluru', 'Coimbatore', 'Hyderabad', 'Pune']),
    website: `https://example-company-${i + 1}.demo`,
    status: 'Active',
  }))

  const placementDrives: PlacementDrive[] = Array.from({ length: 25 }, (_, i) => ({
    ...BASE,
    id: `drv-${String(i + 1).padStart(3, '0')}`,
    driveCode: `DRV-2026-${String(i + 1).padStart(2, '0')}`,
    recruiterId: recruiters[i].id,
    companyName: recruiters[i].companyName,
    jobRole: pick(['Software Engineer', 'Data Analyst', 'GET - Core', 'Full Stack Developer', 'QA Engineer', 'Business Analyst']),
    employmentType: i % 4 === 0 ? 'Internship + PPO' : 'Full-Time',
    location: recruiters[i].location,
    ctcLakhs: Number((3.6 + rng() * 14.0).toFixed(1)),
    eligibleDepartmentIds: i % 2 === 0 ? ['dept-cse', 'dept-aids', 'dept-it', 'dept-mca'] : departments.slice(0, 7).map((d) => d.id),
    minCgpa: pick([6.0, 6.5, 7.0, 7.5]),
    maxArrears: pick([0, 0, 1]),
    graduationBatch: '2023-2027',
    deadline: isoDateOffset(i * 2 - 10),
    driveDate: isoDateOffset(i * 3 - 20),
    venue: 'Placement Auditorium',
    status: i < 10 ? 'Completed' : i < 14 ? 'Ongoing' : 'Upcoming',
  }))

  const placementApplications: PlacementApplication[] = Array.from({ length: 200 }, (_, i) => {
    const drv = placementDrives[i % placementDrives.length]
    const stu = students[i % 250]
    const selected = i < 100
    return {
      ...BASE,
      id: `pa-${String(i + 1).padStart(4, '0')}`,
      driveId: drv.id,
      studentId: stu.id,
      studentName: stu.fullName,
      departmentId: stu.departmentId,
      cgpa: stu.cgpa,
      activeArrears: stu.activeArrears,
      stage: selected ? (i < 75 ? 'Offer Accepted' : 'Offer Received') : pick(['Shortlisted', 'Aptitude Test', 'Technical Round', 'Rejected']),
      offeredCtcLakhs: selected ? drv.ctcLakhs : undefined,
      status: selected ? 'Selected' : i % 5 === 0 ? 'Rejected' : 'Active',
    }
  })

  const internships: Internship[] = Array.from({ length: 100 }, (_, i) => {
    const stu = students[i % 300]
    return {
      ...BASE,
      id: `int-${String(i + 1).padStart(3, '0')}`,
      studentId: stu.id,
      studentName: stu.fullName,
      departmentId: stu.departmentId,
      company: recruiters[i % recruiters.length].companyName,
      role: pick(['Web Dev Intern', 'ML Research Intern', 'CAD Design Intern', 'Finance Intern']),
      industry: recruiters[i % recruiters.length].industry,
      startDate: isoDateOffset(-randInt(30, 120)),
      endDate: isoDateOffset(randInt(10, 60)),
      stipendMonthly: pick([0, 8000, 12000, 15000, 20000]),
      mentorName: faculty[i % faculty.length].fullName,
      status: i < 55 ? 'Completed' : 'Ongoing',
    }
  })

  // 18. Hostel: 3 Buildings, 100 Rooms, 250 Beds
  const hostels: Hostel[] = [
    { ...BASE, id: 'hst-b1', code: 'HB-A', name: 'Cauvery Boys Hostel', campusId: 'camp-main', category: 'Boys', wardenName: 'Prof. Murugesan T', totalFloors: 4, phone: '+91 427 240 1981', status: 'Active' },
    { ...BASE, id: 'hst-g1', code: 'HG-A', name: 'Bhavani Girls Hostel', campusId: 'camp-main', category: 'Girls', wardenName: 'Dr. Revathi K', totalFloors: 4, phone: '+91 427 240 1982', status: 'Active' },
    { ...BASE, id: 'hst-pg', code: 'HPG-1', name: 'Scholar PG Residence', campusId: 'camp-sec', category: 'PG', wardenName: 'Prof. Natarajan S', totalFloors: 3, phone: '+91 427 240 1983', status: 'Active' },
  ]
  const hostelRooms: HostelRoom[] = []
  const hostelBeds: HostelBed[] = []
  let bedSeq = 1
  for (let r = 1; r <= 100; r++) {
    const h = hostels[r <= 40 ? 0 : r <= 80 ? 1 : 2]
    const cap = r <= 50 ? 3 : 2
    const roomId = `hr-${String(r).padStart(3, '0')}`
    let occ = 0
    for (let b = 1; b <= cap; b++) {
      if (bedSeq <= 250) {
        const isOcc = rng() > 0.24
        const stu = isOcc ? students[(bedSeq - 1) % students.length] : undefined
        if (isOcc) occ++
        hostelBeds.push({
          ...BASE,
          id: `hb-${String(bedSeq).padStart(3, '0')}`,
          hostelId: h.id,
          roomId,
          bedNumber: `B${b}`,
          studentId: stu?.id,
          studentName: stu?.fullName,
          allocatedDate: isOcc ? isoDateOffset(-randInt(30, 140)) : undefined,
          status: isOcc ? 'Occupied' : 'Available',
        })
        bedSeq++
      }
    }
    hostelRooms.push({
      ...BASE,
      id: roomId,
      hostelId: h.id,
      roomNumber: `${Math.floor((r - 1) / 10) % 4 + 1}${String(r % 10).padStart(2, '0')}`,
      floor: (Math.floor((r - 1) / 10) % 4) + 1,
      roomType: cap === 3 ? 'Triple' : 'Double',
      capacity: cap,
      monthlyFeeRupees: cap === 3 ? 4200 : 5500,
      occupiedCount: occ,
      status: occ >= cap ? 'Full' : 'Available',
    })
  }

  // 19. Transport: 12 Vehicles, 15 Routes
  const vehicles: Vehicle[] = Array.from({ length: 12 }, (_, i) => ({
    ...BASE,
    id: `veh-${String(i + 1).padStart(2, '0')}`,
    registrationNumber: `TN-30-Poeage-${1001 + i}`,
    vehicleType: i < 10 ? 'Bus' : 'Mini Bus',
    capacity: i < 10 ? 54 : 30,
    driverName: `${pick(FIRST_NAMES_M)} ${pick(LAST_NAMES)}`,
    driverPhone: `+91 9${randInt(100000000, 999999999)}`,
    campusId: i < 9 ? 'camp-main' : 'camp-sec',
    routeId: `rt-${String(i + 1).padStart(2, '0')}`,
    insuranceExpiry: isoDateOffset(i === 2 ? 12 : randInt(40, 300)),
    fitnessExpiry: isoDateOffset(i === 4 ? 15 : randInt(50, 320)),
    lastServiceDate: isoDateOffset(-randInt(10, 90)),
    status: i === 11 ? 'Maintenance' : 'Active',
  }))

  const transportRoutes: TransportRoute[] = Array.from({ length: 15 }, (_, i) => ({
    ...BASE,
    id: `rt-${String(i + 1).padStart(2, '0')}`,
    code: `R${String(i + 1).padStart(2, '0')}`,
    name: `${pick(CITIES)} — Campus Express ${i + 1}`,
    startPoint: pick(CITIES),
    destination: i % 4 === 0 ? 'Secondary Campus' : 'Main Campus',
    boardingPoints: ['Bus Stand', 'Junction Road', 'Collectorate', 'Bypass Circle'],
    distanceKm: randInt(12, 48),
    monthlyFeeRupees: randInt(1200, 2600),
    vehicleId: vehicles[i % vehicles.length].id,
    capacity: 54,
    allocatedCount: randInt(28, 52),
    departureTime: `07:${String(10 + (i % 4) * 10).padStart(2, '0')} AM`,
    status: 'Active',
  }))

  // 20. Facilities (60), Assets (300), Vendors (40), Purchase Orders (50)
  const facilities: Facility[] = Array.from({ length: 60 }, (_, i) => ({
    ...BASE,
    id: `facil-${String(i + 1).padStart(2, '0')}`,
    code: `FAC-${String(i + 1).padStart(3, '0')}`,
    name: `${i < 15 ? 'Laboratory' : i < 45 ? 'Classroom' : 'Seminar Hall'} ${i + 1}`,
    campusId: i % 4 === 0 ? 'camp-sec' : 'camp-main',
    building: `Block ${String.fromCharCode(65 + (i % 5))}`,
    floor: (i % 4) + 1,
    roomNo: `${(i % 4) + 1}${String(i % 20 + 1).padStart(2, '0')}`,
    facilityType: i < 15 ? 'Laboratory' : i < 45 ? 'Classroom' : i < 55 ? 'Seminar Hall' : 'Auditorium',
    capacity: i < 45 ? 60 : i < 55 ? 120 : 500,
    departmentId: departments[i % departments.length].id,
    responsibleStaff: faculty[i % faculty.length].fullName,
    status: i % 19 === 0 ? 'Maintenance' : 'Available',
  }))

  const assets: Asset[] = Array.from({ length: 300 }, (_, i) => ({
    ...BASE,
    id: `ast-${String(i + 1).padStart(4, '0')}`,
    assetTag: `AST-2026-${String(i + 1).padStart(4, '0')}`,
    name: pick(['Desktop Workstation', 'Smart Projector', 'Oscilloscope Unit', 'Lab Bench Set', 'Network Switch 24P', 'UPS Inverter 5kVA', 'Ergonomic Desk', 'Laser Printer']),
    category: pick(['Computers', 'Lab Equipment', 'Furniture', 'Projectors', 'Network', 'Electrical', 'Office']),
    serialNumber: `SN${randInt(100000, 999999)}`,
    campusId: i % 4 === 0 ? 'camp-sec' : 'camp-main',
    departmentId: departments[i % departments.length].id,
    location: facilities[i % facilities.length].name,
    custodian: faculty[i % faculty.length].fullName,
    purchaseDate: isoDateOffset(-randInt(90, 1200)),
    purchaseCostRupees: randInt(5000, 95000),
    warrantyExpiry: isoDateOffset(randInt(-30, 500)),
    quantity: randInt(1, 25),
    minStock: 5,
    condition: rng() > 0.9 ? 'Damaged' : 'Good',
    status: rng() > 0.9 ? 'Under Maintenance' : 'In Use',
  }))

  const vendors: Vendor[] = Array.from({ length: 40 }, (_, i) => ({
    ...BASE,
    id: `vnd-${String(i + 1).padStart(3, '0')}`,
    vendorCode: `VND-${String(100 + i)}`,
    companyName: `${pick(['Prime', 'Sri Murugan', 'Southern', 'TechZone', 'Apex', 'Kaveri'])} ${pick(['Systems', 'Electronics', 'Stationers', 'Instruments', 'Furnitures'])} ${i + 1}`,
    contactPerson: `${pick(FIRST_NAMES_M)} ${pick(LAST_NAMES)}`,
    email: `sales@vendor${i + 1}.demo.in`,
    phone: `+91 9${randInt(100000000, 999999999)}`,
    category: pick(['IT Hardware', 'Lab Supplies', 'Furniture', 'Stationery', 'Electrical']),
    paymentTerms: pick(['Net 30', 'Net 45', '50% Advance']),
    city: pick(CITIES),
    status: 'Active',
  }))

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 50 }, (_, i) => {
    const qty = randInt(5, 30)
    const unit = randInt(1200, 28000)
    const v = vendors[i % vendors.length]
    return {
      ...BASE,
      id: `po-${String(i + 1).padStart(3, '0')}`,
      poNumber: `PO-2026-${String(i + 1).padStart(4, '0')}`,
      vendorId: v.id,
      vendorName: v.companyName,
      departmentId: departments[i % departments.length].id,
      itemSummary: pick(['Workstation Monitors', 'Chemistry Reagents', 'LED Projectors', 'Smart Board Panels', 'Ergonomic Chairs']),
      quantity: qty,
      unitPriceRupees: unit,
      totalRupees: qty * unit,
      orderDate: isoDateOffset(-randInt(5, 90)),
      expectedDeliveryDate: isoDateOffset(randInt(5, 30)),
      receivedQuantity: i < 20 ? qty : i < 32 ? Math.floor(qty / 2) : 0,
      status: i < 20 ? 'Received' : i < 32 ? 'Partially Received' : i < 42 ? 'Ordered' : 'Requested',
    }
  })

  // 21. Research (30 Projects, 100 Publications), Services (100 Certs, 20 Grievances), IQAC (25), Surveys (15)
  const researchProjects: ResearchProject[] = Array.from({ length: 30 }, (_, i) => {
    const sanct = randInt(2, 25) * 100000
    return {
      ...BASE,
      id: `rp-${String(i + 1).padStart(3, '0')}`,
      projectCode: `RND-2026-${String(i + 1).padStart(2, '0')}`,
      title: `${pick(['AI-Driven', 'IoT-Enabled', 'Sustainable', 'Autonomous', 'Edge-Computing'])} ${pick(['Smart Grid', 'Precision Agriculture', 'Diagnostic Imaging', 'Waste Recycling', 'Traffic Control'])} System`,
      departmentId: departments[i % departments.length].id,
      piName: faculty[i % 25].fullName,
      fundingAgency: pick(['DST-SERB (Demo)', 'AICTE (Demo)', 'Institution Seed Grant', 'Industry CSR']),
      sanctionedAmountRupees: sanct,
      utilizedAmountRupees: Math.round(sanct * (0.2 + rng() * 0.65)),
      startDate: isoDateOffset(-randInt(60, 400)),
      endDate: isoDateOffset(randInt(60, 500)),
      researchArea: pick(['Artificial Intelligence', 'Renewable Energy', 'Embedded IoT', 'Materials Science']),
      status: pick(['Ongoing', 'Ongoing', 'Completed', 'Approved', 'Proposed']),
    }
  })

  const publications: Publication[] = Array.from({ length: 100 }, (_, i) => ({
    ...BASE,
    id: `pub-${String(i + 1).padStart(3, '0')}`,
    title: `Study on ${pick(['Adaptive Learning', 'Energy Optimization', 'Secure Protocols', 'Composite Materials', 'Predictive Maintenance'])} #${i + 1}`,
    authors: `${faculty[i % faculty.length].fullName}, ${faculty[(i + 3) % faculty.length].fullName}`,
    departmentId: departments[i % departments.length].id,
    pubType: pick(['Journal Article', 'Conference Paper', 'Book Chapter', 'Patent']),
    venueName: pick(['IEEE Access (Demo Ref)', 'Springer Lecture Notes', 'Elsevier Journal Ref', 'National Symposium']),
    publicationDate: isoDateOffset(-randInt(10, 450)),
    referenceId: `DOI-DEMO-2026-${i + 1}`,
    indexedCategory: pick(['User-Entered: Scopus', 'User-Entered: SCI', 'User-Entered: UGC Care']),
    status: 'Published',
  }))

  const certificateRequests: CertificateRequest[] = Array.from({ length: 100 }, (_, i) => {
    const stu = students[i % 400]
    return {
      ...BASE,
      id: `cert-${String(i + 1).padStart(3, '0')}`,
      requestNumber: `CRT-2026-${String(i + 1).padStart(4, '0')}`,
      studentId: stu.id,
      studentName: stu.fullName,
      departmentId: stu.departmentId,
      certificateType: pick([
        'Bonafide Certificate', 'Conduct Certificate', 'Course Completion Certificate',
        'Fee Payment Certificate', 'Internship Completion Certificate',
      ]),
      purpose: pick(['Education Loan', 'Passport Verification', 'Scholarship Renewal', 'Internship Application']),
      requestDate: isoDateOffset(-randInt(1, 30)),
      issueDate: i < 60 ? isoDateOffset(-randInt(0, 5)) : undefined,
      status: i < 60 ? 'Issued' : i < 80 ? 'Approved' : 'Requested',
    }
  })

  const grievances: Grievance[] = Array.from({ length: 20 }, (_, i) => ({
    ...BASE,
    id: `grv-${String(i + 1).padStart(3, '0')}`,
    grievanceCode: `GRV-2026-${String(i + 1).padStart(3, '0')}`,
    studentRef: students[i * 10].registerNumber,
    studentName: students[i * 10].fullName,
    departmentId: students[i * 10].departmentId,
    category: pick(['Academic', 'Facilities', 'Library', 'Transport', 'Hostel', 'Fees']),
    subject: pick(['Lab projector maintenance request', 'Additional reference books needed', 'Bus stop timing adjustment', 'Receipt correction query']),
    description: 'Fictional non-sensitive demonstration grievance record for workflow testing.',
    priority: pick(['Low', 'Medium', 'High']),
    assignedOfficer: 'Student Welfare Cell',
    status: i < 10 ? 'Resolved' : 'In Progress',
  }))

  const qualityInitiatives: QualityInitiative[] = Array.from({ length: 25 }, (_, i) => ({
    ...BASE,
    id: `iqac-${String(i + 1).padStart(2, '0')}`,
    initiativeCode: `IQAC-${String(i + 1).padStart(3, '0')}`,
    title: `${pick(['OBE Attainment Audit', 'Faculty FDP Series', 'Green Campus Drive', 'Curriculum Revision', 'Peer Review Workshop'])} #${i + 1}`,
    academicYearId: 'ay-2026-27',
    departmentId: departments[i % departments.length].id,
    framework: pick(['IQAC', 'NAAC', 'NBA', 'NIRF']),
    category: pick(['Academic Quality', 'Infrastructure', 'Student Support', 'Research']),
    coordinatorName: faculty[i % 20].fullName,
    target: '100% Documentation & Review',
    progressPct: randInt(35, 100),
    startDate: isoDateOffset(-randInt(30, 120)),
    targetDate: isoDateOffset(randInt(15, 90)),
    status: i < 10 ? 'Completed' : 'In Progress',
  }))

  const surveys: Survey[] = Array.from({ length: 12 }, (_, i) => ({
    ...BASE,
    id: `srv-${i + 1}`,
    title: `${pick(['Student Course Feedback', 'Faculty Teaching Evaluation', 'Library Resource Survey', 'Hostel Mess Satisfaction', 'Alumni Exit Survey'])} — 2026`,
    feedbackType: pick(['Faculty', 'Course', 'Curriculum', 'Library', 'Hostel', 'Alumni']),
    targetGroup: 'All Eligible Students',
    responseCount: randInt(120, 480),
    targetCount: 550,
    avgRating: Number((3.7 + rng() * 1.1).toFixed(2)),
    anonymous: true,
    deadline: isoDateOffset(14),
    status: i < 8 ? 'Active' : 'Closed',
  }))

  const lessonPlans: LessonPlan[] = Array.from({ length: 40 }, (_, i) => {
    const sub = subjects[i % subjects.length]
    const fac = faculty[i % faculty.length]
    return {
      ...BASE,
      id: `lp-${i + 1}`,
      subjectId: sub.id,
      facultyId: fac.id,
      semester: sub.semester,
      unit: (i % 5) + 1,
      topic: `Unit ${(i % 5) + 1}: Core Concept Analysis & Case Studies`,
      teachingMethod: pick(['Lecture + PPT', 'Hands-on Lab', 'Flipped Classroom', 'Problem Solving']),
      plannedDate: isoDateOffset(-10 + i),
      requiredHours: 4,
      completedHours: i < 24 ? 4 : i < 32 ? 2 : 0,
      learningOutcome: 'Students can model and apply domain concepts effectively.',
      status: i < 24 ? 'Completed' : i < 32 ? 'In Progress' : 'Planned',
    }
  })

  const leaveRequests: LeaveRequest[] = Array.from({ length: 25 }, (_, i) => ({
    ...BASE,
    id: `lv-${i + 1}`,
    applicantType: i < 12 ? 'Faculty' : 'Student',
    applicantId: i < 12 ? faculty[i].id : students[i].id,
    applicantName: i < 12 ? faculty[i].fullName : students[i].fullName,
    departmentId: departments[i % departments.length].id,
    leaveType: pick(['Casual', 'Sick', 'Medical', 'On-Duty']),
    startDate: isoDateOffset(i % 5),
    endDate: isoDateOffset((i % 5) + 1),
    workingDays: 2,
    reason: 'Personal / Academic Representation (Demo)',
    status: i < 10 ? 'Pending' : i < 20 ? 'Approved' : 'Rejected',
  }))

  const announcements: Announcement[] = Array.from({ length: 50 }, (_, i) => ({
    ...BASE,
    id: `ann-${String(i + 1).padStart(2, '0')}`,
    title: `${['Odd Semester Exam Timetable Released', 'Placement Drive Registration Open', 'Fee Payment Reminder — AY 2026-27', 'Faculty Development Workshop', 'Annual Cultural Fest POEAGE-X', 'Library Extended Hours Notice'][i % 6]}`,
    content: 'This is a demonstration institutional announcement published through Poeage Campus360. Please review the relevant module for detailed schedules.',
    category: pick(['General', 'Academic', 'Examination', 'Finance', 'Placement', 'Event']),
    audience: pick(['All Users', 'Students', 'Faculty', 'Final Year Students']),
    campusId: i % 3 === 0 ? 'camp-sec' : 'camp-main',
    authorName: i % 2 === 0 ? 'Office of the Principal' : 'Academic Cell',
    publishedDate: isoDateOffset(-randInt(0, 60)),
    isPinned: i < 4,
    simulatedChannel: pick(['In-App', 'Email (Simulated)', 'SMS (Simulated)', 'WhatsApp (Simulated)']),
    status: 'Published',
  }))

  const approvalRequests: ApprovalRequest[] = Array.from({ length: 24 }, (_, i) => ({
    ...BASE,
    id: `apr-${String(i + 1).padStart(3, '0')}`,
    requestCode: `APR-2026-${String(i + 1).padStart(3, '0')}`,
    module: pick(['Admissions', 'Leave', 'Examinations', 'Finance', 'Procurement', 'Certificates', 'Payroll']),
    title: `${pick(['Admission Verification', 'Leave Application', 'Fee Concession Request', 'PO Approval', 'Certificate Issue', 'Marks Publication'])} #${i + 1}`,
    description: 'Pending administrative review in the centralized approval workflow.',
    requestedBy: faculty[i % faculty.length].fullName,
    requestDate: isoDateOffset(-randInt(0, 12)),
    relatedRecordId: `ref-${i + 1}`,
    status: i < 14 ? 'Pending' : 'Approved',
  }))

  const activityLogs: ActivityLog[] = [
    { id: 'act-init-1', timestamp: NOW, user: 'System', role: 'Super Administrator', module: 'Database', action: 'Seed', relatedRecord: 'PoeageCampus360DB', description: 'Initialized deterministic demonstration dataset for Poeage Institute of Technology and Sciences.' },
    { id: 'act-init-2', timestamp: NOW, user: 'Karthikeyan Selvam', role: 'Super Administrator', module: 'Academic', action: 'Configure', relatedRecord: 'AY-2026-27', description: 'Activated Academic Year 2026–2027 across Main & Secondary Campuses.' },
  ]

  const appSettings: AppSettings = {
    id: 'default',
    attendanceThreshold: 75,
    dailyLibraryFinePaise: 500,
    libraryGraceDays: 1,
    libraryMaxFinePaise: 25000,
    libraryStudentLimit: 4,
    libraryIssueDays: 14,
    receiptPrefix: 'RCP',
    admissionPrefix: 'Poeage',
    poPrefix: 'PO',
    currencySymbol: '₹',
    dateFormat: 'dd MMM yyyy',
    updatedAt: NOW,
  }

  // Write all tables cleanly
  await db.institutions.put(institution)
  await db.campuses.bulkPut(campuses)
  await db.academicYears.bulkPut(academicYears)
  await db.regulations.bulkPut(regulations)
  await db.departments.bulkPut(departments)
  await db.programs.bulkPut(programs)
  await db.sections.bulkPut(sections)
  await db.faculty.bulkPut(faculty)
  await db.subjects.bulkPut(subjects)
  await db.students.bulkPut(students)
  await db.employees.bulkPut(employees)
  await db.payrollRecords.bulkPut(payrollRecords)
  await db.admissions.bulkPut(admissions)
  await db.timetableSlots.bulkPut(timetableSlots)
  await db.attendanceSessions.bulkPut(attendanceSessions)
  await db.attendanceRecords.bulkPut(attendanceRecords)
  await db.calendarEvents.bulkPut(calendarEvents)
  await db.examinations.bulkPut(examinations)
  await db.examSchedules.bulkPut(examSchedules)
  await db.examMarks.bulkPut(examMarks)
  await db.arrears.bulkPut(arrears)
  await db.revaluations.bulkPut(revaluations)
  await db.feeStructures.bulkPut(feeStructures)
  await db.feeDemands.bulkPut(feeDemands)
  await db.feePayments.bulkPut(feePayments)
  await db.scholarships.bulkPut(scholarships)
  await db.financialTransactions.bulkPut(financialTransactions)
  await db.books.bulkPut(books)
  await db.bookCopies.bulkPut(bookCopies)
  await db.bookIssues.bulkPut(bookIssues)
  await db.recruiters.bulkPut(recruiters)
  await db.placementDrives.bulkPut(placementDrives)
  await db.placementApplications.bulkPut(placementApplications)
  await db.internships.bulkPut(internships)
  await db.hostels.bulkPut(hostels)
  await db.hostelRooms.bulkPut(hostelRooms)
  await db.hostelBeds.bulkPut(hostelBeds)
  await db.vehicles.bulkPut(vehicles)
  await db.transportRoutes.bulkPut(transportRoutes)
  await db.facilities.bulkPut(facilities)
  await db.assets.bulkPut(assets)
  await db.vendors.bulkPut(vendors)
  await db.purchaseOrders.bulkPut(purchaseOrders)
  await db.researchProjects.bulkPut(researchProjects)
  await db.publications.bulkPut(publications)
  await db.certificateRequests.bulkPut(certificateRequests)
  await db.grievances.bulkPut(grievances)
  await db.qualityInitiatives.bulkPut(qualityInitiatives)
  await db.surveys.bulkPut(surveys)
  await db.lessonPlans.bulkPut(lessonPlans)
  await db.leaveRequests.bulkPut(leaveRequests)
  await db.announcements.bulkPut(announcements)
  await db.approvalRequests.bulkPut(approvalRequests)
  await db.activityLogs.bulkPut(activityLogs)
  await db.appSettings.put(appSettings)

  return true
}
