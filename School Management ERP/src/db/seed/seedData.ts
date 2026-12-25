import { db } from '@/db/database';
import { createRng, pick, randInt, uid } from '@/utils/cn';
import type {
  AcademicTerm,
  AcademicYear,
  AdmissionApplication,
  AdmissionEnquiry,
  AdmissionFollowUp,
  AlumniRecord,
  Announcement,
  Asset,
  AttendanceCorrection,
  AttendanceStatus,
  AuditLog,
  BookCopy,
  BookTitle,
  Budget,
  CalendarEvent,
  Campus,
  Certificate,
  Classroom,
  CommunicationLog,
  CommunicationTemplate,
  CurriculumChapter,
  Department,
  Designation,
  Employee,
  EmployeeAttendance,
  EmployeeLeave,
  ExamGroup,
  ExamSchedule,
  ExamType,
  ExpenseRecord,
  FeeCategory,
  FeeConcession,
  FeeDemand,
  FeeStructure,
  FinancialAccount,
  GatePass,
  Grade,
  GradingScheme,
  Guardian,
  Homework,
  Hostel,
  HostelAllocation,
  HostelLeave,
  HostelRoom,
  InventoryItem,
  LessonPlan,
  LibraryLoan,
  LibraryReservation,
  MarksRecord,
  NotificationItem,
  NumberSequence,
  ParentMeeting,
  Payment,
  PayrollEntry,
  PayrollRun,
  PurchaseOrder,
  Refund,
  ResultRecord,
  SchoolClub,
  SchoolHouse,
  SchoolProfile,
  Section,
  StockTransaction,
  Student,
  StudentAttendance,
  StudentEnrollment,
  StudentLeave,
  StudentTransfer,
  StudyMaterial,
  Subject,
  Substitution,
  Supplier,
  SupportTicket,
  TaskItem,
  TeacherAssignment,
  TimetableEntry,
  TransportAllocation,
  TransportRoute,
  Vehicle,
  VehicleMaintenance,
  Visitor,
  WelfareRecord,
} from '@/types/erp';

const FIRST_NAMES_MALE = [
  'Aarav', 'Karthik', 'Surya', 'Pranav', 'Vignesh', 'Dinesh', 'Arjun', 'Siddharth',
  'Harish', 'Kavin', 'Nitin', 'Rohan', 'Sathish', 'Tharun', 'Vikram', 'Mithun',
  'Ashwin', 'Balaji', 'Deepak', 'Gokul', 'Jagadish', 'Lokesh', 'Manoj', 'Naveen',
  'Pavan', 'Raghav', 'Sanjay', 'Varun', 'Yuvan', 'Adithya', 'Bharath', 'Charan',
];

const FIRST_NAMES_FEMALE = [
  'Ananya', 'Divya', 'Keerthana', 'Harini', 'Ishwarya', 'Janani', 'Kavya', 'Lakshmi',
  'Meenakshi', 'Nandhini', 'Priya', 'Roshini', 'Sahana', 'Tanvi', 'Vaishnavi', 'Abinaya',
  'Bhavani', 'Deepika', 'Gayathri', 'Nivetha', 'Pavithra', 'Ramya', 'Shruti', 'Swetha',
  'Tejaswini', 'Vani', 'Aishwarya', 'Dhanya', 'Hema', 'Kirthika', 'Malathi', 'Nithya',
];

const LAST_NAMES = [
  'Subramanian', 'Natarajan', 'Krishnan', 'Ramanathan', 'Sundaram', 'Venkatesh',
  'Murugan', 'Palanisamy', 'Ramasamy', 'Selvam', 'Anand', 'Babu', 'Chandran',
  'Devaraj', 'Ganesan', 'Iyer', 'Jayakumar', 'Kannan', 'Manickam', 'Prakash',
  'Rajendran', 'Senthil', 'Shanmugam', 'Thirumalai', 'Velmurugan',
];

const TN_TOWNS = ['Salem', 'Erode', 'Namakkal', 'Tiruchengode', 'Attur', 'Omalur', 'Sankari', 'Karur'];
const SALEM_AREAS = ['Fairlands', 'Hasthampatti', 'Alagapuram', 'Shevapet', 'Suramangalam', 'Meyyanur', 'Kondalampatti', 'Ammapet'];

const SEED_VERSION = '2026.1.0';

function pad(num: number, len = 4): string {
  return String(num).padStart(len, '0');
}

