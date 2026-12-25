import { db } from './db';
import { BRAND } from '@/config/brand';
import type {
  Branch,
  AcademicSession,
  Enquiry,
  FollowUp,
  CounsellingAppointment,
  DemoSession,
  Course,
  CoursePackage,
  CourseModule,
  CourseTopic,
  TechnicalSkill,
  Student,
  CourseEnrollment,
  Batch,
  BatchMembership,
  Trainer,
  Employee,
  ComputerLab,
  ComputerAsset,
  ComputerStatus,
  LabReservation,
  WorkstationAllocation,
  SoftwareProduct,
  SoftwareLicenseRecord,
  MaintenanceTicket,
  TrainingSession,
  AttendanceRecord,
  PracticalExercise,
  ExerciseSubmission,
  LearningMaterial,
  Project,
  ProjectMilestone,
  StudentDoubt,
  Question,
  Assessment,
  AssessmentAttempt,
  Certificate,
  FeeDemand,
  Payment,
  Expense,
  PayrollRecord,
  Recruiter,
  JobOpportunity,
  InternshipRecord,
  PlacementOffer,
  CorporateClient,
  MarketingCampaign,
  InventoryItem,
  Vendor,
  PurchaseOrder,
  Announcement,
  ApprovalRequest,
  ActivityLog,
  AppSettings,
  LeadStage,
} from '@/types/models';

// Deterministic PRNG (Mulberry32)
function createRng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createRng(20261221);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
const randInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
const pad = (n: number, len = 3) => String(n).padStart(len, '0');

const FIRST_NAMES = [
  'Kavin', 'Priya', 'Arun', 'Divya', 'Surya', 'Keerthana', 'Praveen', 'Nandhini',
  'Vignesh', 'Deepika', 'Karthik', 'Shalini', 'Sanjay', 'Monika', 'Harish', 'Ananya',
  'Dinesh', 'Swathi', 'Rajesh', 'Lavanya', 'Manoj', 'Bhuvana', 'Gokul', 'Sangeetha',
  'Nithin', 'Janani', 'Ashwin', 'Pavithra', 'Balaji', 'Revathi', 'Saravanan', 'Hemalatha',
  'Raghav', 'Vidhya', 'Kishore', 'Aishwarya', 'Tamil', 'Suganya', 'Madhan', 'Abinaya',
];

const LAST_NAMES = [
  'Murugan', 'Sundaram', 'Krishnan', 'Ramasamy', 'Natarajan', 'Subramanian',
  'Palani', 'Selvam', 'Velu', 'Arumugam', 'Senthil', 'Govindan', 'Mani',
  'Kannan', 'Prakash', 'Kumar', 'Balan', 'Venkat', 'Rajan', 'Muthu',
];

const DISTRICTS = ['Salem', 'Erode', 'Coimbatore', 'Namakkal', 'Tiruppur', 'Dharmapuri', 'Karur'];
const QUALIFICATIONS = ['B.Sc CS', 'BCA', 'B.E CSE', 'B.Tech IT', 'B.Com CA', 'MCA', 'Diploma CS', '12th Std', 'MBA'];
const LEAD_SOURCES = [
  'Walk-in', 'Website', 'Phone', 'Facebook campaign', 'Instagram campaign',
  'Google campaign', 'Student referral', 'Alumni referral', 'College outreach', 'Workshop',
];
const LEAD_STAGES: LeadStage[] = [
  'New Enquiry', 'Contacted', 'Counselling Scheduled', 'Counselling Completed',
  'Demo Scheduled', 'Demo Attended', 'Course Recommended', 'Interested',
  'Fee Discussion', 'Admission Pending', 'Admission Confirmed', 'Follow-up Later', 'Lost Lead',
];

const COURSE_CATALOG_DEF: Array<{
  code: string;
  name: string;
  category: string;
  diff: 'Beginner' | 'Intermediate' | 'Advanced';
  months: number;
  theory: number;
  practical: number;
  project: number;
  fee: number;
  sw: string[];
}> = [
  { code: 'BSC-01', name: 'Computer Fundamentals', category: 'Basic Computer Education', diff: 'Beginner', months: 2, theory: 20, practical: 30, project: 5, fee: 4500, sw: ['LibreOffice', 'Web Browser'] },
  { code: 'BSC-02', name: 'MS Office Suite', category: 'Basic Computer Education', diff: 'Beginner', months: 2, theory: 20, practical: 40, project: 10, fee: 6500, sw: ['LibreOffice', 'Spreadsheet Suite'] },
  { code: 'BSC-03', name: 'Advanced Excel & Analytics', category: 'Basic Computer Education', diff: 'Intermediate', months: 2, theory: 18, practical: 42, project: 12, fee: 8500, sw: ['Spreadsheet Suite'] },
  { code: 'BSC-04', name: 'DCA (Diploma in Computer Applications)', category: 'Basic Computer Education', diff: 'Beginner', months: 6, theory: 60, practical: 100, project: 20, fee: 14500, sw: ['LibreOffice', 'Tally Practice', 'VS Code'] },
  { code: 'BSC-05', name: 'ADCA (Advanced Diploma)', category: 'Basic Computer Education', diff: 'Intermediate', months: 12, theory: 110, practical: 180, project: 40, fee: 24000, sw: ['LibreOffice', 'VS Code', 'Python', 'Tally Practice'] },
  { code: 'BSC-06', name: 'DTP & Office Automation', category: 'Basic Computer Education', diff: 'Beginner', months: 3, theory: 25, practical: 55, project: 15, fee: 9500, sw: ['LibreOffice', 'Vector Graphics Editor'] },
  { code: 'ACC-01', name: 'Computerized Accounting', category: 'Accounting', diff: 'Beginner', months: 3, theory: 30, practical: 50, project: 10, fee: 11000, sw: ['Tally Practice', 'Spreadsheet Suite'] },
  { code: 'ACC-02', name: 'Tally Accounting Essentials', category: 'Accounting', diff: 'Intermediate', months: 3, theory: 24, practical: 56, project: 12, fee: 12000, sw: ['Tally Practice'] },
  { code: 'PRG-01', name: 'C Programming Mastery', category: 'Programming', diff: 'Beginner', months: 2, theory: 25, practical: 45, project: 10, fee: 7500, sw: ['VS Code', 'GCC Compiler'] },
  { code: 'PRG-02', name: 'C++ & OOP Foundations', category: 'Programming', diff: 'Intermediate', months: 3, theory: 30, practical: 50, project: 15, fee: 9500, sw: ['VS Code', 'G++ Compiler'] },
  { code: 'PRG-03', name: 'Core Java Programming', category: 'Programming', diff: 'Intermediate', months: 4, theory: 40, practical: 70, project: 20, fee: 15500, sw: ['JDK', 'VS Code', 'Git'] },
  { code: 'PRG-04', name: 'Python Programming', category: 'Programming', diff: 'Beginner', months: 3, theory: 30, practical: 60, project: 20, fee: 14000, sw: ['Python', 'VS Code', 'Git'] },
  { code: 'PRG-05', name: 'JavaScript & Modern ES6+', category: 'Programming', diff: 'Intermediate', months: 3, theory: 28, practical: 62, project: 20, fee: 13500, sw: ['VS Code', 'Node.js', 'Git'] },
  { code: 'PRG-06', name: 'SQL & Database Management', category: 'Programming', diff: 'Beginner', months: 2, theory: 22, practical: 48, project: 10, fee: 9500, sw: ['SQL Practice Tool', 'VS Code'] },
  { code: 'PRG-07', name: 'Data Structures & Algorithms', category: 'Programming', diff: 'Advanced', months: 4, theory: 45, practical: 75, project: 20, fee: 18500, sw: ['VS Code', 'Python', 'G++ Compiler'] },
  { code: 'WEB-01', name: 'HTML5, CSS3 & Responsive Web', category: 'Web and Software Development', diff: 'Beginner', months: 2, theory: 20, practical: 50, project: 15, fee: 10500, sw: ['VS Code', 'Git', 'Web Browser'] },
  { code: 'WEB-02', name: 'React Frontend Development', category: 'Web and Software Development', diff: 'Intermediate', months: 4, theory: 35, practical: 85, project: 30, fee: 21000, sw: ['VS Code', 'Node.js', 'Git'] },
  { code: 'WEB-03', name: 'Full Stack Web Development', category: 'Web and Software Development', diff: 'Advanced', months: 6, theory: 60, practical: 140, project: 50, fee: 36000, sw: ['VS Code', 'Node.js', 'Git', 'SQL Practice Tool'] },
  { code: 'WEB-04', name: 'Software Testing & QA', category: 'Web and Software Development', diff: 'Intermediate', months: 3, theory: 30, practical: 50, project: 20, fee: 15000, sw: ['VS Code', 'Web Browser', 'Git'] },
  { code: 'AID-01', name: 'AI Fundamentals', category: 'Artificial Intelligence and Data', diff: 'Beginner', months: 3, theory: 30, practical: 40, project: 15, fee: 16500, sw: ['Python', 'VS Code'] },
  { code: 'AID-02', name: 'Machine Learning Engineering', category: 'Artificial Intelligence and Data', diff: 'Advanced', months: 5, theory: 50, practical: 90, project: 35, fee: 32000, sw: ['Python', 'VS Code', 'Git'] },
  { code: 'AID-03', name: 'Data Science with Python', category: 'Artificial Intelligence and Data', diff: 'Intermediate', months: 5, theory: 45, practical: 95, project: 35, fee: 29500, sw: ['Python', 'SQL Practice Tool', 'VS Code'] },
  { code: 'AID-04', name: 'Power BI & Data Visualization', category: 'Artificial Intelligence and Data', diff: 'Intermediate', months: 2, theory: 18, practical: 42, project: 15, fee: 13000, sw: ['BI Desktop Tool', 'Spreadsheet Suite'] },
  { code: 'DES-01', name: 'Graphic Design Studio', category: 'Design and Creative Media', diff: 'Beginner', months: 4, theory: 30, practical: 80, project: 25, fee: 18500, sw: ['Image Editor', 'Vector Graphics Editor'] },
  { code: 'DES-02', name: 'UI/UX Product Design', category: 'Design and Creative Media', diff: 'Intermediate', months: 4, theory: 35, practical: 75, project: 30, fee: 22500, sw: ['UI Prototyping Tool', 'Web Browser'] },
  { code: 'DES-03', name: 'Video Editing & Motion Graphics', category: 'Design and Creative Media', diff: 'Intermediate', months: 4, theory: 28, practical: 82, project: 30, fee: 24500, sw: ['Video Editor', 'Audio Editor'] },
  { code: 'DES-04', name: 'CAD Drafting Fundamentals', category: 'Design and Creative Media', diff: 'Beginner', months: 3, theory: 25, practical: 65, project: 20, fee: 16000, sw: ['CAD Practice Tool'] },
  { code: 'INF-01', name: 'Computer Hardware & Maintenance', category: 'IT Infrastructure', diff: 'Beginner', months: 3, theory: 30, practical: 60, project: 10, fee: 13500, sw: ['OS Diagnostic Utilities'] },
  { code: 'INF-02', name: 'Networking & Linux Fundamentals', category: 'IT Infrastructure', diff: 'Intermediate', months: 4, theory: 40, practical: 70, project: 20, fee: 19500, sw: ['Network Simulator', 'Linux VM'] },
  { code: 'DIG-01', name: 'Digital Marketing & SEO', category: 'Digital Business', diff: 'Beginner', months: 3, theory: 35, practical: 45, project: 20, fee: 14500, sw: ['Web Browser', 'Spreadsheet Suite'] },
];

const LAB_TYPES = [
  'General Computer Lab',
  'Programming Lab',
  'Web Development Lab',
  'AI and Data Science Lab',
  'Design and Multimedia Lab',
  'Hardware and Networking Lab',
] as const;

const DAYS_AGO = (n: number) => {
  const d = new Date('2026-12-21T09:00:00Z');
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};

const DAYS_AHEAD = (n: number) => DAYS_AGO(-n);

const meta = (by = 'System Seed', at = '2026-12-01T09:00:00Z') => ({
  createdAt: at,
  updatedAt: at,
  createdBy: by,
  updatedBy: by,
});

export async function initializeDatabase(forceReset = false): Promise<boolean> {
  if (!forceReset) {
    const count = await db.branches.count();
    if (count > 0) return false;
  }

  if (forceReset) {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        await table.clear();
      }
    });
  }

  // 1. Branches (3)
  const branches: Branch[] = [
    {
      id: 'BR-SLM',
      code: 'SLM',
      name: 'Salem Head Office',
      city: 'Salem',
      district: 'Salem',
      address: '42 Five Roads Technology Arcade, Salem - 636004, Tamil Nadu',
      phone: '+91 427 000 0101',
      managerName: 'Karthikeyan Muthu',
      openingDate: '2019-06-15',
      operatingHours: '08:30 AM – 08:30 PM',
      classroomCount: 6,
      labCount: 4,
      status: 'Active',
      ...meta(),
    },
    {
      id: 'BR-ERD',
      code: 'ERD',
      name: 'Erode Central Campus',
      city: 'Erode',
      district: 'Erode',
      address: '118 Perundurai Road Tech Plaza, Erode - 638011, Tamil Nadu',
      phone: '+91 424 000 0202',
      managerName: 'Senthil Kumar R',
      openingDate: '2021-04-01',
      operatingHours: '09:00 AM – 08:00 PM',
      classroomCount: 5,
      labCount: 4,
      status: 'Active',
      ...meta(),
    },
    {
      id: 'BR-CBE',
      code: 'CBE',
      name: 'Coimbatore Innovation Hub',
      city: 'Coimbatore',
      district: 'Coimbatore',
      address: '215 Avinashi Road Knowledge Park, Coimbatore - 641018, Tamil Nadu',
      phone: '+91 422 000 0303',
      managerName: 'Priyadharshini S',
      openingDate: '2023-01-12',
      operatingHours: '08:30 AM – 09:00 PM',
      classroomCount: 6,
      labCount: 4,
      status: 'Active',
      ...meta(),
    },
  ];

  const academicSessions: AcademicSession[] = [
    {
      id: 'SES-2026-27',
      name: '2026–2027',
      startDate: '2026-04-01',
      endDate: '2027-03-31',
      isCurrent: true,
      status: 'Active',
      ...meta(),
    },
    {
      id: 'SES-2025-26',
      name: '2025–2026',
      startDate: '2025-04-01',
      endDate: '2026-03-31',
      isCurrent: false,
      status: 'Closed',
      ...meta(),
    },
  ];

  // 2. Courses (30), Packages (15), Modules (120), Topics (300), Skills (60 core + mapped)
  const courses: Course[] = COURSE_CATALOG_DEF.map((c, idx) => ({
    id: `CRS-${pad(idx + 1)}`,
    code: c.code,
    name: c.name,
    category: c.category,
    description: `Hands-on industry-oriented training in ${c.name} combining structured theory sessions, guided computer lab practicals, and capstone project deliverables.`,
    difficulty: c.diff,
    duration: c.months,
    durationUnit: 'Months',
    theoryHours: c.theory,
    practicalHours: c.practical,
    projectHours: c.project,
    requiredSoftware: c.sw,
    minComputerSpec: c.category.includes('AI') || c.category.includes('Design')
      ? 'Core i7 / Ryzen 7, 16 GB RAM, 512 GB NVMe SSD'
      : 'Core i5 / Ryzen 5, 8 GB RAM, 256 GB SSD',
    prerequisites: c.diff === 'Beginner' ? ['Basic computer literacy'] : ['Foundational programming or domain basics'],
    objectives: [
      `Master core concepts of ${c.name}`,
      'Complete guided practical exercises in lab environment',
      'Build and present a evaluated project deliverable',
    ],
    standardFeePaise: c.fee * 100,
    version: 'v2.1',
    applicableBranchIds: ['BR-SLM', 'BR-ERD', 'BR-CBE'],
    status: 'Active',
    ...meta(),
  }));

  const packageDefs = [
    ['Python + SQL + Data Analytics', ['CRS-012', 'CRS-014', 'CRS-022'], 38000],
    ['HTML + CSS + JavaScript + React', ['CRS-016', 'CRS-013', 'CRS-017'], 36000],
    ['Computer Fundamentals + Office Automation', ['CRS-001', 'CRS-002', 'CRS-006'], 16500],
    ['Advanced Excel + Data Visualization', ['CRS-003', 'CRS-023'], 18000],
    ['Graphic Design + Video Editing', ['CRS-024', 'CRS-026'], 36000],
    ['Hardware + Networking Combo', ['CRS-028', 'CRS-029'], 28500],
    ['AI Fundamentals + Python + ML', ['CRS-020', 'CRS-012', 'CRS-021'], 52000],
    ['Full Stack Career Track', ['CRS-016', 'CRS-013', 'CRS-018'], 48000],
    ['Accounting & Excel Pro', ['CRS-007', 'CRS-008', 'CRS-003'], 24500],
    ['Java + DSA Placement Track', ['CRS-011', 'CRS-015'], 29500],
    ['UI/UX + Frontend Starter', ['CRS-025', 'CRS-016'], 29000],
    ['C + C++ Programming Bundle', ['CRS-009', 'CRS-010'], 14500],
    ['Web Dev + Testing QA Pack', ['CRS-018', 'CRS-019'], 44000],
    ['Digital Marketing + Design Pack', ['CRS-030', 'CRS-024'], 29000],
    ['ADCA + Tally Executive Pack', ['CRS-005', 'CRS-008'], 31500],
  ] as const;

  const coursePackages: CoursePackage[] = packageDefs.map(([name, cids, fee], idx) => ({
    id: `PKG-${pad(idx + 1)}`,
    code: `PKG-${pad(idx + 1, 2)}`,
    name,
    courseIds: [...cids],
    theoryHours: 60 + idx * 4,
    practicalHours: 120 + idx * 8,
    projectHours: 35,
    durationMonths: 4 + (idx % 5),
    packageFeePaise: fee * 100,
    studyMaterialsIncluded: true,
    status: 'Active',
    ...meta(),
  }));

  const courseModules: CourseModule[] = [];
  const courseTopics: CourseTopic[] = [];
  let modIdx = 1;
  let topIdx = 1;
  for (const crs of courses) {
    for (let m = 1; m <= 4; m++) {
      const mId = `MOD-${pad(modIdx)}`;
      courseModules.push({
        id: mId,
        code: `${crs.code}-M${m}`,
        courseId: crs.id,
        name: `Module ${m}: ${['Foundations & Setup', 'Core Concepts & Tools', 'Applied Lab Practice', 'Project & Assessment'][m - 1]}`,
        description: `Structured module covering ${crs.name} unit ${m} objectives.`,
        theoryHours: Math.round(crs.theoryHours / 4),
        practicalHours: Math.round(crs.practicalHours / 4),
        learningOutcomes: `Demonstrate working proficiency in module ${m} deliverables.`,
        displayOrder: m,
        prerequisiteModuleIds: m > 1 ? [`MOD-${pad(modIdx - 1)}`] : [],
        ...meta(),
      });
      const topicsCount = m <= 2 ? 3 : 2;
      for (let t = 1; t <= topicsCount; t++) {
        courseTopics.push({
          id: `TOP-${pad(topIdx, 4)}`,
          moduleId: mId,
          courseId: crs.id,
          name: `${crs.name.split(' ')[0]} Unit ${m}.${t} — Practical Topic`,
          difficulty: crs.difficulty,
          plannedMinutes: 60 + t * 15,
          objective: `Understand and apply ${crs.name} topic ${m}.${t} in lab exercises.`,
          requiredSoftware: crs.requiredSoftware[0],
          ...meta(),
        });
        topIdx++;
      }
      modIdx++;
    }
  }

  const skillCategories = [
    'Programming', 'Web Development', 'Database', 'Office Productivity',
    'Accounting Applications', 'Graphic Design', 'Video Editing', 'Hardware',
    'Networking', 'Data Analytics', 'Artificial Intelligence', 'Professional Skills',
  ];
  const technicalSkills: TechnicalSkill[] = Array.from({ length: 120 }, (_, i) => {
    const crs = courses[i % courses.length];
    return {
      id: `SKL-${pad(i + 1)}`,
      code: `SK-${pad(i + 1, 3)}`,
      name: `${crs.name.split(' ')[0]} Competency #${Math.floor(i / courses.length) + 1} (${skillCategories[i % skillCategories.length]})`,
      category: skillCategories[i % skillCategories.length],
      description: `Assessed technical skill mapped to ${crs.name}.`,
      expectedCompetency: (['Foundation', 'Developing', 'Proficient', 'Advanced'] as const)[i % 4],
      courseIds: [crs.id],
      ...meta(),
    };
  });

  // 3. Trainers (35) & Staff (25)
  const trainers: Trainer[] = Array.from({ length: 35 }, (_, i) => {
    const fn = FIRST_NAMES[i % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 3) % LAST_NAMES.length];
    const br = branches[i % branches.length];
    const specCourse = courses[i % courses.length];
    return {
      id: `TRN-${pad(i + 1)}`,
      trainerId: `POEAGE-T${pad(i + 1)}`,
      name: `${fn} ${ln}`,
      qualification: i % 3 === 0 ? 'M.E CSE' : i % 3 === 1 ? 'MCA' : 'B.Tech IT',
      experienceYears: randInt(2, 14),
      specialization: specCourse.category,
      skills: [specCourse.name, ...specCourse.requiredSoftware].slice(0, 3),
      branchId: br.id,
      employmentType: i % 5 === 0 ? 'Part-Time' : i % 9 === 0 ? 'Visiting' : 'Full-Time',
      joiningDate: DAYS_AGO(randInt(180, 1400)),
      email: `trainer${i + 1}@poeagetechacademy.example`,
      phone: `+91 90000 ${pad(10000 + i, 5)}`,
      salaryType: i % 4 === 0 ? 'Hourly' : 'Monthly Fixed',
      baseSalaryPaise: randInt(28000, 65000) * 100,
      hourlyRatePaise: randInt(450, 950) * 100,
      status: i === 33 ? 'On Leave' : 'Active',
      ...meta(),
    };
  });

  const staffRoles = ['Admission Counsellor', 'Receptionist', 'Accountant', 'Lab Administrator', 'IT Support Technician', 'Placement Officer', 'HR Executive', 'Inventory Manager'];
  const employees: Employee[] = Array.from({ length: 25 }, (_, i) => {
    const fn = FIRST_NAMES[(i + 11) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i + 7) % LAST_NAMES.length];
    const role = staffRoles[i % staffRoles.length];
    return {
      id: `EMP-${pad(i + 1)}`,
      employeeId: `POEAGE-E${pad(i + 1)}`,
      name: `${fn} ${ln}`,
      role,
      department: role.includes('Lab') || role.includes('IT') ? 'Infrastructure' : role.includes('Account') ? 'Finance' : 'Operations',
      branchId: branches[i % branches.length].id,
      joiningDate: DAYS_AGO(randInt(120, 1200)),
      phone: `+91 90001 ${pad(20000 + i, 5)}`,
      email: `staff${i + 1}@poeagetechacademy.example`,
      baseSalaryPaise: randInt(18000, 48000) * 100,
      status: 'Active',
      ...meta(),
    };
  });

  // 4. Computer Labs (12) & Computer Assets / Workstations (180)
  const labs: ComputerLab[] = [];
  const computers: ComputerAsset[] = [];
  let labCounter = 1;
  let pcCounter = 1;
  for (const br of branches) {
    for (let l = 0; l < 4; l++) {
      const labType = LAB_TYPES[(labCounter - 1) % LAB_TYPES.length];
      const labId = `LAB-${br.code}-${pad(l + 1, 2)}`;
      labs.push({
        id: labId,
        code: `${br.code}-L${l + 1}`,
        name: `${labType} ${l + 1}`,
        branchId: br.id,
        building: 'Main Tech Block',
        floor: `${(l % 3) + 1}st Floor`,
        roomNo: `${(l % 3) + 1}0${l + 1}`,
        labType,
        totalSeats: 15,
        rows: 3,
        cols: 5,
        powerBackup: 'Online UPS (15 kVA)',
        networkType: 'Gigabit LAN + Managed Wi-Fi',
        labAdminName: employees[(labCounter - 1) % employees.length].name,
        operatingHours: '08:30 AM – 08:30 PM',
        status: l === 3 && br.id === 'BR-ERD' ? 'Under Maintenance' : 'Available',
        ...meta(),
      });

      for (let s = 0; s < 15; s++) {
        const row = Math.floor(s / 5) + 1;
        const col = (s % 5) + 1;
        const statusRoll = rng();
        let status: ComputerStatus = 'Available';
        let condition: ComputerAsset['condition'] = 'Good';
        if (statusRoll > 0.94) {
          status = 'Under Maintenance';
          condition = 'Requires Maintenance';
        } else if (statusRoll > 0.90) {
          status = 'Faulty';
          condition = 'Requires Maintenance';
        } else if (statusRoll > 0.72) {
          status = 'Allocated';
          condition = 'Excellent';
        } else if (statusRoll > 0.56) {
          status = 'Reserved';
          condition = 'Good';
        } else if (statusRoll < 0.02) {
          status = 'Out of Service';
          condition = 'Unusable';
        }
        const isHighSpec = labType.includes('AI') || labType.includes('Design');
        computers.push({
          id: `PC-${pad(pcCounter, 3)}`,
          assetId: `AST-${br.code}-${pad(pcCounter, 4)}`,
          code: `${br.code}-L${l + 1}-WS${pad(s + 1, 2)}`,
          name: `Workstation ${pad(s + 1, 2)}`,
          labId,
          branchId: br.id,
          workstationNo: `WS-${pad(s + 1, 2)}`,
          row,
          col,
          manufacturer: pick(['Dell', 'HP', 'Lenovo', 'Acer']),
          model: isHighSpec ? 'Precision 3660 / Z2' : 'OptiPlex 7010 / ProDesk',
          processor: isHighSpec ? 'Intel Core i7-13700' : 'Intel Core i5-12400',
          ramGB: isHighSpec ? 32 : 16,
          storageType: 'NVMe SSD',
          storageGB: isHighSpec ? 1024 : 512,
          graphics: isHighSpec ? 'RTX 4060 8GB' : 'Integrated UHD',
          os: s % 5 === 0 && labType.includes('Programming') ? 'Ubuntu Linux 24.04 LTS' : 'Windows 11 Pro (Licensed)',
          serialNo: `DEMO-SN-${br.code}-${pad(pcCounter, 5)}`,
          purchaseDate: DAYS_AGO(randInt(150, 900)),
          purchaseCostPaise: (isHighSpec ? 92000 : 54000) * 100,
          warrantyExpiry: DAYS_AHEAD(randInt(-30, 720)),
          lastServiceDate: DAYS_AGO(randInt(15, 180)),
          condition,
          status,
          ...meta(),
        });
        pcCounter++;
      }
      labCounter++;
    }
  }

  // 5. Software Products (25) & Licenses (20)
  const swNames = [
    ['Visual Studio Code', 'Microsoft', '1.95', 'IDE / Editor', 'Open-source', 4],
    ['Python', 'Python Software Foundation', '3.12', 'Runtime', 'Open-source', 4],
    ['Node.js', 'OpenJS Foundation', '22 LTS', 'Runtime', 'Open-source', 4],
    ['Git', 'Git SCM', '2.47', 'Version Control', 'Open-source', 2],
    ['OpenJDK', 'Eclipse Adoptium', '21 LTS', 'Runtime', 'Open-source', 8],
    ['LibreOffice', 'The Document Foundation', '24.8', 'Office Suite', 'Open-source', 4],
    ['SQL Practice Engine', 'Community Edition', '16.x', 'Database', 'Open-source', 4],
    ['GCC / G++ Compiler', 'GNU Project', '14.x', 'Compiler', 'Open-source', 2],
    ['Creative Image Studio', 'Vendor Ref A', '2025 Ref', 'Graphic Design', 'Subscription', 16],
    ['Vector Graphics Editor', 'Vendor Ref A', '2025 Ref', 'Graphic Design', 'Subscription', 16],
    ['Video Editing Suite', 'Vendor Ref B', '2025 Ref', 'Multimedia', 'Subscription', 32],
    ['CAD Drafting Tool', 'Vendor Ref C', '2025 Ref', 'Engineering CAD', 'Educational', 16],
    ['Accounting Practice Suite', 'Vendor Ref D', 'Prime Ref', 'Accounting', 'Educational', 8],
    ['BI Analytics Desktop', 'Vendor Ref E', '2025 Ref', 'Analytics', 'Educational', 16],
    ['Network Simulator', 'Vendor Ref F', '8.2 Ref', 'Networking', 'Educational', 8],
    ['Linux Virtualization Tool', 'Open Source Ref', '7.1', 'Virtualization', 'Open-source', 16],
    ['UI Prototyping App', 'Vendor Ref G', 'Web Ref', 'UI/UX', 'Subscription', 8],
    ['Office Spreadsheet Pro', 'Vendor Ref E', '2024 Ref', 'Office Suite', 'Subscription', 8],
    ['Audio Editing Studio', 'Open Source Ref', '3.6', 'Multimedia', 'Open-source', 4],
    ['API Testing Client', 'Vendor Ref H', '11.x', 'Testing', 'Subscription', 8],
  ] as const;

  const softwareProducts: SoftwareProduct[] = swNames.map(([name, pub, ver, cat, lic, ram], i) => ({
    id: `SW-${pad(i + 1)}`,
    softwareCode: `SWC-${pad(i + 1, 2)}`,
    name,
    publisher: pub,
    versionRef: ver,
    category: cat,
    licenseModel: lic,
    minRamGB: ram,
    applicableCourseIds: [courses[i % courses.length].id, courses[(i + 5) % courses.length].id],
    installedCount: randInt(25, 165),
    renewalDate: lic === 'Subscription' || lic === 'Educational' ? DAYS_AHEAD(randInt(10, 300)) : undefined,
    status: i % 8 === 0 ? 'Update Required' : 'Active',
    ...meta(),
  }));

  const softwareLicenses: SoftwareLicenseRecord[] = softwareProducts.map((sw, i) => {
    const purchased = sw.licenseModel === 'Open-source' ? 180 : randInt(20, 60);
    const allocated = sw.licenseModel === 'Open-source' ? sw.installedCount : Math.min(purchased + (i === 8 ? 3 : -2), purchased + 5);
    const daysToRenew = randInt(-10, 240);
    return {
      id: `LIC-${pad(i + 1)}`,
      softwareId: sw.id,
      softwareName: sw.name,
      licenseType: sw.licenseModel === 'Open-source' ? 'Open-source reference' : sw.licenseModel === 'Educational' ? 'Educational license' : 'Subscription',
      supplier: sw.licenseModel === 'Open-source' ? 'Open-Source Community' : pick(['TamilNadu Tech Distributors', 'Apex Software Resellers', 'SouthIndia EdTech Supply']),
      purchaseRef: `DEMO-PO-LIC-${pad(i + 1, 3)}`,
      purchasedSeats: purchased,
      allocatedSeats: Math.max(5, allocated),
      purchaseDate: DAYS_AGO(randInt(90, 400)),
      renewalDate: DAYS_AHEAD(daysToRenew),
      costPaise: sw.licenseModel === 'Open-source' ? 0 : randInt(15000, 120000) * 100,
      responsibleStaff: employees[i % employees.length].name,
      status: allocated > purchased ? 'Over-Allocated' : daysToRenew < 0 ? 'Expired' : daysToRenew <= 30 ? 'Expiring Soon' : 'Active',
      ...meta(),
    };
  });

  // 6. Batches (45)
  const batchTypes: Batch['batchType'][] = ['Morning', 'Afternoon', 'Evening', 'Weekend', 'Fast Track', 'Regular', 'Hybrid'];
  const batches: Batch[] = Array.from({ length: 45 }, (_, i) => {
    const crs = courses[i % courses.length];
    const br = branches[i % branches.length];
    const brLabs = labs.filter((l) => l.branchId === br.id);
    const trn = trainers[i % trainers.length];
    const bType = batchTypes[i % batchTypes.length];
    const status: Batch['status'] = i < 28 ? 'Active' : i < 36 ? 'Upcoming' : i < 42 ? 'Completed' : 'Open for Admission';
    return {
      id: `BAT-${pad(i + 1)}`,
      code: `${br.code}-${crs.code}-${pad(i + 1, 2)}`,
      name: `${crs.name.split(' ')[0]} ${bType} Batch ${pad(i + 1, 2)}`,
      courseId: crs.id,
      branchId: br.id,
      startDate: status === 'Upcoming' ? DAYS_AHEAD(randInt(5, 45)) : DAYS_AGO(randInt(15, 160)),
      endDate: status === 'Completed' ? DAYS_AGO(randInt(2, 30)) : DAYS_AHEAD(randInt(20, 150)),
      maxStudents: 15,
      trainerId: trn.id,
      labId: brLabs[i % brLabs.length].id,
      classroom: `Room ${101 + (i % 5)}`,
      batchType: bType,
      theorySchedule: bType === 'Morning' ? 'Mon/Wed/Fri 09:00–10:30' : bType === 'Evening' ? 'Mon/Wed/Fri 18:00–19:30' : 'Tue/Thu/Sat 14:00–15:30',
      practicalSchedule: bType === 'Morning' ? 'Tue/Thu 09:00–11:00' : bType === 'Evening' ? 'Tue/Thu 18:00–20:00' : 'Mon/Wed/Fri 14:00–16:00',
      status,
      ...meta(),
    };
  });

  // 7. Students (600) & Enrollments (800) & Batch Memberships
  const students: Student[] = Array.from({ length: 600 }, (_, i) => {
    const fn = FIRST_NAMES[i % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 7 + Math.floor(i / 40)) % LAST_NAMES.length];
    const br = branches[i % branches.length];
    const acadRoll = rng();
    const academicStatus: Student['academicStatus'] =
      acadRoll > 0.85 ? 'Course Completed' : acadRoll > 0.78 ? 'Alumni' : acadRoll > 0.74 ? 'On Hold' : 'Active';
    const careerStatus: Student['careerStatus'] =
      academicStatus === 'Alumni' ? 'Placed' : acadRoll > 0.68 ? 'Interviewing' : acadRoll > 0.55 ? 'Job Seeking' : 'Not Registered';
    return {
      id: `STU-${pad(i + 1, 4)}`,
      studentId: `POEAGE-26-${br.code}-${pad(i + 1, 4)}`,
      admissionNo: `ADM-26-${pad(i + 1, 4)}`,
      admissionDate: DAYS_AGO(randInt(10, 320)),
      name: `${fn} ${ln}`,
      dob: `${randInt(1998, 2007)}-${pad(randInt(1, 12), 2)}-${pad(randInt(1, 28), 2)}`,
      email: `student${i + 1}@demo.poeagetechacademy.example`,
      mobile: `+91 98400 ${pad(10000 + i, 5)}`,
      address: `${randInt(10, 240)} Gandhi Nagar, ${pick(DISTRICTS)}`,
      district: pick(DISTRICTS),
      state: 'Tamil Nadu',
      qualification: pick(QUALIFICATIONS),
      occupation: i % 3 === 0 ? 'College Student' : i % 3 === 1 ? 'Graduate Job Seeker' : 'Working Professional',
      guardianName: `${pick(FIRST_NAMES)} ${ln}`,
      guardianPhone: `+91 94430 ${pad(10000 + i, 5)}`,
      branchId: br.id,
      existingSkills: i % 2 === 0 ? ['Basic Computer', 'MS Office'] : ['HTML', 'Python Basics'],
      counsellorId: employees[i % 6].id,
      academicStatus,
      careerStatus,
      ...meta(),
    };
  });

  const enrollments: CourseEnrollment[] = [];
  const batchMemberships: BatchMembership[] = [];
  const feeDemands: FeeDemand[] = [];
  const payments: Payment[] = [];
  let enrCounter = 1;
  let demCounter = 1;
  let payCounter = 1;

  for (let i = 0; i < 600; i++) {
    const stu = students[i];
    const numEnr = i < 200 ? 2 : 1; // 800 total enrollments
    for (let e = 0; e < numEnr; e++) {
      const crsIdx = (i + e * 7) % courses.length;
      const crs = courses[crsIdx];
      const brBatches = batches.filter((b) => b.branchId === stu.branchId);
      const batch = brBatches[(i + e) % brBatches.length];
      const gross = crs.standardFeePaise;
      const discount = e === 1 || rng() > 0.8 ? Math.round(gross * 0.1) : 0;
      const scholarship = rng() > 0.92 ? Math.round(gross * 0.05) : 0;
      const net = gross - discount - scholarship;
      const enrId = `ENR-${pad(enrCounter, 4)}`;
      const enrStatus: CourseEnrollment['status'] =
        stu.academicStatus === 'Course Completed' || stu.academicStatus === 'Alumni'
          ? 'Completed'
          : stu.academicStatus === 'On Hold'
          ? 'On Hold'
          : 'Active';

      enrollments.push({
        id: enrId,
        studentId: stu.id,
        courseId: crs.id,
        courseVersion: crs.version,
        branchId: stu.branchId,
        batchId: batch.id,
        trainingMode: pick(['Classroom', 'Practical Lab', 'Hybrid', 'Online']),
        startDate: stu.admissionDate,
        expectedEndDate: DAYS_AHEAD(randInt(15, 150)),
        grossFeePaise: gross,
        discountPaise: discount,
        scholarshipPaise: scholarship,
        netFeePaise: net,
        theoryProgressPct: enrStatus === 'Completed' ? 100 : randInt(15, 92),
        practicalHoursVerified: enrStatus === 'Completed' ? crs.practicalHours : randInt(4, Math.max(6, crs.practicalHours - 4)),
        status: enrStatus,
        ...meta(),
      });

      batchMemberships.push({
        id: `BM-${pad(enrCounter, 4)}`,
        batchId: batch.id,
        enrollmentId: enrId,
        studentId: stu.id,
        joinedDate: stu.admissionDate,
        status: enrStatus === 'Completed' ? 'Completed' : 'Active',
        ...meta(),
      });

      // Generate 2 installments per enrollment (1,600 fee demands)
      const inst1Net = Math.round(net * 0.6);
      const inst2Net = net - inst1Net;
      const paidRoll = rng();
      const inst1Paid = paidRoll > 0.12 ? inst1Net : Math.round(inst1Net * 0.5);
      const inst2Paid = paidRoll > 0.55 ? inst2Net : paidRoll > 0.35 ? Math.round(inst2Net * 0.5) : 0;

      const d1Id = `DEM-${pad(demCounter, 5)}`;
      feeDemands.push({
        id: d1Id,
        demandNo: `INV-26-${pad(demCounter, 5)}`,
        studentId: stu.id,
        enrollmentId: enrId,
        branchId: stu.branchId,
        category: 'Course Tuition Fee',
        description: `${crs.name} — Installment 1`,
        dueDate: stu.admissionDate,
        grossAmountPaise: Math.round(gross * 0.6),
        discountPaise: Math.round(discount * 0.6),
        scholarshipPaise: Math.round(scholarship * 0.6),
        netAmountPaise: inst1Net,
        paidAmountPaise: inst1Paid,
        balancePaise: inst1Net - inst1Paid,
        status: inst1Paid >= inst1Net ? 'Paid' : inst1Paid > 0 ? 'Partially Paid' : 'Overdue',
        ...meta(),
      });
      demCounter++;

      const d2Id = `DEM-${pad(demCounter, 5)}`;
      const d2Due = DAYS_AHEAD(randInt(-25, 45));
      feeDemands.push({
        id: d2Id,
        demandNo: `INV-26-${pad(demCounter, 5)}`,
        studentId: stu.id,
        enrollmentId: enrId,
        branchId: stu.branchId,
        category: 'Course Tuition Fee',
        description: `${crs.name} — Installment 2`,
        dueDate: d2Due,
        grossAmountPaise: gross - Math.round(gross * 0.6),
        discountPaise: discount - Math.round(discount * 0.6),
        scholarshipPaise: scholarship - Math.round(scholarship * 0.6),
        netAmountPaise: inst2Net,
        paidAmountPaise: inst2Paid,
        balancePaise: inst2Net - inst2Paid,
        status:
          inst2Paid >= inst2Net
            ? 'Paid'
            : inst2Paid > 0
            ? 'Partially Paid'
            : d2Due < DAYS_AGO(0)
            ? 'Overdue'
            : 'Upcoming',
        ...meta(),
      });
      demCounter++;

      if (inst1Paid > 0) {
        payments.push({
          id: `PAY-${pad(payCounter, 5)}`,
          receiptNo: `RCP-26-${pad(payCounter, 5)}`,
          studentId: stu.id,
          enrollmentId: enrId,
          demandId: d1Id,
          branchId: stu.branchId,
          paymentDate: stu.admissionDate,
          amountPaise: inst1Paid,
          method: pick(['UPI Reference', 'Cash', 'Bank Transfer', 'Card Reference']),
          reference: `DEMO-TXN-${pad(payCounter, 6)}`,
          collectedBy: employees[payCounter % 6].name,
          status: 'Completed',
          ...meta(),
        });
        payCounter++;
      }
      if (inst2Paid > 0 && payCounter <= 1400) {
        payments.push({
          id: `PAY-${pad(payCounter, 5)}`,
          receiptNo: `RCP-26-${pad(payCounter, 5)}`,
          studentId: stu.id,
          enrollmentId: enrId,
          demandId: d2Id,
          branchId: stu.branchId,
          paymentDate: DAYS_AGO(randInt(1, 90)),
          amountPaise: inst2Paid,
          method: pick(['UPI Reference', 'Bank Transfer', 'Cash', 'Cheque']),
          reference: `DEMO-TXN-${pad(payCounter, 6)}`,
          collectedBy: employees[payCounter % 6].name,
          status: 'Completed',
          ...meta(),
        });
        payCounter++;
      }

      enrCounter++;
    }
  }

  // 8. Enquiries (300), Follow-ups (400), Counselling (60), Demo Sessions (20)
  const enquiries: Enquiry[] = Array.from({ length: 300 }, (_, i) => {
    const fn = FIRST_NAMES[(i + 5) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i + 3) % LAST_NAMES.length];
    const br = branches[i % branches.length];
    const stage = i < 75 ? 'Admission Confirmed' : LEAD_STAGES[i % LEAD_STAGES.length];
    return {
      id: `ENQ-${pad(i + 1, 4)}`,
      enquiryNo: `ENQ-26-${pad(i + 1, 4)}`,
      date: DAYS_AGO(randInt(1, 140)),
      studentName: `${fn} ${ln}`,
      mobile: `+91 97890 ${pad(30000 + i, 5)}`,
      email: `lead${i + 1}@demo.poeagetechacademy.example`,
      qualification: pick(QUALIFICATIONS),
      occupation: i % 2 === 0 ? 'Student' : 'Fresher',
      previousKnowledge: i % 3 === 0 ? 'None' : 'Basic MS Office',
      interestedCourseId: courses[i % courses.length].id,
      careerObjective: pick(['Software Development', 'Data Analytics', 'Web Design', 'Accounting Career', 'IT Support']),
      preferredMode: pick(['Classroom', 'Practical Lab', 'Hybrid', 'Online']),
      preferredTiming: pick(['Morning', 'Afternoon', 'Evening', 'Weekend']),
      branchId: br.id,
      leadSource: pick(LEAD_SOURCES),
      assignedCounsellorId: employees[i % 6].id,
      followUpDate: DAYS_AHEAD(randInt(-5, 14)),
      priority: pick(['High', 'Medium', 'Low']),
      status: stage,
      lostReason: stage === 'Lost Lead' ? pick(['Timing mismatch', 'Fee budget', 'Joined elsewhere', 'Postponed plan']) : undefined,
      linkedStudentId: stage === 'Admission Confirmed' ? students[i % students.length].id : undefined,
      notes: 'Interested in practical lab hands-on training and placement guidance.',
      ...meta(),
    };
  });

  const followUps: FollowUp[] = Array.from({ length: 400 }, (_, i) => ({
    id: `FU-${pad(i + 1, 4)}`,
    enquiryId: enquiries[i % enquiries.length].id,
    counsellorId: employees[i % 6].id,
    date: DAYS_AGO(randInt(0, 60)),
    channel: pick(['Phone', 'Walk-in', 'Simulated WhatsApp', 'Simulated Email']),
    summary: pick([
      'Discussed course curriculum and practical lab hours.',
      'Shared installment fee plan details.',
      'Invited for upcoming weekend demo session.',
      'Requested callback after college semester exams.',
    ]),
    nextFollowUpDate: DAYS_AHEAD(randInt(1, 10)),
    outcome: pick(['Interested', 'Demo Booked', 'Fee Discussion', 'Callback Requested']),
    ...meta(),
  }));

  const counselling: CounsellingAppointment[] = Array.from({ length: 50 }, (_, i) => {
    const enq = enquiries[i % enquiries.length];
    return {
      id: `CNS-${pad(i + 1, 3)}`,
      enquiryId: enq.id,
      studentName: enq.studentName,
      qualification: enq.qualification,
      existingSkills: enq.previousKnowledge,
      careerInterest: enq.careerObjective,
      recommendedCourseId: enq.interestedCourseId,
      recommendedPath: 'Foundation → Practical Lab → Capstone Project → Career Prep',
      counsellorId: enq.assignedCounsellorId,
      appointmentDate: DAYS_AHEAD(randInt(-10, 12)),
      proposedFeePaise: courses[i % courses.length].standardFeePaise,
      outcome: pick(['Scheduled', 'Completed', 'Admitted', 'Follow-up Required']),
      ...meta(),
    };
  });

  const demoSessions: DemoSession[] = Array.from({ length: 18 }, (_, i) => ({
    id: `DMO-${pad(i + 1, 3)}`,
    courseId: courses[i % courses.length].id,
    trainerId: trainers[i % trainers.length].id,
    branchId: branches[i % branches.length].id,
    labId: labs[i % labs.length].id,
    date: DAYS_AHEAD(randInt(-8, 15)),
    startTime: i % 2 === 0 ? '10:30' : '16:00',
    durationMinutes: 60,
    availableSeats: 15,
    registeredEnquiryIds: [enquiries[i * 2].id, enquiries[i * 2 + 1].id],
    topic: `Live Hands-on Intro to ${courses[i % courses.length].name}`,
    status: i < 6 ? 'Completed' : 'Scheduled',
    ...meta(),
  }));

  // 9. Maintenance Tickets (80)
  const maintCats = ['Startup issue', 'Display issue', 'Keyboard or mouse', 'Storage problem', 'Network connectivity', 'Software issue', 'OS issue', 'Power supply'];
  const maintenanceTickets: MaintenanceTicket[] = Array.from({ length: 80 }, (_, i) => {
    const pc = computers[(i * 2) % computers.length];
    const resolved = i < 48;
    return {
      id: `MNT-${pad(i + 1, 4)}`,
      ticketNo: `TCK-26-${pad(i + 1, 4)}`,
      computerAssetId: pc.id,
      labId: pc.labId,
      branchId: pc.branchId,
      reportedBy: trainers[i % trainers.length].name,
      reportDate: DAYS_AGO(randInt(0, 75)),
      category: pick(maintCats),
      description: `Recorded issue on ${pc.code}: requires technician inspection and diagnostic verification.`,
      priority: pick(['Critical', 'High', 'Medium', 'Low']),
      assignedTechnician: employees[(i % 4) + 4].name,
      expectedResolutionDate: DAYS_AHEAD(randInt(-5, 10)),
      resolution: resolved ? 'Replaced defective component and verified startup & lab software readiness.' : undefined,
      partsUsed: resolved && i % 3 === 0 ? 'RAM Module / HDMI Cable' : undefined,
      costPaise: resolved ? randInt(350, 4500) * 100 : 0,
      status: resolved ? pick(['Resolved', 'Verified', 'Closed']) : pick(['Reported', 'Assigned', 'Diagnosing', 'Under Repair', 'Awaiting Parts']),
      ...meta(),
    };
  });

  // 10. Lab Reservations (180) & Workstation Allocations (240)
  const labReservations: LabReservation[] = Array.from({ length: 180 }, (_, i) => {
    const lab = labs[i % labs.length];
    const brBatches = batches.filter((b) => b.branchId === lab.branchId);
    const batch = brBatches[i % brBatches.length];
    return {
      id: `RES-${pad(i + 1, 4)}`,
      reservationNo: `LR-26-${pad(i + 1, 4)}`,
      labId: lab.id,
      branchId: lab.branchId,
      courseId: batch.courseId,
      batchId: batch.id,
      trainerId: batch.trainerId,
      requiredWorkstations: randInt(8, 15),
      date: i < 12 ? DAYS_AGO(0) : DAYS_AHEAD(randInt(-15, 20)),
      startTime: pick(['09:00', '11:00', '14:00', '16:30', '18:00']),
      endTime: pick(['10:30', '12:30', '16:00', '18:00', '19:30']),
      purpose: pick(['Regular practical class', 'Coding practice', 'Practical examination', 'Project work', 'Workshop']),
      approvalStatus: i % 10 === 0 ? 'Pending' : 'Approved',
      ...meta(),
    };
  });

  const workstationAllocations: WorkstationAllocation[] = Array.from({ length: 240 }, (_, i) => {
    const pc = computers[i % computers.length];
    const stu = students[i % students.length];
    return {
      id: `WSA-${pad(i + 1, 4)}`,
      studentId: stu.id,
      labId: pc.labId,
      computerAssetId: pc.id,
      workstationNo: pc.workstationNo,
      date: i < 40 ? DAYS_AGO(0) : DAYS_AGO(randInt(1, 25)),
      startTime: pick(['09:00', '11:00', '14:00', '18:00']),
      endTime: pick(['11:00', '13:00', '16:00', '20:00']),
      allocationType: pick(['Scheduled practical session', 'Individual practice', 'Project work', 'Examination']),
      status: i < 40 ? 'Allocated' : 'Released',
      ...meta(),
    };
  });

  // 11. Training Sessions (220) & Attendance Records (1,500)
  const trainingSessions: TrainingSession[] = Array.from({ length: 220 }, (_, i) => {
    const batch = batches[i % batches.length];
    const isToday = i < 16;
    const isPractical = i % 2 === 0;
    const done = !isToday && i >= 30;
    return {
      id: `TSN-${pad(i + 1, 4)}`,
      sessionNo: `SES-${pad(i + 1, 4)}`,
      batchId: batch.id,
      courseId: batch.courseId,
      branchId: batch.branchId,
      moduleName: `Module ${(i % 4) + 1}`,
      topicName: `${courses.find((c) => c.id === batch.courseId)?.name ?? 'Tech'} — ${isPractical ? 'Guided Lab Exercise' : 'Theory Session'}`,
      trainerId: batch.trainerId,
      sessionType: isPractical ? 'Practical' : 'Theory',
      date: isToday ? DAYS_AGO(0) : done ? DAYS_AGO(randInt(1, 45)) : DAYS_AHEAD(randInt(1, 14)),
      startTime: i % 3 === 0 ? '09:30' : i % 3 === 1 ? '14:00' : '18:00',
      endTime: i % 3 === 0 ? '11:00' : i % 3 === 1 ? '16:00' : '19:30',
      plannedHours: isPractical ? 2 : 1.5,
      deliveredHours: done ? (isPractical ? 2 : 1.5) : 0,
      labId: isPractical ? batch.labId : undefined,
      classroom: isPractical ? undefined : batch.classroom,
      status: done ? 'Completed' : isToday ? 'Scheduled' : 'Scheduled',
      ...meta(),
    };
  });

  const attendance: AttendanceRecord[] = [];
  let attCounter = 1;
  for (let i = 0; i < 120; i++) {
    const ses = trainingSessions[i];
    const members = batchMemberships.filter((bm) => bm.batchId === ses.batchId).slice(0, 12);
    for (const bm of members) {
      const roll = rng();
      const status: AttendanceRecord['status'] = roll > 0.14 ? 'Present' : roll > 0.08 ? 'Late' : roll > 0.04 ? 'Approved Leave' : 'Absent';
      attendance.push({
        id: `ATT-${pad(attCounter, 5)}`,
        sessionId: ses.id,
        batchId: ses.batchId,
        studentId: bm.studentId,
        date: ses.date,
        sessionType: ses.sessionType === 'Practical' ? 'Practical' : 'Theory',
        status,
        verifiedMinutes: status === 'Present' ? (ses.sessionType === 'Practical' ? 120 : 90) : status === 'Late' ? 75 : 0,
        ...meta(),
      });
      attCounter++;
    }
  }

  // 12. Practical Exercises (36) & Submissions (120) & Learning Materials (40)
  const exercises: PracticalExercise[] = [
    {
      id: 'EXR-001',
      exerciseCode: 'EX-WEB-01',
      title: 'Responsive Student Profile Card',
      courseId: 'CRS-016',
      moduleName: 'Module 1: Foundations',
      skillId: 'SKL-001',
      difficulty: 'Beginner',
      language: 'html',
      instructions: 'Create a responsive HTML & CSS card displaying a student name, course badge, and practical hours bar. Preview renders inside a tightly sandboxed iframe.',
      starterCode: `<!doctype html>
<html>
<head>
  <style>
    body { font-family: system-ui, sans-serif; background: #f3f6fa; padding: 24px; }
    .card { max-width: 340px; background: #fff; border-radius: 12px; padding: 20px; border: 1px solid #dce5ee; box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
    .badge { display: inline-block; background: #dbeafe; color: #1d4ed8; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; }
    .bar { height: 8px; background: #e2e8f0; border-radius: 999px; overflow: hidden; margin-top: 8px; }
    .fill { height: 100%; width: 78%; background: #0891b2; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">Full Stack Web</span>
    <h2 style="margin:12px 0 4px;color:#16243a;">Kavin Prakash M</h2>
    <p style="margin:0;color:#64748b;font-size:14px;">Practical Hours: 47 / 60 hrs</p>
    <div class="bar"><div class="fill"></div></div>
  </div>
</body>
</html>`,
      expectedOutput: 'Clean card layout with rounded borders, course badge, and progress bar.',
      estimatedMinutes: 45,
      maxMarks: 25,
      status: 'Active',
      ...meta(),
    },
    {
      id: 'EXR-002',
      exerciseCode: 'EX-JS-01',
      title: 'Attendance Percentage Calculator (JS)',
      courseId: 'CRS-013',
      moduleName: 'Module 2: Core Concepts',
      difficulty: 'Beginner',
      language: 'javascript',
      instructions: 'Write a JavaScript function that calculates attendance percentage safely handling zero eligible sessions (return "N/A").',
      starterCode: `function calculateAttendance(present, total) {\n  if (!total || total <= 0) return 'N/A';\n  return ((present / total) * 100).toFixed(1) + '%';\n}\n\nconsole.log(calculateAttendance(18, 20));`,
      expectedOutput: 'Returns "90.0%" for (18, 20) and "N/A" for (0, 0).',
      estimatedMinutes: 30,
      maxMarks: 20,
      status: 'Active',
      ...meta(),
    },
    {
      id: 'EXR-003',
      exerciseCode: 'EX-PY-01',
      title: 'Python Fee Installment Splitter',
      courseId: 'CRS-012',
      moduleName: 'Module 2: Core Concepts',
      difficulty: 'Intermediate',
      language: 'python',
      instructions: 'Editor & submission mode: Write a Python function to split net fee (in paise) into N equal installments, placing rounding remainder in the final installment.',
      starterCode: `def split_installments(net_paise: int, count: int) -> list[int]:\n    base = net_paise // count\n    remainder = net_paise - (base * count)\n    plan = [base] * count\n    plan[-1] += remainder\n    return plan\n\nprint(split_installments(100000, 3))`,
      expectedOutput: '[33333, 33333, 33334] — submitted for trainer evaluation.',
      estimatedMinutes: 40,
      maxMarks: 25,
      status: 'Active',
      ...meta(),
    },
    {
      id: 'EXR-004',
      exerciseCode: 'EX-SQL-01',
      title: 'SQL Batch Occupancy Summary Query',
      courseId: 'CRS-014',
      moduleName: 'Module 3: Applied Lab Practice',
      difficulty: 'Intermediate',
      language: 'sql',
      instructions: 'Editor & submission mode: Write a SQL query joining batches and batch_memberships to list active student counts per batch.',
      starterCode: `SELECT b.code, b.name, COUNT(bm.id) AS active_students\nFROM batches b\nLEFT JOIN batch_memberships bm\n  ON b.id = bm.batch_id AND bm.status = 'Active'\nGROUP BY b.code, b.name\nORDER BY active_students DESC;`,
      expectedOutput: 'Result set ordered by active_students descending.',
      estimatedMinutes: 35,
      maxMarks: 25,
      status: 'Active',
      ...meta(),
    },
    ...Array.from({ length: 32 }, (_, i) => {
      const langs: PracticalExercise['language'][] = ['html', 'javascript', 'python', 'sql', 'c', 'cpp', 'java', 'css'];
      const lang = langs[i % langs.length];
      const crs = courses[i % courses.length];
      return {
        id: `EXR-${pad(i + 5, 3)}`,
        exerciseCode: `EX-${crs.code}-${pad(i + 1, 2)}`,
        title: `${crs.name.split(' ')[0]} Lab Exercise #${i + 1}`,
        courseId: crs.id,
        moduleName: `Module ${(i % 4) + 1}`,
        difficulty: crs.difficulty,
        language: lang,
        instructions: `Complete the guided ${lang.toUpperCase()} practical task for ${crs.name}. Save drafts locally and submit for trainer rubric evaluation.`,
        starterCode: `// ${crs.name} — Starter Template (${lang.toUpperCase()})\n// Complete the task and click Submit for Trainer Review.\n`,
        expectedOutput: `Clean, well-structured ${lang.toUpperCase()} solution meeting all rubric criteria.`,
        estimatedMinutes: 45,
        maxMarks: 25,
        status: 'Active' as const,
        ...meta(),
      };
    }),
  ];

  const exerciseSubmissions: ExerciseSubmission[] = Array.from({ length: 120 }, (_, i) => {
    const ex = exercises[i % exercises.length];
    const stu = students[i % students.length];
    const evaluated = i < 70;
    return {
      id: `SUB-${pad(i + 1, 4)}`,
      exerciseId: ex.id,
      studentId: stu.id,
      code: ex.starterCode,
      submittedDate: DAYS_AGO(randInt(1, 30)),
      attemptNo: 1,
      awardedMarks: evaluated ? randInt(14, ex.maxMarks) : undefined,
      feedback: evaluated ? 'Good structure and practical understanding. Keep improving documentation.' : undefined,
      evaluatedBy: evaluated ? trainers[i % trainers.length].name : undefined,
      status: evaluated ? 'Evaluated' : i < 100 ? 'Submitted' : 'Under Review',
      ...meta(),
    };
  });

  const learningMaterials: LearningMaterial[] = Array.from({ length: 40 }, (_, i) => ({
    id: `MAT-${pad(i + 1, 3)}`,
    title: `${courses[i % courses.length].name} — ${['Quick Reference Guide', 'Lab Workbook', 'Recorded Walkthrough', 'Cheat Sheet'][i % 4]}`,
    description: 'Curated local learning asset mapped to curriculum modules.',
    courseId: courses[i % courses.length].id,
    moduleName: `Module ${(i % 4) + 1}`,
    resourceType: (['PDF Notes', 'Worksheet', 'Video Lesson', 'Code Reference'] as const)[i % 4],
    publishDate: DAYS_AGO(randInt(5, 120)),
    durationOrPages: i % 2 === 0 ? `${randInt(12, 48)} pages` : `${randInt(18, 65)} mins`,
    status: 'Published',
    ...meta(),
  }));

  // 13. Projects (40) & Milestones (120) & Doubts (30)
  const projTitles = [
    'Expense Tracker', 'Student Attendance Dashboard', 'Library Catalogue',
    'Personal Portfolio', 'Local Inventory Tracker', 'Data Visualization Dashboard',
    'Business Landing Exercise', 'Resume Builder', 'Local Task Manager', 'Clinic Queue Register',
  ];
  const projects: Project[] = Array.from({ length: 40 }, (_, i) => {
    const crs = courses[i % courses.length];
    const br = branches[i % branches.length];
    const status: Project['status'] = i < 14 ? 'Evaluated' : i < 24 ? 'Submitted' : i < 34 ? 'In Progress' : 'Planned';
    return {
      id: `PRJ-${pad(i + 1, 3)}`,
      projectCode: `PRJ-26-${pad(i + 1, 3)}`,
      title: `${projTitles[i % projTitles.length]} (${crs.code})`,
      description: `Applied capstone deliverable demonstrating practical skills from ${crs.name}.`,
      courseId: crs.id,
      branchId: br.id,
      category: (['Individual Mini Project', 'Team Mini Project', 'Major Course Project', 'Capstone Project'] as const)[i % 4],
      studentIds: [students[i * 2].id, ...(i % 2 === 0 ? [students[i * 2 + 1].id] : [])],
      mentorTrainerId: trainers[i % trainers.length].id,
      technologies: crs.requiredSoftware.slice(0, 3),
      startDate: DAYS_AGO(randInt(15, 90)),
      endDate: DAYS_AHEAD(randInt(-10, 45)),
      maxMarks: 100,
      awardedMarks: status === 'Evaluated' ? randInt(68, 96) : undefined,
      feedback: status === 'Evaluated' ? 'Strong UI quality, functional workflow, and clean code structure.' : undefined,
      status,
      ...meta(),
    };
  });

  const projectMilestones: ProjectMilestone[] = projects.flatMap((p, idx) =>
    ['Requirement & Wireframe', 'Core Implementation', 'Testing & Documentation'].map((mTitle, m) => ({
      id: `MS-${pad(idx * 3 + m + 1, 4)}`,
      projectId: p.id,
      title: mTitle,
      dueDate: DAYS_AHEAD(m * 12 - 10),
      deliverable: `${mTitle} artifact & mentor review sign-off`,
      status: p.status === 'Evaluated' || m === 0 ? 'Completed' : m === 1 ? 'In Progress' : 'Planned',
      ...meta(),
    }))
  );

  const doubts: StudentDoubt[] = Array.from({ length: 30 }, (_, i) => ({
    id: `DBT-${pad(i + 1, 3)}`,
    studentId: students[i].id,
    courseId: courses[i % courses.length].id,
    topic: `Module ${(i % 4) + 1} Practice`,
    question: pick([
      'How do I prevent duplicate form submissions in React state?',
      'Why is my SQL LEFT JOIN returning extra rows?',
      'What is the difference between pass-by-value and pass-by-reference in C++?',
      'How should I structure responsive CSS Grid columns for mobile?',
    ]),
    assignedTrainerId: trainers[i % trainers.length].id,
    priority: pick(['High', 'Medium', 'Low']),
    status: i < 14 ? 'Resolved' : i < 22 ? 'Answered' : 'Open',
    answer: i < 22 ? 'Reviewed in lab session — check key uniqueness and normalize foreign key joins.' : undefined,
    ...meta(),
  }));

  // 14. Questions (60), Assessments (24), Attempts (90)
  const questions: Question[] = Array.from({ length: 60 }, (_, i) => {
    const crs = courses[i % courses.length];
    return {
      id: `QST-${pad(i + 1, 3)}`,
      questionCode: `Q-${pad(i + 1, 4)}`,
      courseId: crs.id,
      moduleName: `Module ${(i % 4) + 1}`,
      type: i % 4 === 0 ? 'True/False' : 'MCQ',
      difficulty: (['Easy', 'Medium', 'Hard'] as const)[i % 3],
      content: i % 4 === 0
        ? `[${crs.code}] Practical hours must be verified by a trainer before counting toward completion.`
        : `[${crs.code}] Which practice best improves maintainability in ${crs.name} projects?`,
      options: i % 4 === 0
        ? ['True', 'False']
        : ['Modular code structure', 'Hardcoding all values', 'Skipping validation', 'Ignoring error states'],
      correctAnswer: i % 4 === 0 ? 'True' : 'Modular code structure',
      explanation: 'Clear modular separation and verified evidence ensure reliable outcomes.',
      marks: 2,
      negativeMarks: 0.5,
      status: 'Approved',
      ...meta(),
    };
  });

  const assessments: Assessment[] = Array.from({ length: 24 }, (_, i) => {
    const batch = batches[i % batches.length];
    const qSlice = questions.slice((i * 2) % 45, ((i * 2) % 45) + 10).map((q) => q.id);
    return {
      id: `ASM-${pad(i + 1, 3)}`,
      examCode: `EXM-26-${pad(i + 1, 3)}`,
      title: `${courses.find((c) => c.id === batch.courseId)?.name ?? 'Course'} ${i % 3 === 0 ? 'Practical' : 'Theory'} Exam`,
      courseId: batch.courseId,
      batchId: batch.id,
      branchId: batch.branchId,
      examType: i % 3 === 0 ? 'Practical' : 'Theory',
      date: i < 12 ? DAYS_AGO(randInt(2, 40)) : DAYS_AHEAD(randInt(2, 25)),
      durationMinutes: 45,
      maxMarks: 20,
      passMarks: 8,
      questionIds: qSlice,
      negativeMarking: i % 4 === 0,
      labId: i % 3 === 0 ? batch.labId : undefined,
      status: i < 10 ? 'Published' : i < 14 ? 'Completed' : 'Scheduled',
      ...meta(),
    };
  });

  const assessmentAttempts: AssessmentAttempt[] = Array.from({ length: 90 }, (_, i) => {
    const asm = assessments[i % 12];
    const stu = students[i % students.length];
    const score = randInt(7, 20);
    return {
      id: `ATP-${pad(i + 1, 4)}`,
      assessmentId: asm.id,
      studentId: stu.id,
      startedAt: DAYS_AGO(randInt(2, 35)),
      deadlineAt: DAYS_AGO(randInt(2, 35)),
      submittedAt: DAYS_AGO(randInt(2, 35)),
      responses: {},
      score,
      maxMarks: asm.maxMarks,
      percentage: Number(((score / asm.maxMarks) * 100).toFixed(1)),
      passed: score >= asm.passMarks,
      published: asm.status === 'Published',
      status: 'Evaluated',
      ...meta(),
    };
  });

  // 15. Certificates (150)
  const certificates: Certificate[] = Array.from({ length: 150 }, (_, i) => {
    const enr = enrollments[i % enrollments.length];
    return {
      id: `CRT-${pad(i + 1, 4)}`,
      certificateNo: `POEAGE-CERT-26-${pad(i + 1, 5)}`,
      studentId: enr.studentId,
      enrollmentId: enr.id,
      courseId: enr.courseId,
      branchId: enr.branchId,
      type: pick(['Course Completion', 'Practical Training', 'Project Completion']),
      completionDate: DAYS_AGO(randInt(5, 90)),
      issueDate: DAYS_AGO(randInt(1, 60)),
      approverName: 'Aravindhan Sundaram',
      grade: pick(['A+', 'A', 'B+', 'B']),
      status: i < 125 ? 'Issued' : 'Pending Approval',
      ...meta(),
    };
  });

  // 16. Expenses (120) & Payroll (60)
  const expCats = ['Trainer salary', 'Computer purchases', 'Hardware repairs', 'Software license renewals', 'Internet', 'Electricity', 'UPS maintenance', 'Rent', 'Marketing', 'Study materials'];
  const expenses: Expense[] = Array.from({ length: 120 }, (_, i) => ({
    id: `EXP-${pad(i + 1, 4)}`,
    voucherNo: `VCH-26-${pad(i + 1, 4)}`,
    branchId: branches[i % branches.length].id,
    date: DAYS_AGO(randInt(1, 160)),
    category: pick(expCats),
    vendor: pick(['TamilNadu Power Utility', 'Salem Fiber Broadband', 'Apex Hardware Supply', 'Metro Office Properties', 'PrintPro Study Materials']),
    description: 'Operational branch expenditure (DEMO record).',
    amountPaise: randInt(2500, 68000) * 100,
    paymentMethod: pick(['Bank Transfer', 'UPI Reference', 'Cheque', 'Cash']),
    status: i % 10 === 0 ? 'Pending' : 'Approved',
    ...meta(),
  }));

  const payroll: PayrollRecord[] = [
    ...trainers.slice(0, 35).map((t, i) => {
      const hourly = t.salaryType === 'Hourly' ? t.hourlyRatePaise * randInt(40, 85) : 0;
      const base = t.salaryType === 'Hourly' ? 0 : t.baseSalaryPaise;
      const allow = 250000;
      const ded = 120000;
      return {
        id: `PRL-T-${pad(i + 1, 3)}`,
        employeeId: t.id,
        employeeName: t.name,
        employeeType: 'Trainer' as const,
        branchId: t.branchId,
        month: '2026-11',
        baseSalaryPaise: base,
        hourlyEarningsPaise: hourly,
        allowancesPaise: allow,
        deductionsPaise: ded,
        netSalaryPaise: base + hourly + allow - ded,
        status: i < 28 ? 'Paid' as const : 'Approved' as const,
        ...meta(),
      };
    }),
    ...employees.slice(0, 25).map((e, i) => ({
      id: `PRL-E-${pad(i + 1, 3)}`,
      employeeId: e.id,
      employeeName: e.name,
      employeeType: 'Staff' as const,
      branchId: e.branchId,
      month: '2026-11',
      baseSalaryPaise: e.baseSalaryPaise,
      hourlyEarningsPaise: 0,
      allowancesPaise: 150000,
      deductionsPaise: 90000,
      netSalaryPaise: e.baseSalaryPaise + 60000,
      status: i < 20 ? 'Paid' as const : 'Draft' as const,
      ...meta(),
    })),
  ];

  // 17. Career: Recruiters (40), Jobs (40), Internships (60), Offers (60)
  const recNames = [
    'Kongu SoftTech Solutions', 'Cauvery Digital Systems', 'Kovai Cloud Works',
    'Salem FinTech Labs', 'Deccan Analytics Group', 'SouthByte Technologies',
    'Vellore Web Studio', 'Tamil Nadu IT Park Services', 'NexGen Data Corp', 'PixelCraft Media',
  ];
  const recruiters: Recruiter[] = Array.from({ length: 40 }, (_, i) => ({
    id: `REC-${pad(i + 1, 3)}`,
    companyName: `${recNames[i % recNames.length]} ${i >= 10 ? `#${Math.floor(i / 10) + 1}` : ''}`.trim(),
    industry: pick(['Software Development', 'IT Services', 'Data Analytics', 'Digital Media', 'FinTech', 'Hardware Support']),
    contactPerson: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    phone: `+91 422 001 ${pad(1000 + i, 4)}`,
    email: `hr${i + 1}@demo-recruiter.example`,
    location: pick(['Coimbatore', 'Chennai', 'Bengaluru', 'Salem', 'Erode', 'Madurai']),
    hiresCount: randInt(1, 12),
    status: 'Active',
    ...meta(),
  }));

  const jobs: JobOpportunity[] = Array.from({ length: 40 }, (_, i) => ({
    id: `JOB-${pad(i + 1, 3)}`,
    recruiterId: recruiters[i].id,
    companyName: recruiters[i].companyName,
    roleTitle: pick(['Junior React Developer', 'Python Support Engineer', 'Data Analyst Trainee', 'UI/UX Designer', 'Tally Accounts Executive', 'IT Support Technician', 'QA Tester']),
    requiredSkills: pick([['HTML', 'CSS', 'JavaScript', 'React'], ['Python', 'SQL', 'Excel'], ['Tally', 'Excel', 'Accounting'], ['Hardware', 'Networking', 'Linux']]),
    employmentType: pick(['Full-Time', 'Internship', 'Contract']),
    location: recruiters[i].location,
    salaryRangeRef: 'Fictional Demo Range: ₹2.4L – ₹4.8L p.a.',
    openings: randInt(2, 10),
    deadline: DAYS_AHEAD(randInt(5, 45)),
    status: i < 28 ? 'Open' : i < 36 ? 'Shortlisting' : 'Closed',
    ...meta(),
  }));

  const internships: InternshipRecord[] = Array.from({ length: 60 }, (_, i) => ({
    id: `INT-${pad(i + 1, 3)}`,
    studentId: students[i * 3].id,
    companyName: recruiters[i % recruiters.length].companyName,
    role: pick(['Web Dev Intern', 'Python Analytics Intern', 'Design Intern', 'Support Intern']),
    startDate: DAYS_AGO(randInt(10, 80)),
    endDate: DAYS_AHEAD(randInt(10, 90)),
    mentorName: trainers[i % trainers.length].name,
    stipendRef: '₹5,000 – ₹10,000 / mo (Demo Ref)',
    status: pick(['Applied', 'Shortlisted', 'Selected', 'Ongoing', 'Completed']),
    ...meta(),
  }));

  const placementOffers: PlacementOffer[] = Array.from({ length: 60 }, (_, i) => {
    const rec = recruiters[i % recruiters.length];
    return {
      id: `OFR-${pad(i + 1, 3)}`,
      studentId: students[(i * 5) % students.length].id,
      recruiterId: rec.id,
      jobId: jobs[i % jobs.length].id,
      companyName: rec.companyName,
      roleTitle: jobs[i % jobs.length].roleTitle,
      stage: i < 18 ? 'Joined' : i < 28 ? 'Offer Accepted' : i < 38 ? 'Offer Received' : i < 48 ? 'Technical Round' : 'Shortlisted',
      offerDate: DAYS_AGO(randInt(2, 95)),
      packageRef: 'Demo Ref: ₹3.2 LPA',
      ...meta(),
    };
  });

  // 18. Corporate Clients (10), Marketing Campaigns (12), Inventory (60), Vendors (20), POs (30)
  const corporateClients: CorporateClient[] = Array.from({ length: 10 }, (_, i) => ({
    id: `CRP-${pad(i + 1, 3)}`,
    clientCode: `CORP-${pad(i + 1, 2)}`,
    companyName: `${pick(['Shree', 'Kaveri', 'Lakshmi', 'Kongu', 'Apex'])} ${pick(['Textiles', 'Precision Tools', 'Logistics', 'Healthcare', 'Agro Foods'])} Pvt Ltd`,
    industry: pick(['Manufacturing', 'Textiles', 'Healthcare', 'Logistics', 'Retail']),
    contactPerson: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    email: `ld${i + 1}@demo-corporate.example`,
    phone: `+91 427 002 ${pad(1000 + i, 4)}`,
    branchId: branches[i % branches.length].id,
    programCount: randInt(1, 3),
    agreedValuePaise: randInt(85000, 350000) * 100,
    status: i < 6 ? 'Active' : i < 8 ? 'Proposal Sent' : 'Completed',
    ...meta(),
  }));

  const campaigns: MarketingCampaign[] = Array.from({ length: 12 }, (_, i) => {
    const spend = randInt(12000, 65000) * 100;
    const leads = randInt(25, 160);
    return {
      id: `CMP-${pad(i + 1, 3)}`,
      code: `MKT-26-${pad(i + 1, 2)}`,
      name: `${pick(['Summer', 'Placement', 'AI Bootcamp', 'Full Stack', 'Weekend'])} ${pick(['Instagram', 'Google Search', 'College Outreach', 'Facebook'])} Drive`,
      channel: pick(['Instagram', 'Facebook', 'Google', 'College outreach', 'YouTube', 'Workshops']),
      branchId: branches[i % branches.length].id,
      startDate: DAYS_AGO(randInt(15, 120)),
      endDate: DAYS_AHEAD(randInt(-10, 45)),
      budgetPaise: spend + randInt(5000, 20000) * 100,
      spendPaise: spend,
      leadsCount: leads,
      admissionsCount: Math.max(4, Math.floor(leads * (0.14 + rng() * 0.16))),
      status: i < 7 ? 'Active' : 'Completed',
      ...meta(),
    };
  });

  const invCats = ['RAM modules', 'SSDs', 'Keyboards', 'Mice', 'Cables', 'UPS units', 'Headsets', 'Study materials', 'Spare parts', 'Consumables'];
  const inventoryItems: InventoryItem[] = Array.from({ length: 60 }, (_, i) => {
    const qty = i % 9 === 0 ? randInt(0, 3) : randInt(6, 55);
    const min = 5;
    return {
      id: `INV-${pad(i + 1, 3)}`,
      sku: `SKU-${pad(i + 1, 4)}`,
      name: `${invCats[i % invCats.length]} — Standard Model ${i + 1}`,
      category: invCats[i % invCats.length],
      unit: i % 10 === 7 ? 'Sets' : 'Nos',
      branchId: branches[i % branches.length].id,
      storageLocation: `Store Room ${((i % 3) + 1)}`,
      quantity: qty,
      minStock: min,
      unitCostPaise: randInt(250, 8500) * 100,
      status: qty === 0 ? 'Out of Stock' : qty <= min ? 'Low Stock' : 'In Stock',
      ...meta(),
    };
  });

  const vendors: Vendor[] = Array.from({ length: 20 }, (_, i) => ({
    id: `VND-${pad(i + 1, 3)}`,
    vendorCode: `VND-${pad(i + 1, 3)}`,
    companyName: `${pick(['Southern', 'Kovai', 'Metro', 'Royal', 'Prime'])} ${pick(['Computers', 'Peripherals', 'Network Supply', 'Print House', 'Office Systems'])}`,
    contactPerson: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    phone: `+91 422 009 ${pad(1000 + i, 4)}`,
    email: `sales${i + 1}@demo-vendor.example`,
    category: pick(['Hardware', 'Accessories', 'Networking', 'Printing', 'Furniture']),
    status: 'Active',
    ...meta(),
  }));

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 30 }, (_, i) => {
    const vnd = vendors[i % vendors.length];
    return {
      id: `PO-${pad(i + 1, 3)}`,
      poNo: `PO-26-${pad(i + 1, 4)}`,
      vendorId: vnd.id,
      vendorName: vnd.companyName,
      branchId: branches[i % branches.length].id,
      orderDate: DAYS_AGO(randInt(2, 90)),
      expectedDelivery: DAYS_AHEAD(randInt(-5, 20)),
      itemsSummary: `${randInt(2, 15)}x ${invCats[i % invCats.length]}`,
      totalPaise: randInt(12000, 145000) * 100,
      status: i < 16 ? 'Received' : i < 22 ? 'Approved' : i < 27 ? 'Pending Approval' : 'Partially Received',
      ...meta(),
    };
  });

  // 19. Announcements (10), Approvals (16), Activity Logs (25), Settings
  const announcements: Announcement[] = [
    {
      id: 'ANN-001',
      title: 'December 2026 Practical Lab Schedule Published',
      body: 'All programming and full stack batches must verify assigned workstation numbers before starting practical sessions.',
      audience: 'All Students & Trainers',
      branchId: 'ALL',
      channel: 'In-App',
      publishDate: DAYS_AGO(1),
      status: 'Published',
      ...meta(),
    },
    {
      id: 'ANN-002',
      title: 'Upcoming Campus Placement Drive — Kongu SoftTech',
      body: 'Eligible course-completed students with verified practical hours may register interest via the Career Portal.',
      audience: 'Placement Registered',
      branchId: 'ALL',
      channel: 'Simulated Email',
      publishDate: DAYS_AGO(2),
      status: 'Published',
      ...meta(),
    },
    {
      id: 'ANN-003',
      title: 'Erode Lab 4 Scheduled Preventive Maintenance',
      body: 'Hardware inspection and peripheral check scheduled for Saturday afternoon. Sessions reassigned to Lab 2.',
      audience: 'Erode Branch',
      branchId: 'BR-ERD',
      channel: 'Simulated WhatsApp',
      publishDate: DAYS_AGO(3),
      status: 'Published',
      ...meta(),
    },
  ];

  const approvals: ApprovalRequest[] = [
    ...Array.from({ length: 12 }, (_, i) => ({
      id: `APR-${pad(i + 1, 3)}`,
      requestNo: `REQ-26-${pad(i + 1, 3)}`,
      type: (['Discount', 'Lab Reservation', 'Purchase Order', 'Certificate Issue', 'Batch Transfer', 'Refund'] as const)[i % 6],
      branchId: branches[i % branches.length].id,
      requestedBy: employees[i % employees.length].name,
      summary: `Pending approval for ${(['10% combo fee discount', 'Weekend workshop lab booking', 'Hardware spare parts PO', 'Course completion certificate', 'Morning to evening batch transfer', 'Fee adjustment request'] as const)[i % 6]}`,
      referenceId: `REF-${pad(i + 1, 4)}`,
      status: i < 8 ? ('Pending' as const) : ('Approved' as const),
      ...meta(),
    })),
  ];

  const activityLogs: ActivityLog[] = [
    {
      id: 'LOG-001',
      timestamp: '2026-12-21T09:05:00Z',
      user: 'Aravindhan Sundaram',
      role: 'Super Administrator',
      branchId: 'BR-SLM',
      module: 'System',
      action: 'Demo Initialized',
      recordRef: 'POEAGE-2026-27',
      description: 'Seeded interconnected demonstration records for Salem, Erode, and Coimbatore branches.',
      ...meta(),
    },
  ];

  const settings: AppSettings = {
    id: 'default',
    instituteName: BRAND.demoInstitute.name,
    headOfficeAddress: BRAND.demoInstitute.headOffice,
    contactPhone: BRAND.demoInstitute.phone,
    contactEmail: BRAND.demoInstitute.email,
    website: BRAND.demoInstitute.website,
    signatoryLabel: BRAND.demoInstitute.signatoryLabel,
    currency: 'INR',
    attendanceThresholdPct: 75,
    minPassPct: 40,
    minPracticalHoursPct: 80,
    stationSharingPolicy: '1:1 Dedicated',
    dateFormat: 'dd MMM yyyy',
    editorFontSize: 13,
    sidebarCompact: false,
    updatedAt: new Date().toISOString(),
  };

  // Persist everything in parallel bulkPut batches
  await db.branches.bulkPut(branches);
  await db.academicSessions.bulkPut(academicSessions);
  await db.courses.bulkPut(courses);
  await db.coursePackages.bulkPut(coursePackages);
  await db.courseModules.bulkPut(courseModules);
  await db.courseTopics.bulkPut(courseTopics);
  await db.technicalSkills.bulkPut(technicalSkills);
  await db.trainers.bulkPut(trainers);
  await db.employees.bulkPut(employees);
  await db.labs.bulkPut(labs);
  await db.computers.bulkPut(computers);
  await db.softwareProducts.bulkPut(softwareProducts);
  await db.softwareLicenses.bulkPut(softwareLicenses);
  await db.batches.bulkPut(batches);
  await db.students.bulkPut(students);
  await db.enrollments.bulkPut(enrollments);
  await db.batchMemberships.bulkPut(batchMemberships);
  await db.feeDemands.bulkPut(feeDemands);
  await db.payments.bulkPut(payments);
  await db.enquiries.bulkPut(enquiries);
  await db.followUps.bulkPut(followUps);
  await db.counselling.bulkPut(counselling);
  await db.demoSessions.bulkPut(demoSessions);
  await db.maintenanceTickets.bulkPut(maintenanceTickets);
  await db.labReservations.bulkPut(labReservations);
  await db.workstationAllocations.bulkPut(workstationAllocations);
  await db.trainingSessions.bulkPut(trainingSessions);
  await db.attendance.bulkPut(attendance);
  await db.exercises.bulkPut(exercises);
  await db.exerciseSubmissions.bulkPut(exerciseSubmissions);
  await db.learningMaterials.bulkPut(learningMaterials);
  await db.projects.bulkPut(projects);
  await db.projectMilestones.bulkPut(projectMilestones);
  await db.doubts.bulkPut(doubts);
  await db.questions.bulkPut(questions);
  await db.assessments.bulkPut(assessments);
  await db.assessmentAttempts.bulkPut(assessmentAttempts);
  await db.certificates.bulkPut(certificates);
  await db.expenses.bulkPut(expenses);
  await db.payroll.bulkPut(payroll);
  await db.recruiters.bulkPut(recruiters);
  await db.jobs.bulkPut(jobs);
  await db.internships.bulkPut(internships);
  await db.placementOffers.bulkPut(placementOffers);
  await db.corporateClients.bulkPut(corporateClients);
  await db.campaigns.bulkPut(campaigns);
  await db.inventoryItems.bulkPut(inventoryItems);
  await db.vendors.bulkPut(vendors);
  await db.purchaseOrders.bulkPut(purchaseOrders);
  await db.announcements.bulkPut(announcements);
  await db.approvals.bulkPut(approvals);
  await db.activityLogs.bulkPut(activityLogs);
  await db.settings.put(settings);

  return true;
}