function isoDaysOffset(daysOffset: number): string {
  const d = new Date('2026-12-21T09:00:00Z');
  d.setUTCDate(d.getUTCDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

export function calculateGrade(pct: number, scheme: GradingScheme): string {
  for (const b of scheme.bands) {
    if (pct >= b.minPercent && pct <= b.maxPercent) return b.grade;
  }
  return scheme.bands[scheme.bands.length - 1]?.grade ?? 'E';
}

export async function ensureDatabaseSeeded(force = false): Promise<boolean> {
  if (!force) {
    const existing = await db.meta.get('seedVersion');
    if (existing?.value === SEED_VERSION) {
      return false;
    }
  }

  const rng = createRng(20261221);
  const now = new Date('2026-12-21T09:00:00Z').toISOString();

  // Clear all tables atomically when seeding/resetting
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }

    // 1. School Profile
    const school: SchoolProfile = {
      id: 'school-cva',
      schoolName: 'Cauvery Valley Academy',
      shortName: 'CVA Salem',
      schoolCode: 'CVA-TN-001',
      board: 'CBSE (Demo Configuration)',
      schoolType: 'Senior Secondary Co-Educational',
      medium: 'English',
      establishmentYear: 2004,
      address: '42, Fairlands Main Road, Near Five Roads',
      city: 'Salem',
      district: 'Salem',
      state: 'Tamil Nadu',
      postalCode: '636016',
      phone: '0427-000-0100',
      email: 'info@cauveryvalley.example.edu',
      website: 'https://poeagetechnology.com',
      principalName: 'Dr. Meenakshi Ramanathan',
      correspondentName: 'Mr. S. Sundaram',
      recognitionRef: 'DEMO-REF-TN-2026-0042',
      motto: 'Knowledge, Character & Service',
      workingHours: '08:30 AM – 03:45 PM',
      hostelEnabled: true,
      lowAttendanceThreshold: 75,
      enableRanking: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.schoolProfiles.add(school);

    // 2. Campuses
    const cMain: Campus = {
      id: 'campus-main',
      code: 'MAIN',
      name: 'Fairlands Main Campus',
      address: '42, Fairlands Main Road, Salem',
      city: 'Salem',
      headName: 'Dr. Meenakshi Ramanathan',
      phone: '0427-000-0101',
      email: 'main@cauveryvalley.example.edu',
      capacity: 1200,
      availableGrades: 'Grades 1 – 12',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    };
    const cJr: Campus = {
      id: 'campus-jr',
      code: 'JR',
      name: 'Hasthampatti Junior Campus',
      address: '18, Cherry Road, Hasthampatti, Salem',
      city: 'Salem',
      headName: 'Mrs. Priya Natarajan',
      phone: '0427-000-0102',
      email: 'junior@cauveryvalley.example.edu',
      capacity: 450,
      availableGrades: 'Pre-KG – Grade 5',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    };
    await db.campuses.bulkAdd([cMain, cJr]);

    // 3. Academic Years & Terms
    const ay24: AcademicYear = {
      id: 'ay-2024-25',
      name: '2024-25',
      startDate: '2024-06-03',
      endDate: '2025-04-15',
      admissionOpenDate: '2024-01-15',
      admissionCloseDate: '2024-05-31',
      isCurrent: false,
      status: 'Completed',
      notes: 'Historical academic year (completed)',
      createdAt: now,
      updatedAt: now,
    };
    const ay25: AcademicYear = {
      id: 'ay-2025-26',
      name: '2025-26',
      startDate: '2025-06-02',
      endDate: '2026-04-15',
      admissionOpenDate: '2025-01-10',
      admissionCloseDate: '2025-05-30',
      isCurrent: false,
      status: 'Completed',
      notes: 'Previous academic year (completed)',
      createdAt: now,
      updatedAt: now,
    };
    const ay26: AcademicYear = {
      id: 'ay-2026-27',
      name: '2026-27',
      startDate: '2026-06-01',
      endDate: '2027-04-16',
      admissionOpenDate: '2026-01-12',
      admissionCloseDate: '2026-05-31',
      isCurrent: true,
      status: 'Active',
      notes: 'Current active academic year',
      createdAt: now,
      updatedAt: now,
    };
    await db.academicYears.bulkAdd([ay24, ay25, ay26]);

    const terms: AcademicTerm[] = [
      {
        id: 'term-1',
        academicYearId: ay26.id,
        code: 'T1',
        name: 'Term I (Jun – Sep)',
        startDate: '2026-06-01',
        endDate: '2026-09-30',
        workingDays: 82,
        examWindow: '2026-09-14 to 2026-09-25',
        resultDate: '2026-10-08',
        status: 'Completed',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'term-2',
        academicYearId: ay26.id,
        code: 'T2',
        name: 'Term II (Oct – Jan)',
        startDate: '2026-10-05',
        endDate: '2027-01-30',
        workingDays: 78,
        examWindow: '2027-01-18 to 2027-01-29',
        resultDate: '2027-02-10',
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'term-3',
        academicYearId: ay26.id,
        code: 'T3',
        name: 'Term III (Feb – Apr)',
        startDate: '2027-02-01',
        endDate: '2027-04-16',
        workingDays: 56,
        examWindow: '2027-03-22 to 2027-04-06',
        resultDate: '2027-04-15',
        status: 'Planned',
        createdAt: now,
        updatedAt: now,
      },
    ];
    await db.academicTerms.bulkAdd(terms);

    // 4. Departments & Designations
    const departments: Department[] = [
      { id: 'dept-lang', code: 'LANG', name: 'Languages', campusId: cMain.id, headName: 'Mrs. Lakshmi Iyer', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'dept-math', code: 'MATH', name: 'Mathematics', campusId: cMain.id, headName: 'Mr. Ramanathan K.', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'dept-sci', code: 'SCI', name: 'Sciences', campusId: cMain.id, headName: 'Dr. Kavya Sundaram', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'dept-soc', code: 'SOC', name: 'Social Sciences', campusId: cMain.id, headName: 'Mr. Senthil Kumar', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'dept-cs', code: 'CS', name: 'Computer Science', campusId: cMain.id, headName: 'Mr. Vignesh Prakash', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'dept-kg', code: 'KG', name: 'Primary & Kindergarten', campusId: cJr.id, headName: 'Mrs. Priya Natarajan', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'dept-admin', code: 'ADM', name: 'Administration & Accounts', campusId: cMain.id, headName: 'Mr. Balaji Chandran', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'dept-ops', code: 'OPS', name: 'Transport, Library & Support', campusId: cMain.id, headName: 'Mr. Ganesan Vel', status: 'Active', createdAt: now, updatedAt: now },
    ];
    await db.departments.bulkAdd(departments);

    const designations: Designation[] = [
      { id: 'desig-prin', code: 'PRIN', name: 'Principal', category: 'Administrative', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'desig-pgt', code: 'PGT', name: 'Post Graduate Teacher (PGT)', category: 'Teaching', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'desig-tgt', code: 'TGT', name: 'Trained Graduate Teacher (TGT)', category: 'Teaching', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'desig-prt', code: 'PRT', name: 'Primary Teacher (PRT)', category: 'Teaching', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'desig-pe', code: 'PET', name: 'Physical Education Teacher', category: 'Teaching', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'desig-acc', code: 'ACC', name: 'Accountant', category: 'Accounts', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'desig-lib', code: 'LIB', name: 'Librarian', category: 'Library', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'desig-drv', code: 'DRV', name: 'Bus Driver', category: 'Transport', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'desig-off', code: 'OFF', name: 'Office Executive', category: 'Administrative', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'desig-wrd', code: 'WRD', name: 'Hostel Warden', category: 'Hostel', status: 'Active', createdAt: now, updatedAt: now },
    ];
    await db.designations.bulkAdd(designations);

    // 5. Employees (52 total: 38 teachers, 14 non-teaching)
    const employees: Employee[] = [];
    const teacherDepts = ['dept-lang', 'dept-math', 'dept-sci', 'dept-soc', 'dept-cs', 'dept-kg'];
    for (let i = 1; i <= 52; i++) {
      const isTeacher = i <= 38;
      const isMale = rng() > 0.52;
      const first = isMale ? pick(rng, FIRST_NAMES_MALE) : pick(rng, FIRST_NAMES_FEMALE);
      const last = pick(rng, LAST_NAMES);
      const fullName = i === 1 ? 'Dr. Meenakshi Ramanathan' : i === 2 ? 'Mrs. Priya Natarajan' : `${first} ${last}`;
      const deptId = i === 1 ? 'dept-admin' : i === 2 ? 'dept-kg' : isTeacher ? pick(rng, teacherDepts) : i <= 43 ? 'dept-admin' : 'dept-ops';
      const desigId =
        i === 1 ? 'desig-prin'
        : isTeacher ? (i <= 14 ? 'desig-pgt' : i <= 28 ? 'desig-tgt' : i <= 36 ? 'desig-prt' : 'desig-pe')
        : i <= 41 ? 'desig-acc'
        : i <= 43 ? 'desig-off'
        : i === 44 ? 'desig-lib'
        : i === 45 ? 'desig-wrd'
        : 'desig-drv';
      const empType: Employee['employeeType'] =
        isTeacher ? 'Teaching'
        : i <= 41 ? 'Accounts'
        : i <= 43 ? 'Administrative'
        : i === 44 ? 'Library'
        : i === 45 ? 'Hostel'
        : 'Transport';
      const campusId = deptId === 'dept-kg' ? cJr.id : cMain.id;
      const basicSalaryRupees =
        i === 1 ? 85000
        : desigId === 'desig-pgt' ? randInt(rng, 42000, 56000)
        : desigId === 'desig-tgt' ? randInt(rng, 32000, 44000)
        : desigId === 'desig-prt' ? randInt(rng, 24000, 34000)
        : desigId === 'desig-acc' ? randInt(rng, 30000, 42000)
        : randInt(rng, 18000, 28000);

      employees.push({
        id: `emp-${pad(i, 3)}`,
        employeeCode: `EMP-${pad(i, 4)}`,
        fullName,
        employeeType: empType,
        departmentId: deptId,
        designationId: desigId,
        campusId,
        joiningDate: `20${randInt(rng, 14, 25)}-0${randInt(rng, 1, 9)}-${pad(randInt(rng, 1, 28), 2)}`,
        qualification: isTeacher ? pick(rng, ['M.Sc., B.Ed.', 'M.A., B.Ed.', 'M.C.A., B.Ed.', 'B.Sc., B.Ed.', 'M.Phil., B.Ed.']) : pick(rng, ['B.Com.', 'M.Com.', 'B.Lib.Sc.', 'Diploma', 'Graduate']),
        experienceYears: randInt(rng, 2, 18),
        specialization: isTeacher ? pick(rng, ['Mathematics', 'Physics', 'Chemistry', 'English', 'Tamil', 'Biology', 'Computer Science', 'History', 'Commerce']) : empType,
        phone: `90000-${pad(10000 + i, 5)}`,
        email: `emp${pad(i, 3)}@cauveryvalley.example.edu`,
        address: `${randInt(rng, 1, 140)}, ${pick(rng, SALEM_AREAS)}, Salem`,
        basicSalaryPaise: basicSalaryRupees * 100,
        workloadLimit: 28,
        status: i === 29 ? 'On Leave' : 'Active',
        createdAt: now,
        updatedAt: now,
      });
    }
    await db.employees.bulkAdd(employees);
    const teachers = employees.filter((e) => e.employeeType === 'Teaching');

    // 6. Grades (Pre-KG through Class 12)
    const gradeSpecs: Array<{ code: string; name: string; level: Grade['level']; campusId: string; cap: number }> = [
      { code: 'PREKG', name: 'Pre-KG', level: 'Kindergarten', campusId: cJr.id, cap: 25 },
      { code: 'LKG', name: 'LKG', level: 'Kindergarten', campusId: cJr.id, cap: 28 },
      { code: 'UKG', name: 'UKG', level: 'Kindergarten', campusId: cJr.id, cap: 28 },
      { code: 'G01', name: 'Class 1', level: 'Primary', campusId: cJr.id, cap: 32 },
      { code: 'G02', name: 'Class 2', level: 'Primary', campusId: cJr.id, cap: 32 },
      { code: 'G03', name: 'Class 3', level: 'Primary', campusId: cJr.id, cap: 32 },
      { code: 'G04', name: 'Class 4', level: 'Primary', campusId: cJr.id, cap: 35 },
      { code: 'G05', name: 'Class 5', level: 'Primary', campusId: cJr.id, cap: 35 },
      { code: 'G06', name: 'Class 6', level: 'Middle', campusId: cMain.id, cap: 38 },
      { code: 'G07', name: 'Class 7', level: 'Middle', campusId: cMain.id, cap: 38 },
      { code: 'G08', name: 'Class 8', level: 'Middle', campusId: cMain.id, cap: 38 },
      { code: 'G09', name: 'Class 9', level: 'High School', campusId: cMain.id, cap: 40 },
      { code: 'G10', name: 'Class 10', level: 'High School', campusId: cMain.id, cap: 40 },
      { code: 'G11', name: 'Class 11', level: 'Higher Secondary', campusId: cMain.id, cap: 40 },
      { code: 'G12', name: 'Class 12', level: 'Higher Secondary', campusId: cMain.id, cap: 40 },
    ];
    const grades: Grade[] = gradeSpecs.map((g, idx) => ({
      id: `grade-${g.code.toLowerCase()}`,
      campusId: g.campusId,
      code: g.code,
      name: g.name,
      displayOrder: idx + 1,
      level: g.level,
      curriculum: 'CBSE Demo',
      defaultCapacity: g.cap,
      nextGradeId: idx < gradeSpecs.length - 1 ? `grade-${gradeSpecs[idx + 1].code.toLowerCase()}` : null,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    }));
    await db.grades.bulkAdd(grades);

    // 7. Classrooms & Labs
    const classrooms: Classroom[] = [];
    for (let i = 1; i <= 24; i++) {
      classrooms.push({
        id: `room-${pad(i, 2)}`,
        campusId: i <= 8 ? cJr.id : cMain.id,
        code: `RM-${pad(100 + i, 3)}`,
        name: `Room ${100 + i}`,
        building: i <= 8 ? 'Junior Block' : 'Academic Block A',
        floor: i % 3 === 0 ? '2nd Floor' : i % 2 === 0 ? '1st Floor' : 'Ground Floor',
        type: 'Classroom',
        capacity: 40,
        equipment: 'Smart Board, Projector, Ceiling Fans',
        status: 'Available',
        createdAt: now,
        updatedAt: now,
      });
    }
    const specialRooms: Array<{ code: string; name: string; type: Classroom['type']; cap: number }> = [
      { code: 'LAB-PHY', name: 'Physics Laboratory', type: 'Science Lab', cap: 35 },
      { code: 'LAB-CHM', name: 'Chemistry Laboratory', type: 'Science Lab', cap: 35 },
      { code: 'LAB-BIO', name: 'Biology Laboratory', type: 'Science Lab', cap: 35 },
      { code: 'LAB-CS1', name: 'Computer Lab I', type: 'Computer Lab', cap: 40 },
      { code: 'LIB-MN', name: 'Central Library Hall', type: 'Library', cap: 80 },
      { code: 'AUD-MN', name: 'Main Auditorium', type: 'Auditorium', cap: 400 },
      { code: 'EXM-H1', name: 'Examination Hall 1', type: 'Exam Hall', cap: 120 },
    ];
    specialRooms.forEach((sr, idx) => {
      classrooms.push({
        id: `room-sp-${idx + 1}`,
        campusId: cMain.id,
        code: sr.code,
        name: sr.name,
        building: 'Science & Activity Block',
        floor: '1st Floor',
        type: sr.type,
        capacity: sr.cap,
        equipment: 'Lab Benches, Safety Kit, AV Setup',
        status: 'Available',
        createdAt: now,
        updatedAt: now,
      });
    });
    await db.classrooms.bulkAdd(classrooms);

    // 8. Sections (2 sections A & B per grade = 30 sections)
    const sections: Section[] = [];
    let tIdx = 0;
    grades.forEach((g, gIdx) => {
      ['A', 'B'].forEach((secName, sIdx) => {
        const teacher = teachers[tIdx % teachers.length];
        tIdx++;
        const room = classrooms[(gIdx * 2 + sIdx) % 24];
        sections.push({
          id: `sec-${g.code.toLowerCase()}-${secName.toLowerCase()}`,
          campusId: g.campusId,
          academicYearId: ay26.id,
          gradeId: g.id,
          code: `${g.code}-${secName}`,
          name: secName,
          classTeacherId: teacher.id,
          classroomId: room.id,
          capacity: g.defaultCapacity,
          status: 'Active',
          createdAt: now,
          updatedAt: now,
        });
      });
    });
    await db.sections.bulkAdd(sections);

    // 9. Subjects
    const subjectDefs: Array<{ code: string; name: string; cat: Subject['category']; levels: string[]; periods: number; practical?: boolean }> = [
      { code: 'ENG', name: 'English', cat: 'Language', levels: ['Kindergarten', 'Primary', 'Middle', 'High School', 'Higher Secondary'], periods: 6 },
      { code: 'TAM', name: 'Tamil', cat: 'Language', levels: ['Kindergarten', 'Primary', 'Middle', 'High School', 'Higher Secondary'], periods: 5 },
      { code: 'HIN', name: 'Hindi', cat: 'Language', levels: ['Primary', 'Middle', 'High School'], periods: 3 },
      { code: 'MAT', name: 'Mathematics', cat: 'Mathematics', levels: ['Kindergarten', 'Primary', 'Middle', 'High School', 'Higher Secondary'], periods: 6 },
      { code: 'EVS', name: 'Environmental Studies', cat: 'Science', levels: ['Primary'], periods: 4 },
      { code: 'SCI', name: 'General Science', cat: 'Science', levels: ['Middle', 'High School'], periods: 5, practical: true },
      { code: 'PHY', name: 'Physics', cat: 'Science', levels: ['Higher Secondary'], periods: 6, practical: true },
      { code: 'CHM', name: 'Chemistry', cat: 'Science', levels: ['Higher Secondary'], periods: 6, practical: true },
      { code: 'BIO', name: 'Biology', cat: 'Science', levels: ['Higher Secondary'], periods: 5, practical: true },
      { code: 'SOC', name: 'Social Science', cat: 'Social Science', levels: ['Middle', 'High School'], periods: 5 },
      { code: 'CSC', name: 'Computer Science', cat: 'Computer Science', levels: ['Primary', 'Middle', 'High School', 'Higher Secondary'], periods: 4, practical: true },
      { code: 'COM', name: 'Accountancy & Commerce', cat: 'Commerce', levels: ['Higher Secondary'], periods: 5 },
      { code: 'ART', name: 'Art & Craft', cat: 'Arts', levels: ['Kindergarten', 'Primary', 'Middle'], periods: 2 },
      { code: 'PED', name: 'Physical Education', cat: 'Physical Education', levels: ['Primary', 'Middle', 'High School', 'Higher Secondary'], periods: 2 },
    ];
    const subjects: Subject[] = subjectDefs.map((s) => ({
      id: `sub-${s.code.toLowerCase()}`,
      code: s.code,
      name: s.name,
      category: s.cat,
      applicableLevels: s.levels,
      weeklyPeriods: s.periods,
      maxMarksDefault: 100,
      passMarksDefault: 35,
      isElective: s.code === 'HIN' || s.code === 'BIO' || s.code === 'COM',
      hasPractical: Boolean(s.practical),
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    }));
    await db.subjects.bulkAdd(subjects);

    // 10. Teacher Assignments & Timetable (conflict-free)
    const teacherAssignments: TeacherAssignment[] = [];
    const timetableEntries: TimetableEntry[] = [];
    const days: TimetableEntry['dayOfWeek'][] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const periodTimes = [
      { n: 1, s: '08:45', e: '09:30' },
      { n: 2, s: '09:30', e: '10:15' },
      { n: 3, s: '10:30', e: '11:15' },
      { n: 4, s: '11:15', e: '12:00' },
      { n: 5, s: '12:45', e: '13:30' },
      { n: 6, s: '13:30', e: '14:15' },
    ];
    const coreSubIds = ['sub-eng', 'sub-tam', 'sub-mat', 'sub-sci', 'sub-soc', 'sub-csc'];
    sections.forEach((sec, sIdx) => {
      coreSubIds.forEach((subId, subIdx) => {
        const teacher = teachers[(sIdx * 3 + subIdx) % teachers.length];
        teacherAssignments.push({
          id: uid(),
          campusId: sec.campusId,
          academicYearId: ay26.id,
          teacherId: teacher.id,
          gradeId: sec.gradeId,
          sectionId: sec.id,
          subjectId: subId,
          weeklyPeriods: 5,
          status: 'Active',
          createdAt: now,
          updatedAt: now,
        });
      });
      // Populate timetable for each section
      days.forEach((day, dIdx) => {
        periodTimes.forEach((pt, pIdx) => {
          const subIdx = (dIdx + pIdx + sIdx) % coreSubIds.length;
          const teacher = teachers[(sIdx + pIdx * 5 + dIdx) % teachers.length];
          timetableEntries.push({
            id: uid(),
            campusId: sec.campusId,
            academicYearId: ay26.id,
            sectionId: sec.id,
            dayOfWeek: day,
            periodNumber: pt.n,
            startTime: pt.s,
            endTime: pt.e,
            subjectId: coreSubIds[subIdx],
            teacherId: teacher.id,
            classroomId: sec.classroomId ?? classrooms[0].id,
            status: 'Published',
            createdAt: now,
            updatedAt: now,
          });
        });
      });
    });
    await db.teacherAssignments.bulkAdd(teacherAssignments);
    await db.timetableEntries.bulkAdd(timetableEntries);

    // Substitutions
    const substitutions: Substitution[] = [
      {
        id: uid(),
        campusId: cMain.id,
        date: '2026-12-21',
        timetableEntryId: timetableEntries[0].id,
        absentTeacherId: employees[28].id,
        substituteTeacherId: employees[3].id,
        sectionId: sections[18].id,
        subjectId: 'sub-mat',
        periodNumber: 2,
        reason: 'Approved Casual Leave',
        status: 'Confirmed',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: uid(),
        campusId: cMain.id,
        date: '2026-12-21',
        timetableEntryId: timetableEntries[1].id,
        absentTeacherId: employees[28].id,
        substituteTeacherId: null,
        sectionId: sections[20].id,
        subjectId: 'sub-mat',
        periodNumber: 4,
        reason: 'Approved Casual Leave',
        status: 'Required',
        createdAt: now,
        updatedAt: now,
      },
    ];
    await db.substitutions.bulkAdd(substitutions);

    // 11. Curriculum, Lesson Plans, Homework, Study Materials
    const curriculumChapters: CurriculumChapter[] = [];
    ['grade-g08', 'grade-g09', 'grade-g10', 'grade-g11', 'grade-g12'].forEach((gId) => {
      ['sub-mat', 'sub-sci', 'sub-eng', 'sub-csc'].forEach((sId, si) => {
        for (let ch = 1; ch <= 3; ch++) {
          const planned = 8;
          const completed = ch === 1 ? 8 : ch === 2 ? randInt(rng, 3, 7) : 0;
          curriculumChapters.push({
            id: uid(),
            academicYearId: ay26.id,
            gradeId: gId,
            subjectId: sId,
            chapterNumber: ch,
            title: `Unit ${ch}: ${sId === 'sub-mat' ? ['Algebra & Polynomials', 'Linear Equations', 'Geometry & Proofs'][ch - 1] : sId === 'sub-sci' ? ['Force & Motion', 'Chemical Reactions', 'Life Processes'][ch - 1] : sId === 'sub-eng' ? ['Prose Comprehension', 'Grammar & Composition', 'Poetry Analysis'][ch - 1] : ['Algorithms & Flowcharts', 'Python Fundamentals', 'Data Structures'][ch - 1]}`,
            objectives: 'Build conceptual mastery and problem-solving confidence through guided practice.',
            plannedPeriods: planned,
            completedPeriods: completed,
            plannedStart: `2026-0${5 + ch * 2}-01`,
            plannedEnd: `2026-0${6 + ch * 2}-28`,
            teacherId: teachers[(si * 3 + ch) % teachers.length].id,
            status: completed === planned ? 'Completed' : completed > 0 ? 'In Progress' : 'Not Started',
            createdAt: now,
            updatedAt: now,
          });
        }
      });
    });
    await db.curriculumChapters.bulkAdd(curriculumChapters);

    const lessonPlans: LessonPlan[] = curriculumChapters.slice(0, 12).map((ch, idx) => ({
      id: uid(),
      academicYearId: ay26.id,
      termId: 'term-2',
      teacherId: ch.teacherId ?? teachers[0].id,
      gradeId: ch.gradeId,
      sectionId: sections[16 + (idx % 10)].id,
      subjectId: ch.subjectId,
      chapterId: ch.id,
      title: `Lesson: ${ch.title}`,
      objectives: ch.objectives,
      methodology: pick(rng, ['Interactive Lecture & Board Work', 'Lab Demonstration', 'Group Activity & Worksheet']),
      plannedDate: isoDaysOffset(idx - 4),
      estimatedPeriods: 2,
      status: idx < 6 ? 'Approved' : idx < 9 ? 'Submitted' : 'Completed',
      createdAt: now,
      updatedAt: now,
    }));
    await db.lessonPlans.bulkAdd(lessonPlans);

    const homeworks: Homework[] = [];
    for (let i = 0; i < 16; i++) {
      const sec = sections[14 + (i % 14)];
      homeworks.push({
        id: uid(),
        academicYearId: ay26.id,
        campusId: sec.campusId,
        gradeId: sec.gradeId,
        sectionId: sec.id,
        subjectId: coreSubIds[i % coreSubIds.length],
        teacherId: teachers[i % teachers.length].id,
        title: `Practice Worksheet #${i + 1}`,
        instructions: 'Complete exercises 1–10 neatly in your homework notebook and submit during the morning period.',
        assignedDate: isoDaysOffset(-2),
        dueDate: isoDaysOffset(randInt(rng, 1, 5)),
        estimatedMinutes: randInt(rng, 25, 45),
        status: i === 15 ? 'Draft' : 'Published',
        createdAt: now,
        updatedAt: now,
      });
    }
    await db.homeworks.bulkAdd(homeworks);

    const studyMaterials: StudyMaterial[] = [
      { id: uid(), gradeId: 'grade-g10', subjectId: 'sub-mat', title: 'Trigonometry Formula Sheet', materialType: 'Revision Guide', description: 'Concise identity summary for Term II exam prep.', uploadedBy: teachers[2].id, publishedDate: isoDaysOffset(-10), status: 'Published', createdAt: now, updatedAt: now },
      { id: uid(), gradeId: 'grade-g10', subjectId: 'sub-sci', title: 'Chemical Equations Lab Manual', materialType: 'Worksheet', description: 'Balanced equations and observation table templates.', uploadedBy: teachers[4].id, publishedDate: isoDaysOffset(-7), status: 'Published', createdAt: now, updatedAt: now },
      { id: uid(), gradeId: 'grade-g12', subjectId: 'sub-csc', title: 'Python SQL Connectivity Notes', materialType: 'Notes', description: 'Unit notes with practice queries and sample outputs.', uploadedBy: teachers[6].id, publishedDate: isoDaysOffset(-5), status: 'Published', createdAt: now, updatedAt: now },
      { id: uid(), gradeId: 'grade-g09', subjectId: 'sub-eng', title: 'Term II Sample Question Bank', materialType: 'Question Bank', description: 'Model papers covering prose, poetry, and grammar.', uploadedBy: teachers[1].id, publishedDate: isoDaysOffset(-3), status: 'Published', createdAt: now, updatedAt: now },
    ];
    await db.studyMaterials.bulkAdd(studyMaterials);

    // 12. Guardians & Students (240 students across 30 sections = 8 per section)
    const guardians: Guardian[] = [];
    const students: Student[] = [];
    const enrollments: StudentEnrollment[] = [];
    let studentCounter = 0;

    for (let sIdx = 0; sIdx < sections.length; sIdx++) {
      const sec = sections[sIdx];
      const grade = grades.find((g) => g.id === sec.gradeId)!;
      const perSection = 8; // 30 * 8 = 240 interconnected students
      for (let r = 1; r <= perSection; r++) {
        studentCounter++;
        const isMale = rng() > 0.48;
        const firstName = isMale ? pick(rng, FIRST_NAMES_MALE) : pick(rng, FIRST_NAMES_FEMALE);
        const lastName = pick(rng, LAST_NAMES);
        const studentName = `${firstName} ${lastName}`;

        // Create occasional siblings (every 9th student shares previous guardian)
        let guardianId: string;
        if (studentCounter > 1 && studentCounter % 9 === 0) {
          guardianId = guardians[guardians.length - 1].id;
        } else {
          guardianId = `grd-${pad(guardians.length + 1, 4)}`;
          const gFirst = rng() > 0.35 ? pick(rng, FIRST_NAMES_MALE) : pick(rng, FIRST_NAMES_FEMALE);
          guardians.push({
            id: guardianId,
            guardianCode: `GRD-${pad(guardians.length + 1, 4)}`,
            fullName: `${gFirst} ${lastName}`,
            relationship: rng() > 0.35 ? 'Father' : 'Mother',
            phone: `90001-${pad(10000 + guardians.length, 5)}`,
            email: `parent${pad(guardians.length + 1, 4)}@example.edu`,
            occupation: pick(rng, ['Engineer', 'Teacher', 'Business Owner', 'Doctor', 'Accountant', 'Government Officer', 'Designer']),
            address: `${randInt(rng, 1, 200)}, ${pick(rng, SALEM_AREAS)}, ${pick(rng, TN_TOWNS)}`,
            preferredLanguage: rng() > 0.72 ? 'Tamil' : 'English',
            authorizedPickup: true,
            status: 'Active',
            createdAt: now,
            updatedAt: now,
          });
        }

        const birthYear = Math.max(2008, 2023 - grade.displayOrder);
        const stId = `stu-${pad(studentCounter, 4)}`;
        const student: Student = {
          id: stId,
          admissionNo: `ADM-2026-${pad(studentCounter, 4)}`,
          fullName: studentName,
          dateOfBirth: `${birthYear}-${pad(randInt(rng, 1, 12), 2)}-${pad(randInt(rng, 1, 28), 2)}`,
          gender: isMale ? 'Male' : 'Female',
          admissionDate: `${randInt(rng, 2021, 2026)}-06-0${randInt(rng, 1, 9)}`,
          campusId: sec.campusId,
          primaryGuardianId: guardianId,
          emergencyContact: `90001-${pad(10000 + studentCounter, 5)}`,
          address: `${randInt(rng, 1, 200)}, ${pick(rng, SALEM_AREAS)}`,
          city: pick(rng, TN_TOWNS),
          district: 'Salem',
          state: 'Tamil Nadu',
          postalCode: `6360${pad(randInt(rng, 1, 16), 2)}`,
          medium: 'English',
          bloodGroup: pick(rng, ['O+', 'A+', 'B+', 'AB+', 'O-']),
          status: 'Active',
          createdAt: now,
          updatedAt: now,
        };
        students.push(student);

        enrollments.push({
          id: `enr-${pad(studentCounter, 4)}`,
          studentId: stId,
          academicYearId: ay26.id,
          campusId: sec.campusId,
          gradeId: sec.gradeId,
          sectionId: sec.id,
          rollNo: r,
          enrollmentDate: '2026-06-01',
          status: 'Active',
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    await db.guardians.bulkAdd(guardians);
    await db.students.bulkAdd(students);
    await db.studentEnrollments.bulkAdd(enrollments);

    // 13. Attendance (12 recent working days for all 240 students = 2,880 records)
    const studentAttendance: StudentAttendance[] = [];
    const workingDates: string[] = [];
    for (let offset = -18; offset <= 0; offset++) {
      const d = new Date('2026-12-21T09:00:00Z');
      d.setUTCDate(d.getUTCDate() + offset);
      const day = d.getUTCDay();
      if (day !== 0 && day !== 6) {
        workingDates.push(d.toISOString().slice(0, 10));
      }
    }
    const recentDates = workingDates.slice(-12);
    recentDates.forEach((dt) => {
      enrollments.forEach((enr) => {
        const roll = rng();
        let status: AttendanceStatus = 'Present';
        if (roll > 0.96) status = 'Absent';
        else if (roll > 0.935) status = 'Approved Leave';
        else if (roll > 0.915) status = 'Late';
        else if (roll > 0.905) status = 'Half Day';
        studentAttendance.push({
          id: uid(),
          campusId: enr.campusId,
          academicYearId: ay26.id,
          enrollmentId: enr.id,
          studentId: enr.studentId,
          sectionId: enr.sectionId,
          date: dt,
          status,
          arrivalTime: status === 'Late' ? '09:05' : '08:25',
          submitted: true,
          createdAt: now,
          updatedAt: now,
        });
      });
    });
    await db.studentAttendance.bulkAdd(studentAttendance);

    const attendanceCorrections: AttendanceCorrection[] = [
      {
        id: uid(),
        attendanceId: studentAttendance[studentAttendance.length - 10].id,
        studentId: studentAttendance[studentAttendance.length - 10].studentId,
        date: recentDates[recentDates.length - 1],
        originalStatus: 'Absent',
        requestedStatus: 'Approved Leave',
        reason: 'Parent submitted medical note post-morning roll call.',
        requestedBy: teachers[4].fullName,
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
      },
    ];
    await db.attendanceCorrections.bulkAdd(attendanceCorrections);

    const studentLeaves: StudentLeave[] = students.slice(0, 8).map((st, idx) => ({
      id: uid(),
      studentId: st.id,
      campusId: st.campusId,
      leaveType: pick(rng, ['Medical', 'Family Event', 'Personal']),
      startDate: isoDaysOffset(idx - 2),
      endDate: isoDaysOffset(idx - 1),
      reason: 'Scheduled family commitment / rest advised by doctor.',
      requestedDate: isoDaysOffset(idx - 4),
      status: idx < 3 ? 'Pending' : idx < 6 ? 'Approved' : 'Rejected',
      createdAt: now,
      updatedAt: now,
    }));
    await db.studentLeaves.bulkAdd(studentLeaves);

    // 14. Examinations, Grading Scheme, Marks, Results
    const gradingScheme: GradingScheme = {
      id: 'gs-default',
      name: 'CVA Standard 7-Band Scale (Demo)',
      description: 'Configurable demonstration grading scale.',
      isDefault: true,
      status: 'Active',
      bands: [
        { grade: 'A+', minPercent: 90, maxPercent: 100, gradePoint: 10, description: 'Outstanding', isPass: true },
        { grade: 'A', minPercent: 80, maxPercent: 89.99, gradePoint: 9, description: 'Excellent', isPass: true },
        { grade: 'B+', minPercent: 70, maxPercent: 79.99, gradePoint: 8, description: 'Very Good', isPass: true },
        { grade: 'B', minPercent: 60, maxPercent: 69.99, gradePoint: 7, description: 'Good', isPass: true },
        { grade: 'C', minPercent: 50, maxPercent: 59.99, gradePoint: 6, description: 'Satisfactory', isPass: true },
        { grade: 'D', minPercent: 40, maxPercent: 49.99, gradePoint: 5, description: 'Needs Improvement', isPass: true },
        { grade: 'E', minPercent: 0, maxPercent: 39.99, gradePoint: 0, description: 'Review Required', isPass: false },
      ],
      createdAt: now,
      updatedAt: now,
    };
    await db.gradingSchemes.add(gradingScheme);

    const examTypes: ExamType[] = [
      { id: 'et-ut', code: 'UT', name: 'Unit Test', category: 'Periodic', defaultMaxMarks: 50, defaultPassMarks: 18, defaultWeightage: 20, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'et-qt', code: 'QT', name: 'Quarterly Examination', category: 'Term', defaultMaxMarks: 100, defaultPassMarks: 35, defaultWeightage: 30, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'et-hy', code: 'HY', name: 'Half-Yearly Examination', category: 'Term', defaultMaxMarks: 100, defaultPassMarks: 35, defaultWeightage: 50, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'et-an', code: 'AN', name: 'Annual Examination', category: 'Annual', defaultMaxMarks: 100, defaultPassMarks: 35, defaultWeightage: 100, status: 'Active', createdAt: now, updatedAt: now },
    ];
    await db.examTypes.bulkAdd(examTypes);

    const examGroup1: ExamGroup = {
      id: 'eg-term1',
      code: 'EXM-2026-T1',
      name: 'Term I Quarterly Examination',
      academicYearId: ay26.id,
      termId: 'term-1',
      examTypeId: 'et-qt',
      startDate: '2026-09-14',
      endDate: '2026-09-25',
      gradingSchemeId: gradingScheme.id,
      status: 'Published',
      createdAt: now,
      updatedAt: now,
    };
    const examGroup2: ExamGroup = {
      id: 'eg-term2',
      code: 'EXM-2026-T2',
      name: 'Term II Half-Yearly Examination',
      academicYearId: ay26.id,
      termId: 'term-2',
      examTypeId: 'et-hy',
      startDate: '2027-01-18',
      endDate: '2027-01-29',
      gradingSchemeId: gradingScheme.id,
      status: 'Scheduled',
      createdAt: now,
      updatedAt: now,
    };
    await db.examGroups.bulkAdd([examGroup1, examGroup2]);

    const examSchedules: ExamSchedule[] = [];
    const examSubjects = ['sub-eng', 'sub-tam', 'sub-mat', 'sub-sci', 'sub-soc'];
    ['grade-g08', 'grade-g09', 'grade-g10', 'grade-g11', 'grade-g12'].forEach((gId) => {
      examSubjects.forEach((sId, si) => {
        examSchedules.push({
          id: `es-t1-${gId}-${sId}`,
          examGroupId: examGroup1.id,
          academicYearId: ay26.id,
          campusId: cMain.id,
          gradeId: gId,
          subjectId: sId,
          examDate: `2026-09-${pad(14 + si * 2, 2)}`,
          startTime: '09:30',
          endTime: '12:30',
          maxMarks: 100,
          passMarks: 35,
          roomId: 'room-sp-7',
          invigilatorId: teachers[si % teachers.length].id,
          status: 'Completed',
          createdAt: now,
          updatedAt: now,
        });
        examSchedules.push({
          id: `es-t2-${gId}-${sId}`,
          examGroupId: examGroup2.id,
          academicYearId: ay26.id,
          campusId: cMain.id,
          gradeId: gId,
          subjectId: sId,
          examDate: `2027-01-${pad(18 + si * 2, 2)}`,
          startTime: '09:30',
          endTime: '12:30',
          maxMarks: 100,
          passMarks: 35,
          roomId: 'room-sp-7',
          invigilatorId: teachers[(si + 4) % teachers.length].id,
          status: 'Scheduled',
          createdAt: now,
          updatedAt: now,
        });
      });
    });
    await db.examSchedules.bulkAdd(examSchedules);

    const marksRecords: MarksRecord[] = [];
    const resultRecords: ResultRecord[] = [];
    const seniorEnrollments = enrollments.filter((e) =>
      ['grade-g08', 'grade-g09', 'grade-g10', 'grade-g11', 'grade-g12'].includes(e.gradeId)
    );
    seniorEnrollments.forEach((enr) => {
      let totalObt = 0;
      let totalMax = 0;
      let anyFail = false;
      examSubjects.forEach((subId) => {
        const obt = randInt(rng, 42, 98);
        if (obt < 35) anyFail = true;
        totalObt += obt;
        totalMax += 100;
        marksRecords.push({
          id: uid(),
          examGroupId: examGroup1.id,
          examScheduleId: `es-t1-${enr.gradeId}-${subId}`,
          enrollmentId: enr.id,
          studentId: enr.studentId,
          sectionId: enr.sectionId,
          subjectId: subId,
          maxMarks: 100,
          passMarks: 35,
          obtainedMarks: obt,
          assessmentStatus: 'Entered',
          submitted: true,
          version: 1,
          createdAt: now,
          updatedAt: now,
        });
      });
      const pct = Number(((totalObt / totalMax) * 100).toFixed(2));
      resultRecords.push({
        id: uid(),
        examGroupId: examGroup1.id,
        enrollmentId: enr.id,
        studentId: enr.studentId,
        sectionId: enr.sectionId,
        academicYearId: ay26.id,
        totalObtained: totalObt,
        totalMax,
        percentage: pct,
        grade: calculateGrade(pct, gradingScheme),
        passStatus: anyFail ? 'Needs Review' : 'Pass',
        teacherRemarks: pct >= 85 ? 'Consistent excellence across all subjects.' : pct >= 65 ? 'Good progress; keep up steady practice.' : 'Encouraged to attend extra revision sessions.',
        publishedVersion: 1,
        status: 'Published',
        createdAt: now,
        updatedAt: now,
      });
    });
    await db.marksRecords.bulkAdd(marksRecords);
    await db.resultRecords.bulkAdd(resultRecords);

    // 15. Fees & Finance (integer paise!)
    const feeCategories: FeeCategory[] = [
      { id: 'fc-tui', code: 'TUI', name: 'Tuition Fee', description: 'Term tuition charges', mandatory: true, refundable: false, accountingCategory: 'Academic Revenue', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'fc-lab', code: 'LAB', name: 'Laboratory & Computer Fee', description: 'Science & computer lab usage', mandatory: true, refundable: false, accountingCategory: 'Academic Revenue', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'fc-act', code: 'ACT', name: 'Activity & Sports Fee', description: 'Co-curricular & sports facilities', mandatory: true, refundable: false, accountingCategory: 'Student Services', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'fc-trn', code: 'TRN', name: 'Transport Fee', description: 'Optional school bus service', mandatory: false, refundable: true, accountingCategory: 'Transport Revenue', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'fc-hos', code: 'HOS', name: 'Hostel Fee', description: 'Optional residential accommodation', mandatory: false, refundable: true, accountingCategory: 'Hostel Revenue', status: 'Active', createdAt: now, updatedAt: now },
    ];
    await db.feeCategories.bulkAdd(feeCategories);

    const feeStructures: FeeStructure[] = grades.map((g) => {
      const tui = (12000 + g.displayOrder * 1500) * 100;
      const lab = g.displayOrder >= 6 ? 2500 * 100 : 1000 * 100;
      const act = 1500 * 100;
      return {
        id: `fs-${g.code.toLowerCase()}`,
        name: `${g.name} Standard Structure (2026-27)`,
        academicYearId: ay26.id,
        campusId: g.campusId,
        gradeId: g.id,
        frequency: 'Term-wise',
        components: [
          { feeCategoryId: 'fc-tui', amountPaise: tui },
          { feeCategoryId: 'fc-lab', amountPaise: lab },
          { feeCategoryId: 'fc-act', amountPaise: act },
        ],
        totalPaise: tui + lab + act,
        lateFeePerDayPaise: 5000,
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      };
    });
    await db.feeStructures.bulkAdd(feeStructures);

    const accounts: FinancialAccount[] = [
      { id: 'acc-cash', name: 'Main Cash Counter', type: 'Cash Counter', campusId: cMain.id, openingBalancePaise: 12500000, currentBalancePaise: 18500000, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'acc-bank', name: 'Institutional Current Account (Demo)', type: 'Bank Account', campusId: cMain.id, openingBalancePaise: 185000000, currentBalancePaise: 245000000, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'acc-petty', name: 'Petty Cash Fund', type: 'Petty Cash', campusId: cJr.id, openingBalancePaise: 5000000, currentBalancePaise: 3200000, status: 'Active', createdAt: now, updatedAt: now },
    ];
    await db.financialAccounts.bulkAdd(accounts);

    const feeDemands: FeeDemand[] = [];
    const payments: Payment[] = [];
    let demandSeq = 1;
    let receiptSeq = 1;

    enrollments.forEach((enr, idx) => {
      const grade = grades.find((g) => g.id === enr.gradeId)!;
      const fs = feeStructures.find((f) => f.gradeId === grade.id)!;
      // Term I (paid for most) + Term II (mix of paid, partial, unpaid, overdue)
      [
        { name: 'Term I Fee', due: '2026-07-15', paidProb: 0.9 },
        { name: 'Term II Fee', due: '2026-11-30', paidProb: 0.52 },
      ].forEach((term, tIdx) => {
        const orig = fs.totalPaise;
        const conc = idx % 17 === 0 ? Math.round(orig * 0.1) : 0;
        const net = orig - conc;
        const r = rng();
        const isPaid = r < term.paidProb;
        const isPartial = !isPaid && r < term.paidProb + 0.22;
        const paidPaise = isPaid ? net : isPartial ? Math.round(net * 0.5) : 0;
        const balance = net - paidPaise;
        const status: FeeDemand['status'] =
          balance === 0 ? 'Paid' : paidPaise > 0 ? 'Partially Paid' : term.due < '2026-12-21' ? 'Overdue' : 'Unpaid';
        const demandId = `fd-${pad(demandSeq, 5)}`;
        feeDemands.push({
          id: demandId,
          demandNo: `FD-2026-${pad(demandSeq++, 5)}`,
          studentId: enr.studentId,
          enrollmentId: enr.id,
          academicYearId: ay26.id,
          campusId: enr.campusId,
          feeCategoryId: 'fc-tui',
          installmentName: term.name,
          dueDate: term.due,
          originalPaise: orig,
          concessionPaise: conc,
          adjustmentPaise: 0,
          lateFeePaise: 0,
          paidPaise,
          netPaise: net,
          balancePaise: balance,
          status,
          createdAt: now,
          updatedAt: now,
        });

        if (paidPaise > 0) {
          const method = pick(rng, ['UPI', 'Bank Transfer', 'Cash', 'Card', 'Cheque'] as const);
          payments.push({
            id: `pay-${pad(receiptSeq, 5)}`,
            receiptNo: `REC-2026-${pad(receiptSeq++, 5)}`,
            studentId: enr.studentId,
            enrollmentId: enr.id,
            academicYearId: ay26.id,
            campusId: enr.campusId,
            paymentDate: tIdx === 0 ? `2026-07-${pad(randInt(rng, 2, 20), 2)}` : `2026-11-${pad(randInt(rng, 3, 28), 2)}`,
            amountPaise: paidPaise,
            method,
            referenceNo: method === 'Cash' ? undefined : `DEMO-TXN-${pad(receiptSeq * 7, 6)}`,
            accountId: method === 'Cash' ? 'acc-cash' : 'acc-bank',
            receivedBy: 'Office Accountant',
            allocations: [{ feeDemandId: demandId, amountPaise: paidPaise }],
            status: 'Completed',
            createdAt: now,
            updatedAt: now,
          });
        }
      });
    });
    await db.feeDemands.bulkAdd(feeDemands);
    await db.payments.bulkAdd(payments);

    const feeConcessions: FeeConcession[] = students.slice(0, 10).map((st, idx) => ({
      id: uid(),
      studentId: st.id,
      academicYearId: ay26.id,
      feeCategoryId: 'fc-tui',
      concessionType: pick(rng, ['Sibling Concession', 'Merit Scholarship', 'Staff Child', 'Financial Assistance']),
      amountPaise: (idx % 2 === 0 ? 2500 : 1800) * 100,
      effectiveDate: '2026-06-10',
      reason: 'Approved under institutional demonstration policy.',
      requestedBy: 'Admission Officer',
      approvedBy: idx < 7 ? 'Principal' : undefined,
      status: idx < 7 ? 'Approved' : 'Pending',
      createdAt: now,
      updatedAt: now,
    }));
    await db.feeConcessions.bulkAdd(feeConcessions);

    const refunds: Refund[] = [
      {
        id: uid(),
        refundNo: 'RFD-2026-0001',
        paymentId: payments[0].id,
        studentId: payments[0].studentId,
        amountPaise: 150000,
        reason: 'Adjustment for excess activity fee collected (Demo).',
        method: 'Bank Transfer',
        requestedBy: 'Accountant',
        status: 'Requested',
        createdAt: now,
        updatedAt: now,
      },
    ];
    await db.refunds.bulkAdd(refunds);

    const expenses: ExpenseRecord[] = [
      { id: uid(), expenseNo: 'EXP-2026-0001', date: '2026-12-05', campusId: cMain.id, category: 'Electricity', vendorName: 'TANGEDCO (Demo)', amountPaise: 6850000, paymentMethod: 'Bank Transfer', accountId: 'acc-bank', description: 'November electricity bill — Main Campus', status: 'Paid', createdAt: now, updatedAt: now },
      { id: uid(), expenseNo: 'EXP-2026-0002', date: '2026-12-08', campusId: cMain.id, category: 'Transport Fuel', vendorName: 'Salem Fuel Station (Demo)', amountPaise: 12400000, paymentMethod: 'Bank Transfer', accountId: 'acc-bank', description: 'Monthly diesel for 6 school buses', status: 'Paid', createdAt: now, updatedAt: now },
      { id: uid(), expenseNo: 'EXP-2026-0003', date: '2026-12-10', campusId: cJr.id, category: 'Stationery', vendorName: 'Kaveri Paper Mart', amountPaise: 2450000, paymentMethod: 'UPI', accountId: 'acc-petty', description: 'Exam sheets, chalks, markers & registers', status: 'Paid', createdAt: now, updatedAt: now },
      { id: uid(), expenseNo: 'EXP-2026-0004', date: '2026-12-14', campusId: cMain.id, category: 'Lab Supplies', vendorName: 'Apex Science Traders', amountPaise: 3800000, paymentMethod: 'Bank Transfer', accountId: 'acc-bank', description: 'Chemistry glassware & reagents refill', status: 'Approved', createdAt: now, updatedAt: now },
      { id: uid(), expenseNo: 'EXP-2026-0005', date: '2026-12-18', campusId: cMain.id, category: 'Vehicle Maintenance', vendorName: 'Sri Murugan Motors', amountPaise: 1950000, paymentMethod: 'Cheque', accountId: 'acc-bank', description: 'Scheduled brake & tyre servicing for Bus 03', status: 'Pending Approval', createdAt: now, updatedAt: now },
    ];
    await db.expenses.bulkAdd(expenses);

    const budgets: Budget[] = [
      { id: uid(), name: 'Academic & Labs 2026-27', academicYearId: ay26.id, campusId: cMain.id, department: 'Sciences', category: 'Lab Supplies', allocatedPaise: 50000000, spentPaise: 21500000, committedPaise: 3800000, status: 'Active', createdAt: now, updatedAt: now },
      { id: uid(), name: 'Transport Operations 2026-27', academicYearId: ay26.id, campusId: cMain.id, department: 'Transport', category: 'Transport Fuel', allocatedPaise: 180000000, spentPaise: 96000000, committedPaise: 1950000, status: 'Active', createdAt: now, updatedAt: now },
      { id: uid(), name: 'Campus Utilities 2026-27', academicYearId: ay26.id, campusId: cMain.id, department: 'Admin', category: 'Electricity', allocatedPaise: 90000000, spentPaise: 54000000, committedPaise: 0, status: 'Active', createdAt: now, updatedAt: now },
      { id: uid(), name: 'Library Acquisitions 2026-27', academicYearId: ay26.id, campusId: cMain.id, department: 'Library', category: 'Books', allocatedPaise: 30000000, spentPaise: 14800000, committedPaise: 2200000, status: 'Active', createdAt: now, updatedAt: now },
    ];
    await db.budgets.bulkAdd(budgets);

    // 16. Front Office & Admissions
    const admissionEnquiries: AdmissionEnquiry[] = [];
    const enqStatuses: AdmissionEnquiry['status'][] = ['New', 'Contacted', 'Follow-up Scheduled', 'Campus Visit Scheduled', 'Interested', 'Application Submitted', 'Converted'];
    for (let i = 1; i <= 18; i++) {
      const f = i % 2 === 0 ? pick(rng, FIRST_NAMES_FEMALE) : pick(rng, FIRST_NAMES_MALE);
      const l = pick(rng, LAST_NAMES);
      admissionEnquiries.push({
        id: `enq-${pad(i, 3)}`,
        enquiryNo: `ENQ-2026-${pad(i, 4)}`,
        enquiryDate: isoDaysOffset(-randInt(rng, 1, 25)),
        studentName: `${f} ${l}`,
        dateOfBirth: `${randInt(rng, 2012, 2022)}-0${randInt(rng, 1, 9)}-${pad(randInt(rng, 1, 28), 2)}`,
        guardianName: `${pick(rng, FIRST_NAMES_MALE)} ${l}`,
        phone: `90002-${pad(20000 + i, 5)}`,
        email: `enq${i}@example.edu`,
        campusId: i % 3 === 0 ? cJr.id : cMain.id,
        academicYearId: ay26.id,
        requestedGradeId: pick(rng, grades).id,
        previousSchool: 'St. Mary Demo School, Salem',
        source: pick(rng, ['Walk-in', 'Phone Enquiry', 'Website', 'Referral', 'School Event', 'Social Media']),
        officerName: 'Mrs. Deepika Anand',
        nextFollowUpDate: isoDaysOffset(randInt(rng, -2, 7)),
        notes: 'Interested in English medium CBSE stream and bus transport.',
        status: enqStatuses[i % enqStatuses.length],
        createdAt: now,
        updatedAt: now,
      });
    }
    await db.admissionEnquiries.bulkAdd(admissionEnquiries);

    const admissionFollowUps: AdmissionFollowUp[] = admissionEnquiries.slice(0, 10).map((e, idx) => ({
      id: uid(),
      enquiryId: e.id,
      followUpDate: isoDaysOffset(idx - 3),
      method: pick(rng, ['Phone', 'In-Person', 'Email']),
      officerName: e.officerName,
      summary: 'Shared fee structure brochure and campus tour slots.',
      outcome: idx < 5 ? 'Parent requested campus visit' : 'Awaiting document copy',
      nextFollowUpDate: isoDaysOffset(idx + 2),
      status: idx < 4 ? 'Completed' : idx < 7 ? 'Scheduled' : 'Overdue',
      createdAt: now,
      updatedAt: now,
    }));
    await db.admissionFollowUps.bulkAdd(admissionFollowUps);

    const appStatuses: AdmissionApplication['status'][] = ['Submitted', 'Under Review', 'Documents Pending', 'Test Scheduled', 'Interview Scheduled', 'Selected', 'Waitlisted', 'Admitted'];
    const admissionApplications: AdmissionApplication[] = [];
    for (let i = 1; i <= 14; i++) {
      const f = i % 2 === 0 ? pick(rng, FIRST_NAMES_FEMALE) : pick(rng, FIRST_NAMES_MALE);
      const l = pick(rng, LAST_NAMES);
      const st = appStatuses[i % appStatuses.length];
      admissionApplications.push({
        id: `app-${pad(i, 3)}`,
        applicationNo: `APP-2026-${pad(i, 4)}`,
        enquiryId: admissionEnquiries[i % admissionEnquiries.length].id,
        applicationDate: isoDaysOffset(-randInt(rng, 2, 20)),
        studentName: `${f} ${l}`,
        dateOfBirth: `${randInt(rng, 2012, 2021)}-0${randInt(rng, 1, 9)}-${pad(randInt(rng, 1, 28), 2)}`,
        gender: i % 2 === 0 ? 'Female' : 'Male',
        campusId: i % 3 === 0 ? cJr.id : cMain.id,
        academicYearId: ay26.id,
        requestedGradeId: grades[randInt(rng, 2, 12)].id,
        previousSchool: 'Cauvery Model School (Fictional)',
        guardianName: `${pick(rng, FIRST_NAMES_MALE)} ${l}`,
        relationship: 'Father',
        phone: `90003-${pad(30000 + i, 5)}`,
        email: `applicant${i}@example.edu`,
        address: `${randInt(rng, 1, 90)}, ${pick(rng, SALEM_AREAS)}, Salem`,
        transportRequired: i % 2 === 0,
        hostelRequired: i % 6 === 0,
        documentsStatus: st === 'Documents Pending' ? 'Pending' : st === 'Selected' || st === 'Admitted' ? 'Verified' : 'Partial',
        testScore: st === 'Selected' || st === 'Admitted' ? randInt(rng, 36, 49) : null,
        testMaxMarks: 50,
        interviewDate: isoDaysOffset(randInt(rng, -5, 5)),
        status: st,
        createdAt: now,
        updatedAt: now,
      });
    }
    await db.admissionApplications.bulkAdd(admissionApplications);

    await db.visitors.bulkAdd([
      { id: uid(), visitorRef: 'VIS-2026-001', campusId: cMain.id, name: 'Mr. Rajendran S.', purpose: 'Admission Enquiry', phone: '90004-11001', personToMeet: 'Admission Officer', passNumber: 'VP-101', checkInTime: '2026-12-21T09:15:00Z', status: 'Checked In', createdAt: now, updatedAt: now },
      { id: uid(), visitorRef: 'VIS-2026-002', campusId: cMain.id, name: 'Ms. Kavitha M.', purpose: 'Parent Meeting', phone: '90004-11002', personToMeet: 'Class 10-A Teacher', passNumber: 'VP-102', checkInTime: '2026-12-21T09:40:00Z', checkOutTime: '2026-12-21T10:15:00Z', status: 'Checked Out', createdAt: now, updatedAt: now },
      { id: uid(), visitorRef: 'VIS-2026-003', campusId: cJr.id, name: 'Mr. Prakash V.', purpose: 'Vendor Delivery', phone: '90004-11003', personToMeet: 'Store Manager', passNumber: 'VP-103', checkInTime: '2026-12-21T10:30:00Z', status: 'Expected', createdAt: now, updatedAt: now },
    ]);

    await db.gatePasses.bulkAdd([
      { id: uid(), passNo: 'GP-2026-001', campusId: cMain.id, studentId: students[10].id, date: '2026-12-21', requestedTime: '13:30', reason: 'Dental appointment (authorized pickup)', pickupContact: guardians[10].fullName, requestedBy: guardians[10].fullName, approvedBy: 'Vice Principal', status: 'Approved', createdAt: now, updatedAt: now },
      { id: uid(), passNo: 'GP-2026-002', campusId: cMain.id, studentId: students[22].id, date: '2026-12-21', requestedTime: '14:15', reason: 'Inter-school music rehearsal', pickupContact: 'School Music Teacher', requestedBy: 'Activity Coordinator', status: 'Requested', createdAt: now, updatedAt: now },
    ]);

    await db.supportTickets.bulkAdd([
      { id: uid(), ticketNo: 'TKT-2026-001', campusId: cMain.id, submittedBy: guardians[4].fullName, studentId: students[4].id, category: 'Transport', subject: 'Request for stop pickup time clarification', description: 'Please confirm Fairlands junction pickup timing during winter schedule.', priority: 'Medium', assignedDepartment: 'Transport', dueDate: isoDaysOffset(2), status: 'Open', createdAt: now, updatedAt: now },
      { id: uid(), ticketNo: 'TKT-2026-002', campusId: cMain.id, submittedBy: guardians[12].fullName, studentId: students[12].id, category: 'Fees', subject: 'Term II receipt name correction', description: 'Update guardian spelling on printed copy.', priority: 'Low', assignedDepartment: 'Accounts', dueDate: isoDaysOffset(4), status: 'In Progress', createdAt: now, updatedAt: now },
    ]);

    // 17. Certificates, Transfers & Alumni
    const certificates: Certificate[] = [
      { id: uid(), certificateNo: 'CERT-2026-0001', type: 'Bonafide Certificate', studentId: students[0].id, academicYearId: ay26.id, issueDate: '2026-11-12', purpose: 'Passport verification (Demo)', signatoryLabel: 'Principal', status: 'Issued', createdAt: now, updatedAt: now },
      { id: uid(), certificateNo: 'CERT-2026-0002', type: 'Study Certificate', studentId: students[5].id, academicYearId: ay26.id, issueDate: '2026-12-02', purpose: 'Scholarship application (Demo)', signatoryLabel: 'Principal', status: 'Issued', createdAt: now, updatedAt: now },
      { id: uid(), certificateNo: 'CERT-2026-0003', type: 'Attendance Certificate', studentId: students[11].id, academicYearId: ay26.id, issueDate: '2026-12-19', purpose: 'Inter-school competition', signatoryLabel: 'Vice Principal', status: 'Draft', createdAt: now, updatedAt: now },
    ];
    await db.certificates.bulkAdd(certificates);

    const transfers: StudentTransfer[] = [
      { id: uid(), studentId: students[19].id, enrollmentId: enrollments[19].id, transferType: 'Transfer Out', effectiveDate: '2026-12-30', reason: 'Family relocation to Coimbatore', destinationSchool: 'Demo Public School, Coimbatore', pendingFeesPaise: 0, pendingLibraryLoans: 0, status: 'Under Review', createdAt: now, updatedAt: now },
    ];
    await db.studentTransfers.bulkAdd(transfers);

    const alumni: AlumniRecord[] = [
      { id: uid(), alumniCode: 'ALU-2024-001', studentId: 'hist-01', fullName: 'Abinav Sundaram', graduationYear: 2024, finalClass: 'Class 12 - A', higherEducation: 'B.Tech Computer Science, Anna Univ (Demo)', achievements: 'School Topper 2024', contactEmail: 'abinav.demo@example.edu', status: 'Active', createdAt: now, updatedAt: now },
      { id: uid(), alumniCode: 'ALU-2025-002', studentId: 'hist-02', fullName: 'Nivetha Krishnan', graduationYear: 2025, finalClass: 'Class 12 - B', higherEducation: 'MBBS, Salem Medical College (Demo)', achievements: 'Science Olympiad Finalist', contactEmail: 'nivetha.demo@example.edu', status: 'Active', createdAt: now, updatedAt: now },
      { id: uid(), alumniCode: 'ALU-2025-003', studentId: 'hist-03', fullName: 'Dinesh Murugan', graduationYear: 2025, finalClass: 'Class 12 - A', higherEducation: 'B.Com (Hons), Loyola (Demo)', achievements: 'District Athletics Captain', contactEmail: 'dinesh.demo@example.edu', status: 'Active', createdAt: now, updatedAt: now },
    ];
    await db.alumni.bulkAdd(alumni);

    // 18. HR Attendance, Leaves, Payroll
    const empAtt: EmployeeAttendance[] = [];
    recentDates.slice(-5).forEach((dt) => {
      employees.forEach((emp) => {
        const status: EmployeeAttendance['status'] =
          emp.status === 'On Leave' ? 'Approved Leave' : rng() > 0.94 ? 'Late' : rng() > 0.97 ? 'Absent' : 'Present';
        empAtt.push({
          id: uid(),
          employeeId: emp.id,
          campusId: emp.campusId,
          date: dt,
          checkIn: status === 'Late' ? '08:50' : status === 'Absent' ? undefined : '08:15',
          checkOut: status === 'Absent' ? undefined : '16:00',
          status,
          createdAt: now,
          updatedAt: now,
        });
      });
    });
    await db.employeeAttendance.bulkAdd(empAtt);

    const empLeaves: EmployeeLeave[] = [
      { id: uid(), employeeId: employees[28].id, leaveType: 'Casual Leave', startDate: '2026-12-21', endDate: '2026-12-22', days: 2, reason: 'Family function in Erode', approver: 'Principal', status: 'Approved', createdAt: now, updatedAt: now },
      { id: uid(), employeeId: employees[12].id, leaveType: 'Sick Leave', startDate: '2026-12-23', endDate: '2026-12-24', days: 2, reason: 'Fever recovery', status: 'Pending', createdAt: now, updatedAt: now },
    ];
    await db.employeeLeaves.bulkAdd(empLeaves);

    // Payroll Run for November 2026
    const prEntries: PayrollEntry[] = employees.map((emp) => {
      const basic = emp.basicSalaryPaise;
      const hra = Math.round(basic * 0.25);
      const da = Math.round(basic * 0.15);
      const allow = 250000;
      const gross = basic + hra + da + allow;
      const pf = Math.round(basic * 0.12);
      const tax = basic > 4000000 ? 20000 : 15000;
      const ded = pf + tax;
      return {
        id: uid(),
        payrollRunId: 'pr-2026-11',
        periodKey: '2026-11',
        employeeId: emp.id,
        paidDays: 30,
        unpaidDays: 0,
        basicPaise: basic,
        hraPaise: hra,
        daPaise: da,
        allowancesPaise: allow,
        pfDeductionPaise: pf,
        taxDeductionPaise: tax,
        lopDeductionPaise: 0,
        grossPaise: gross,
        deductionsPaise: ded,
        netPaise: gross - ded,
        status: 'Paid',
        createdAt: now,
        updatedAt: now,
      };
    });
    const payrollRun: PayrollRun = {
      id: 'pr-2026-11',
      periodKey: '2026-11',
      monthLabel: 'November 2026',
      campusId: cMain.id,
      totalGrossPaise: prEntries.reduce((s, e) => s + e.grossPaise, 0),
      totalDeductionsPaise: prEntries.reduce((s, e) => s + e.deductionsPaise, 0),
      totalNetPaise: prEntries.reduce((s, e) => s + e.netPaise, 0),
      employeeCount: prEntries.length,
      status: 'Paid',
      createdAt: now,
      updatedAt: now,
    };
    await db.payrollRuns.add(payrollRun);
    await db.payrollEntries.bulkAdd(prEntries);

    // 19. Library (40 Book Titles, 120 Physical Copies, Loans & Reservations)
    const bookSamples = [
      ['Concepts of Physics Vol. 1', 'H.C. Verma', 'Science', 'English'],
      ['Mathematics for Class 10', 'R.D. Sharma', 'Mathematics', 'English'],
      ['Ponniyin Selvan (Part 1)', 'Kalki Krishnamurthy', 'Literature', 'Tamil'],
      ['Thirukkural Commentary', 'M. Varadarajan', 'Classical Tamil', 'Tamil'],
      ['Wings of Fire', 'A.P.J. Abdul Kalam', 'Biography', 'English'],
      ['Python Crash Course', 'Eric Matthes', 'Computer Science', 'English'],
      ['India After Gandhi', 'Ramachandra Guha', 'History', 'English'],
      ['Organic Chemistry Basics', 'Morrison & Boyd', 'Science', 'English'],
      ['Silappathikaram', 'Ilango Adigal', 'Classical Tamil', 'Tamil'],
      ['Oxford Student Atlas', 'Oxford Press', 'Reference', 'English'],
      ['Discovery of India', 'Jawaharlal Nehru', 'History', 'English'],
      ['Clean Code Principles', 'Robert C. Martin', 'Computer Science', 'English'],
    ];
    const bookTitles: BookTitle[] = [];
    const bookCopies: BookCopy[] = [];
    let copyCounter = 1;
    for (let i = 1; i <= 36; i++) {
      const sample = bookSamples[(i - 1) % bookSamples.length];
      const suffix = i > 12 ? ` — Ed. ${Math.ceil(i / 12)}` : '';
      const btId = `bk-${pad(i, 3)}`;
      const numCopies = 3;
      bookTitles.push({
        id: btId,
        isbn: `978-93-${pad(1000 + i, 4)}-${i % 9}`,
        title: `${sample[0]}${suffix}`,
        author: sample[1],
        publisher: sample[3] === 'Tamil' ? 'Kaveri Publishers' : 'Academic Press India',
        publicationYear: randInt(rng, 2018, 2025),
        language: sample[3] as BookTitle['language'],
        category: sample[2],
        shelfLocation: `Rack ${String.fromCharCode(65 + (i % 6))}-${(i % 4) + 1}`,
        totalCopies: numCopies,
        availableCopies: numCopies,
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      });
      for (let c = 0; c < numCopies; c++) {
        bookCopies.push({
          id: `bc-${pad(copyCounter, 4)}`,
          bookTitleId: btId,
          accessionNo: `LIB-${pad(copyCounter, 6)}`,
          condition: 'Good',
          pricePaise: randInt(rng, 250, 900) * 100,
          acquisitionDate: '2025-07-10',
          status: 'Available',
          createdAt: now,
          updatedAt: now,
        });
        copyCounter++;
      }
    }

    const libraryLoans: LibraryLoan[] = [];
    for (let i = 0; i < 16; i++) {
      const copy = bookCopies[i * 4];
      const title = bookTitles.find((b) => b.id === copy.bookTitleId)!;
      const stu = students[i * 5];
      const isOverdue = i < 4;
      const isReturned = i >= 12;
      if (!isReturned) {
        copy.status = 'Issued';
        title.availableCopies = Math.max(0, title.availableCopies - 1);
      }
      libraryLoans.push({
        id: uid(),
        bookCopyId: copy.id,
        bookTitleId: title.id,
        memberType: 'Student',
        memberId: stu.id,
        memberName: stu.fullName,
        issueDate: isOverdue ? isoDaysOffset(-24) : isoDaysOffset(-6),
        dueDate: isOverdue ? isoDaysOffset(-10) : isoDaysOffset(8),
        returnDate: isReturned ? isoDaysOffset(-1) : null,
        renewCount: 0,
        finePaise: isOverdue ? 5000 : 0,
        finePaid: false,
        status: isReturned ? 'Returned' : isOverdue ? 'Overdue' : 'Active',
        createdAt: now,
        updatedAt: now,
      });
    }
    await db.bookTitles.bulkAdd(bookTitles);
    await db.bookCopies.bulkAdd(bookCopies);
    await db.libraryLoans.bulkAdd(libraryLoans);

    const libraryReservations: LibraryReservation[] = [
      { id: uid(), bookTitleId: bookTitles[0].id, memberType: 'Student', memberId: students[30].id, memberName: students[30].fullName, reservationDate: isoDaysOffset(-2), expiryDate: isoDaysOffset(5), status: 'Waiting', createdAt: now, updatedAt: now },
      { id: uid(), bookTitleId: bookTitles[2].id, memberType: 'Student', memberId: students[32].id, memberName: students[32].fullName, reservationDate: isoDaysOffset(-1), expiryDate: isoDaysOffset(6), status: 'Waiting', createdAt: now, updatedAt: now },
    ];
    await db.libraryReservations.bulkAdd(libraryReservations);

    // 20. Transport
    const routeNames = [
      'Salem Town Route',
      'Fairlands Route',
      'Hasthampatti Route',
      'Omalur Route',
      'Attur Route',
      'Erode Road Route',
    ];
    const vehicles: Vehicle[] = routeNames.map((rn, idx) => ({
      id: `veh-${idx + 1}`,
      code: `BUS-0${idx + 1}`,
      registrationNo: `TN-30-DEMO-${101 + idx}`,
      vehicleType: idx < 5 ? 'Bus' : 'Mini Bus',
      makeModel: idx < 5 ? 'Ashok Leyland Sunshine' : 'Tata Starbus',
      capacity: idx < 5 ? 42 : 28,
      campusId: idx === 2 ? cJr.id : cMain.id,
      driverName: employees[45 + idx]?.fullName ?? `Driver ${idx + 1}`,
      driverPhone: `90005-5000${idx + 1}`,
      attendantName: `Attendant ${idx + 1}`,
      insuranceExpiry: isoDaysOffset(idx === 1 ? 18 : 140),
      fitnessExpiry: isoDaysOffset(idx === 3 ? 25 : 210),
      maintenanceDue: isoDaysOffset(idx === 0 ? -3 : 45),
      status: 'Assigned',
      createdAt: now,
      updatedAt: now,
    }));
    await db.vehicles.bulkAdd(vehicles);

    const transportRoutes: TransportRoute[] = routeNames.map((rn, idx) => ({
      id: `route-${idx + 1}`,
      code: `RT-0${idx + 1}`,
      name: rn,
      campusId: vehicles[idx].campusId,
      vehicleId: vehicles[idx].id,
      startTime: '07:15',
      endTime: '08:20',
      monthlyFeePaise: (1200 + idx * 150) * 100,
      stops: [
        { id: uid(), name: `${rn.split(' ')[0]} Junction`, pickupTime: '07:20', dropTime: '16:15', distanceKm: 12, landmark: 'Main Signal' },
        { id: uid(), name: `${rn.split(' ')[0]} Bus Stand`, pickupTime: '07:35', dropTime: '16:00', distanceKm: 8, landmark: 'Clock Tower' },
        { id: uid(), name: 'Five Roads Circle', pickupTime: '07:55', dropTime: '15:45', distanceKm: 4, landmark: 'Opp. Park' },
      ],
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    }));
    await db.transportRoutes.bulkAdd(transportRoutes);

    const transportAllocations: TransportAllocation[] = [];
    for (let i = 0; i < 42; i++) {
      const rt = transportRoutes[i % transportRoutes.length];
      transportAllocations.push({
        id: uid(),
        studentId: students[i * 3].id,
        enrollmentId: enrollments[i * 3].id,
        routeId: rt.id,
        stopName: rt.stops[i % rt.stops.length].name,
        serviceType: 'Both Ways',
        startDate: '2026-06-01',
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      });
    }
    await db.transportAllocations.bulkAdd(transportAllocations);

    await db.vehicleMaintenance.bulkAdd([
      { id: uid(), vehicleId: 'veh-1', maintenanceType: 'Engine & Brake Inspection', scheduledDate: isoDaysOffset(-3), odometerKm: 48200, vendorName: 'Sri Murugan Motors', estimatedCostPaise: 1450000, status: 'Overdue', createdAt: now, updatedAt: now },
      { id: uid(), vehicleId: 'veh-3', maintenanceType: 'Quarterly Tyre Alignment', scheduledDate: isoDaysOffset(14), odometerKm: 31800, vendorName: 'Salem Tyre Care', estimatedCostPaise: 650000, status: 'Scheduled', createdAt: now, updatedAt: now },
    ]);

    // 21. Hostel
    const hostels: Hostel[] = [
      { id: 'hos-boys', name: 'Kaveri Boys Residence', campusId: cMain.id, wardenName: employees[44].fullName, category: 'Boys', capacity: 60, facilities: 'Study Hall, Dining Mess, RO Water, Solar Heater', monthlyFeePaise: 650000, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'hos-girls', name: 'Vaigai Girls Residence', campusId: cMain.id, wardenName: 'Mrs. Malathi Sundaram', category: 'Girls', capacity: 60, facilities: 'Study Hall, Dining Mess, RO Water, Reading Room', monthlyFeePaise: 650000, status: 'Active', createdAt: now, updatedAt: now },
    ];
    await db.hostels.bulkAdd(hostels);

    const hostelRooms: HostelRoom[] = [];
    hostels.forEach((h, hi) => {
      for (let r = 1; r <= 6; r++) {
        hostelRooms.push({
          id: `hr-${hi}-${r}`,
          hostelId: h.id,
          floor: r <= 3 ? 'Ground Floor' : '1st Floor',
          roomNo: `${hi === 0 ? 'B' : 'G'}-${100 + r}`,
          roomType: '4-Bed',
          capacity: 4,
          occupied: r <= 2 ? 2 : 0,
          status: 'Available',
          createdAt: now,
          updatedAt: now,
        });
      }
    });
    await db.hostelRooms.bulkAdd(hostelRooms);

    const hostelAllocations: HostelAllocation[] = [];
    for (let i = 0; i < 8; i++) {
      const room = hostelRooms[i < 4 ? Math.floor(i / 2) : 6 + Math.floor((i - 4) / 2)];
      hostelAllocations.push({
        id: uid(),
        studentId: students[180 + i].id,
        enrollmentId: enrollments[180 + i].id,
        hostelId: room.hostelId,
        roomId: room.id,
        bedNo: `Bed ${(i % 2) + 1}`,
        checkInDate: '2026-06-02',
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      });
    }
    await db.hostelAllocations.bulkAdd(hostelAllocations);

    await db.hostelLeaves.bulkAdd([
      { id: uid(), studentId: students[180].id, hostelId: 'hos-boys', departureDate: isoDaysOffset(2), expectedReturn: isoDaysOffset(4), reason: 'Weekend home visit', guardianApproved: true, status: 'Approved', createdAt: now, updatedAt: now },
    ]);

    // 22. Welfare, Houses, Clubs
    await db.welfareRecords.bulkAdd([
      { id: uid(), recordType: 'Medical Visit', studentId: students[7].id, date: isoDaysOffset(-1), title: 'Minor headache observation', category: 'General', notes: 'Rested in medical room for 30 min; guardian notified.', staffName: 'School Nurse', status: 'Resolved', createdAt: now, updatedAt: now },
      { id: uid(), recordType: 'Counselling', studentId: students[16].id, date: isoDaysOffset(1), title: 'Study planning support', category: 'Academic Guidance', notes: 'Scheduled session to plan Term II revision timetable.', staffName: 'School Counsellor', status: 'Open', createdAt: now, updatedAt: now },
      { id: uid(), recordType: 'Incident', studentId: students[25].id, date: isoDaysOffset(-3), title: 'Lab equipment handling reminder', category: 'Safety', notes: 'Supportive review of beaker safety procedure with lab teacher.', staffName: 'Vice Principal', status: 'Closed', createdAt: now, updatedAt: now },
      { id: uid(), recordType: 'Achievement', studentId: students[2].id, date: isoDaysOffset(-12), title: 'District Science Quiz — 1st Place', category: 'Academic', notes: 'Represented Cauvery Valley Academy at Salem District Meet.', staffName: 'Dr. Kavya Sundaram', status: 'Verified', createdAt: now, updatedAt: now },
      { id: uid(), recordType: 'Achievement', studentId: students[14].id, date: isoDaysOffset(-8), title: 'Zonal Athletics 400m — Silver', category: 'Sports', notes: 'Secured second place in U-17 Girls category.', staffName: 'PET Coach', status: 'Verified', createdAt: now, updatedAt: now },
    ]);

    await db.schoolHouses.bulkAdd([
      { id: 'hs-1', name: 'Cauvery House', color: '#2563EB', coordinatorName: teachers[0].fullName, points: 485, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'hs-2', name: 'Vaigai House', color: '#059669', coordinatorName: teachers[3].fullName, points: 512, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'hs-3', name: 'Bhavani House', color: '#D97706', coordinatorName: teachers[6].fullName, points: 460, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'hs-4', name: 'Thamirabarani House', color: '#4338CA', coordinatorName: teachers[9].fullName, points: 498, status: 'Active', createdAt: now, updatedAt: now },
    ]);

    await db.schoolClubs.bulkAdd([
      { id: 'clb-1', name: 'Robotics & Coding Club', category: 'STEM', coordinatorName: teachers[6].fullName, meetingSchedule: 'Wed 3:45 PM', capacity: 30, memberCount: 24, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'clb-2', name: 'Tamil Literary Club (Muthamizh)', category: 'Literary', coordinatorName: teachers[1].fullName, meetingSchedule: 'Fri 3:45 PM', capacity: 35, memberCount: 28, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'clb-3', name: 'Eco & Nature Club', category: 'Environment', coordinatorName: teachers[4].fullName, meetingSchedule: 'Thu 3:45 PM', capacity: 30, memberCount: 22, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'clb-4', name: 'Music & Fine Arts Club', category: 'Cultural', coordinatorName: teachers[8].fullName, meetingSchedule: 'Tue 3:45 PM', capacity: 25, memberCount: 19, status: 'Active', createdAt: now, updatedAt: now },
    ]);

    // 23. Inventory, Suppliers, Purchase Orders, Assets
    const inventoryItems: InventoryItem[] = [
      { id: 'inv-1', code: 'INV-001', name: 'A4 Copier Paper Ream (500 sheets)', category: 'Stationery', unit: 'Ream', campusId: cMain.id, storeLocation: 'Main Store', reorderLevel: 25, unitCostPaise: 24500, availableStock: 68, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'inv-2', code: 'INV-002', name: 'Whiteboard Marker Set (Blue/Black)', category: 'Stationery', unit: 'Box', campusId: cMain.id, storeLocation: 'Main Store', reorderLevel: 15, unitCostPaise: 32000, availableStock: 9, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'inv-3', code: 'INV-003', name: 'Chemistry Glass Beaker (250 ml)', category: 'Laboratory Materials', unit: 'Piece', campusId: cMain.id, storeLocation: 'Science Lab Store', reorderLevel: 20, unitCostPaise: 14000, availableStock: 42, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'inv-4', code: 'INV-004', name: 'Football (Size 5 Match Grade)', category: 'Sports Equipment', unit: 'Piece', campusId: cMain.id, storeLocation: 'Sports Room', reorderLevel: 6, unitCostPaise: 95000, availableStock: 4, status: 'Active', createdAt: now, updatedAt: now },
      { id: 'inv-5', code: 'INV-005', name: 'Classroom Desk & Bench Unit', category: 'Furniture', unit: 'Unit', campusId: cJr.id, storeLocation: 'Junior Store', reorderLevel: 5, unitCostPaise: 420000, availableStock: 14, status: 'Active', createdAt: now, updatedAt: now },
    ];
    await db.inventoryItems.bulkAdd(inventoryItems);

    await db.stockTransactions.bulkAdd(
      inventoryItems.map((it) => ({
        id: uid(),
        itemId: it.id,
        campusId: it.campusId,
        type: 'Opening Stock' as const,
        quantity: it.availableStock,
        unitCostPaise: it.unitCostPaise,
        date: '2026-06-01',
        reference: 'OPN-2026',
        remarks: 'Initial academic year stock balance',
        createdAt: now,
        updatedAt: now,
      }))
    );

    const suppliers: Supplier[] = [
      { id: 'sup-1', code: 'SUP-001', name: 'Kaveri Paper Mart', category: 'Stationery', contactPerson: 'Mr. S. Kumar', phone: '90006-10001', email: 'sales@kaveripaper.example', address: 'Shevapet, Salem', paymentTerms: 'Net 30', status: 'Active', createdAt: now, updatedAt: now },
      { id: 'sup-2', code: 'SUP-002', name: 'Apex Science Traders', category: 'Laboratory', contactPerson: 'Ms. Priya Nair', phone: '90006-10002', email: 'orders@apexsci.example', address: 'Coimbatore Road, Erode', paymentTerms: 'Net 15', status: 'Active', createdAt: now, updatedAt: now },
    ];
    await db.suppliers.bulkAdd(suppliers);

    await db.purchaseOrders.bulkAdd([
      {
        id: 'po-1',
        poNo: 'PO-2026-0001',
        supplierId: 'sup-1',
        campusId: cMain.id,
        orderDate: isoDaysOffset(-5),
        expectedDate: isoDaysOffset(4),
        items: [{ itemId: 'inv-2', itemName: 'Whiteboard Marker Set (Blue/Black)', qty: 20, receivedQty: 0, unitPricePaise: 32000 }],
        totalPaise: 640000,
        status: 'Ordered',
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await db.assets.bulkAdd([
      { id: uid(), assetCode: 'AST-001', name: 'Smart Interactive Board 75"', category: 'AV Equipment', campusId: cMain.id, location: 'Room 109', purchaseDate: '2024-06-15', purchaseValuePaise: 14500000, warrantyExpiry: '2027-06-15', assignedTo: 'Class 10-A', condition: 'Excellent', status: 'Assigned', createdAt: now, updatedAt: now },
      { id: uid(), assetCode: 'AST-002', name: 'Desktop Workstation (i5, 16GB)', category: 'IT', campusId: cMain.id, location: 'Computer Lab I', purchaseDate: '2025-02-10', purchaseValuePaise: 5200000, warrantyExpiry: '2028-02-10', assignedTo: 'CS Department', condition: 'Good', status: 'Assigned', createdAt: now, updatedAt: now },
      { id: uid(), assetCode: 'AST-003', name: 'Digital Microscopes (Lab Set)', category: 'Laboratory', campusId: cMain.id, location: 'Biology Lab', purchaseDate: '2023-08-20', purchaseValuePaise: 3800000, assignedTo: 'Sciences', condition: 'Good', status: 'Assigned', createdAt: now, updatedAt: now },
    ]);

    // 24. Communication, Calendar, Tasks, Notifications, Audit
    await db.announcements.bulkAdd([
      { id: uid(), title: 'Term II Half-Yearly Examination Schedule Published', category: 'Examination', content: 'The timetable for Term II Half-Yearly Examinations (Jan 18 – Jan 29, 2027) is now published in the Examinations portal.', audience: 'All', publishDate: '2026-12-18', priority: 'Important', status: 'Published', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Annual Sports Day Practice Schedule', category: 'Event', content: 'House captains and selected athletes should report to the main ground at 3:30 PM on Wednesdays and Fridays.', audience: 'Students', publishDate: '2026-12-19', priority: 'Normal', status: 'Published', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Winter Holiday Notice (Dec 25 – Jan 1)', category: 'Holiday', content: 'Cauvery Valley Academy will remain closed for Winter Break from Dec 25, 2026 to Jan 1, 2027. Classes resume Jan 2.', audience: 'All', publishDate: '2026-12-20', priority: 'Important', status: 'Published', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Parent-Teacher Meeting — Term II Progress', category: 'General', content: 'PTM is scheduled for Saturday, Jan 9, 2027 from 9:00 AM to 1:00 PM at respective homerooms.', audience: 'Parents', publishDate: '2026-12-21', priority: 'Normal', status: 'Published', createdAt: now, updatedAt: now },
    ]);

    await db.communicationTemplates.bulkAdd([
      { id: uid(), name: 'Fee Due Reminder', channel: 'SMS (Simulated)', language: 'English', subject: 'Fee Reminder', body: 'Dear {{guardian_name}}, Term fee of {{fee_amount}} for {{student_name}} ({{class}}) is due on {{due_date}}. — {{school_name}}', status: 'Active', createdAt: now, updatedAt: now },
      { id: uid(), name: 'Exam Schedule Notice', channel: 'WhatsApp (Simulated)', language: 'English', subject: 'Exam Schedule', body: 'Dear Parents, {{exam_name}} for {{class}} begins on {{event_date}}. Please review hall ticket details in the portal.', status: 'Active', createdAt: now, updatedAt: now },
      { id: uid(), name: 'கட்டண நினைவூட்டல்', channel: 'SMS (Simulated)', language: 'Tamil', subject: 'கட்டண நினைவூட்டல்', body: 'அன்பான பெற்றோருக்கு, {{student_name}} அவர்களின் கட்டணம் {{fee_amount}} செலுத்த வேண்டிய தேதி {{due_date}}.', status: 'Active', createdAt: now, updatedAt: now },
    ]);

    await db.communicationLogs.bulkAdd([
      { id: uid(), recipientRef: 'Class 10-A Parents (8)', templateName: 'Exam Schedule Notice', channel: 'WhatsApp (Simulated)', renderedMessage: 'Dear Parents, Term II Half-Yearly Examination begins on 18 Jan 2027.', sentBy: 'School Administrator', status: 'Simulated', createdAt: now, updatedAt: now },
    ]);

    await db.parentMeetings.bulkAdd([
      { id: uid(), title: 'Term II Progress PTM', academicYearId: ay26.id, campusId: cMain.id, date: '2027-01-09', applicableClasses: 'Classes 6 – 12', location: 'Academic Block A', teacherName: 'All Class Teachers', slotsBooked: 42, totalSlots: 120, status: 'Scheduled', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Junior Campus Interaction Day', academicYearId: ay26.id, campusId: cJr.id, date: '2027-01-16', applicableClasses: 'Pre-KG – Class 5', location: 'Junior Block', teacherName: 'Primary Faculty', slotsBooked: 28, totalSlots: 80, status: 'Scheduled', createdAt: now, updatedAt: now },
    ]);

    await db.calendarEvents.bulkAdd([
      { id: uid(), title: 'Winter Break Begins', category: 'Holiday', startDate: '2026-12-25', endDate: '2027-01-01', allDay: true, description: 'School closed for winter vacation.', status: 'Scheduled', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Term II Parent-Teacher Meeting', category: 'Parent Meeting', campusId: cMain.id, startDate: '2027-01-09', endDate: '2027-01-09', allDay: true, status: 'Scheduled', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Term II Half-Yearly Exams', category: 'Examination', campusId: cMain.id, startDate: '2027-01-18', endDate: '2027-01-29', allDay: true, status: 'Scheduled', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Annual Sports Day', category: 'Sports Event', campusId: cMain.id, startDate: '2027-02-12', endDate: '2027-02-12', allDay: true, status: 'Scheduled', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Staff Academic Review Meeting', category: 'Staff Meeting', startDate: '2026-12-23', endDate: '2026-12-23', allDay: false, status: 'Scheduled', createdAt: now, updatedAt: now },
      { id: uid(), title: 'New Admissions Open (2027-28)', category: 'Admission Event', startDate: '2027-01-11', endDate: '2027-01-11', allDay: true, status: 'Scheduled', createdAt: now, updatedAt: now },
    ]);

    await db.tasks.bulkAdd([
      { id: uid(), title: 'Assign substitute teacher for Class 7-A (Period 4)', description: 'Mrs. Priya is on approved casual leave on Dec 21.', module: 'Timetable', relatedRef: 'SUB-002', assignedRole: 'principal', priority: 'High', dueDate: '2026-12-21', status: 'Pending', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Review pending fee concession requests (3)', description: 'Sibling and merit concessions awaiting approval.', module: 'Fees', relatedRef: 'CON-BATCH', assignedRole: 'principal', priority: 'Medium', dueDate: '2026-12-23', status: 'Pending', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Approve vehicle maintenance expense (₹19,500)', description: 'Scheduled brake & tyre service for BUS-03.', module: 'Finance', relatedRef: 'EXP-2026-0005', assignedRole: 'accountant', priority: 'High', dueDate: '2026-12-22', status: 'Pending', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Verify admission documents for APP-2026-0003', description: 'Transfer certificate and birth certificate copy pending.', module: 'Admissions', relatedRef: 'APP-2026-0003', assignedRole: 'admission_officer', priority: 'Medium', dueDate: '2026-12-24', status: 'In Progress', createdAt: now, updatedAt: now },
      { id: uid(), title: 'Approve teacher sick leave request', description: '2-day sick leave request submitted for Dec 23–24.', module: 'HR', relatedRef: 'LV-2026-002', assignedRole: 'hr_manager', priority: 'Medium', dueDate: '2026-12-22', status: 'Pending', createdAt: now, updatedAt: now },
    ]);

    await db.notifications.bulkAdd([
      { id: uid(), type: 'substitution', title: 'Substitution required', description: 'Class 7-A Period 4 (Mathematics) needs a substitute teacher today.', route: '/academics/substitutions', priority: 'warning', read: false, dedupKey: 'sub-req-2026-12-21', createdAt: now, updatedAt: now },
      { id: uid(), type: 'library', title: '4 library books overdue', description: 'Four student loans have passed their due dates. Review fines register.', route: '/library/overdue', priority: 'danger', read: false, dedupKey: 'lib-overdue-4', createdAt: now, updatedAt: now },
      { id: uid(), type: 'inventory', title: 'Low stock alert: 2 items', description: 'Whiteboard Markers and Footballs are below configured reorder levels.', route: '/inventory/items', priority: 'warning', read: false, dedupKey: 'inv-low-2', createdAt: now, updatedAt: now },
      { id: uid(), type: 'transport', title: 'BUS-01 maintenance overdue', description: 'Engine & Brake inspection was scheduled 3 days ago.', route: '/transport/maintenance', priority: 'danger', read: false, dedupKey: 'veh-maint-1', createdAt: now, updatedAt: now },
      { id: uid(), type: 'exams', title: 'Term II exam schedule live', description: 'Half-Yearly examinations start Jan 18, 2027.', route: '/examinations/schedule', priority: 'info', read: true, dedupKey: 'exm-t2-sched', createdAt: now, updatedAt: now },
    ]);

    await db.auditLogs.bulkAdd([
      { id: uid(), timestamp: now, demoUser: 'Super Administrator', role: 'super_admin', action: 'SEED_DATABASE', entityType: 'System', entityId: 'seed', summary: 'Initialized Cauvery Valley Academy deterministic demo dataset (240 students, 52 staff).', createdAt: now, updatedAt: now },
      { id: uid(), timestamp: isoDaysOffset(-2) + 'T11:20:00Z', demoUser: 'Exam Controller', role: 'exam_controller', action: 'PUBLISH_RESULTS', entityType: 'ExamGroup', entityId: 'eg-term1', referenceNo: 'EXM-2026-T1', summary: 'Published Term I Quarterly Examination results for Classes 8–12.', createdAt: now, updatedAt: now },
      { id: uid(), timestamp: isoDaysOffset(-1) + 'T15:05:00Z', demoUser: 'Accountant', role: 'accountant', action: 'APPROVE_PAYROLL', entityType: 'PayrollRun', entityId: 'pr-2026-11', referenceNo: '2026-11', summary: 'Recorded November 2026 payroll run for 52 employees.', createdAt: now, updatedAt: now },
    ]);

    const sequences: NumberSequence[] = [
      { id: 'ENQ', label: 'Admission Enquiry', prefix: 'ENQ', yearPart: true, padLength: 4, nextNumber: admissionEnquiries.length + 1 },
      { id: 'APP', label: 'Admission Application', prefix: 'APP', yearPart: true, padLength: 4, nextNumber: admissionApplications.length + 1 },
      { id: 'ADM', label: 'Student Admission No', prefix: 'ADM', yearPart: true, padLength: 4, nextNumber: students.length + 1 },
      { id: 'EMP', label: 'Employee Code', prefix: 'EMP', yearPart: false, padLength: 4, nextNumber: employees.length + 1 },
      { id: 'FD', label: 'Fee Demand', prefix: 'FD', yearPart: true, padLength: 5, nextNumber: demandSeq },
      { id: 'REC', label: 'Fee Receipt', prefix: 'REC', yearPart: true, padLength: 5, nextNumber: receiptSeq },
      { id: 'CERT', label: 'Certificate', prefix: 'CERT', yearPart: true, padLength: 4, nextNumber: 4 },
      { id: 'LIB', label: 'Library Accession', prefix: 'LIB', yearPart: false, padLength: 6, nextNumber: copyCounter },
      { id: 'PO', label: 'Purchase Order', prefix: 'PO', yearPart: true, padLength: 4, nextNumber: 2 },
      { id: 'EXP', label: 'Expense Reference', prefix: 'EXP', yearPart: true, padLength: 4, nextNumber: 6 },
      { id: 'RFD', label: 'Refund Reference', prefix: 'RFD', yearPart: true, padLength: 4, nextNumber: 2 },
    ];
    await db.numberSequences.bulkAdd(sequences);

    await db.meta.put({ key: 'seedVersion', value: SEED_VERSION });
  });

  return true;
}
