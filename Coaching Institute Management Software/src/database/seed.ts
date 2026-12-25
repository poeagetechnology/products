import { BRAND } from '@/config/brand';
import { db } from './db';
import { padNum, seededRandom } from '@/utils/id';
import type {
  Branch,
  Enquiry,
  LeadSource,
  PipelineStage,
  FollowUp,
  CounsellingAppointment,
  DemoClass,
  DemoRegistration,
  Course,
  CoursePackage,
  Subject,
  SyllabusTopic,
  Student,
  CourseEnrolment,
  Batch,
  Classroom,
  TimetableSlot,
  ClassSession,
  AttendanceRecord,
  AttendanceStatus,
  Assignment,
  AssignmentSubmission,
  StudentDoubt,
  StudyMaterial,
  LearningLesson,
  Question,
  TestSeries,
  TestExam,
  TestAttempt,
  TestQuestionSnapshot,
  FeeStructure,
  FeeDemand,
  Payment,
  DiscountOrScholarship,
  Expense,
  RenewalRequest,
  RefundRecord,
  StaffMember,
  PayrollRecord,
  MarketingCampaign,
  ReferralRecord,
  InventoryItem,
  InventoryTransaction,
  Vendor,
  HostelRoom,
  HostelAllocation,
  SupportTicket,
  CertificateRecord,
  Announcement,
  NotificationItem,
  ApprovalRequest,
  ActivityLog,
  InstituteSettings,
  EventRecord,
  WaitingListEntry,
  StudentLeave,
  SimulatedMessage,
} from '@/types/entities';

const NOW = '2026-12-21T10:00:00.000Z';
const SYSTEM = 'system-seed';

function base(id: string, createdAt = NOW) {
  return {
    id,
    createdAt,
    updatedAt: createdAt,
    createdBy: SYSTEM,
    updatedBy: SYSTEM,
    archivedAt: null,
  };
}

function addDaysISO(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const FIRST_NAMES = [
  'Aarav', 'Karthik', 'Priya', 'Divya', 'Santhosh', 'Kavya', 'Vignesh', 'Harini', 'Arjun', 'Ananya',
  'Praveen', 'Keerthana', 'Nithish', 'Srinithi', 'Dinesh', 'Shruthi', 'Gokul', 'Meera', 'Rohan', 'Janani',
  'Surya', 'Pavithra', 'Naveen', 'Deepika', 'Bala', 'Aishwarya', 'Manoj', 'Swathi', 'Ashwin', 'Nandhini',
  'Vikram', 'Lakshmi', 'Harish', 'Soundarya', 'Madhan', 'Brindha', 'Sakthi', 'Ishwarya', 'Kishore', 'Vaishnavi',
  'Sathish', 'Subha', 'Tharun', 'Gayathri', 'Yuvraj', 'Monika', 'Elango', 'Revathi', 'Ajith', 'Kanimozhi',
];

const LAST_NAMES = [
  'Krishnan', 'Subramanian', 'Venkatesh', 'Natarajan', 'Murugan', 'Rajendran', 'Balasubramanian', 'Selvam',
  'Ramasamy', 'Shanmugam', 'Srinivasan', 'Gopal', 'Palani', 'Sundaram', 'Arumugam', 'Chandran',
  'Manickam', 'Palanisamy', 'Kandasamy', 'Velu', 'Narayanan', 'Karthikeyan', 'Thangavel', 'Perumal',
];

const LEAD_SOURCES: LeadSource[] = [
  'Walk-in',
  'Website enquiry',
  'Phone enquiry',
  'Facebook campaign',
  'Instagram campaign',
  'Google campaign',
  'Student referral',
  'Parent referral',
  'Educational event',
  'Seminar',
  'School outreach',
];

const BATCH_COLORS = ['#6D28D9', '#4338CA', '#0D9488', '#D97706', '#E11D48', '#2563EB', '#15803D', '#9333EA'];

const COURSE_CATALOG_SEED: Array<{
  code: string;
  name: string;
  category: Course['category'];
  targetExam: string;
  duration: number;
  durationUnit: 'months' | 'weeks';
  plannedHours: number;
  fee: number;
  mode: Course['learningMode'];
  subjects: string[];
}> = [
  { code: 'NEET-FND', name: 'NEET Foundation', category: 'Foundation Program', targetExam: 'NEET UG', duration: 12, durationUnit: 'months', plannedHours: 480, fee: 58000, mode: 'Hybrid', subjects: ['Physics', 'Chemistry', 'Biology'] },
  { code: 'NEET-INT', name: 'NEET Intensive', category: 'Competitive Examination', targetExam: 'NEET UG', duration: 10, durationUnit: 'months', plannedHours: 650, fee: 85000, mode: 'Offline', subjects: ['Physics', 'Chemistry', 'Botany', 'Zoology'] },
  { code: 'JEE-MAIN', name: 'JEE Main Preparation', category: 'Entrance Examination', targetExam: 'JEE Main', duration: 12, durationUnit: 'months', plannedHours: 600, fee: 78000, mode: 'Hybrid', subjects: ['Physics', 'Chemistry', 'Mathematics'] },
  { code: 'JEE-ADV', name: 'JEE Advanced Preparation', category: 'Entrance Examination', targetExam: 'JEE Advanced', duration: 12, durationUnit: 'months', plannedHours: 720, fee: 105000, mode: 'Offline', subjects: ['Physics', 'Chemistry', 'Mathematics'] },
  { code: 'TNPSC-G1', name: 'TNPSC Group I Preparation', category: 'Competitive Examination', targetExam: 'TNPSC Group I', duration: 12, durationUnit: 'months', plannedHours: 520, fee: 48000, mode: 'Hybrid', subjects: ['General Studies', 'Indian Polity', 'Aptitude'] },
  { code: 'TNPSC-G2', name: 'TNPSC Group II Preparation', category: 'Competitive Examination', targetExam: 'TNPSC Group II', duration: 8, durationUnit: 'months', plannedHours: 360, fee: 28000, mode: 'Offline', subjects: ['General Tamil', 'General Studies', 'Aptitude'] },
  { code: 'TNPSC-G4', name: 'TNPSC Group IV Preparation', category: 'Competitive Examination', targetExam: 'TNPSC Group IV', duration: 6, durationUnit: 'months', plannedHours: 260, fee: 18000, mode: 'Offline', subjects: ['General Tamil', 'General Studies', 'Aptitude'] },
  { code: 'UPSC-FND', name: 'UPSC Foundation', category: 'Competitive Examination', targetExam: 'UPSC CSE', duration: 12, durationUnit: 'months', plannedHours: 680, fee: 95000, mode: 'Hybrid', subjects: ['History', 'Polity', 'Economy', 'Geography'] },
  { code: 'BANK-EXM', name: 'Banking Examination Preparation', category: 'Competitive Examination', targetExam: 'IBPS / SBI PO', duration: 6, durationUnit: 'months', plannedHours: 280, fee: 22000, mode: 'Hybrid', subjects: ['Quantitative Aptitude', 'Reasoning', 'English'] },
  { code: 'SSC-EXM', name: 'SSC Examination Preparation', category: 'Competitive Examination', targetExam: 'SSC CGL', duration: 6, durationUnit: 'months', plannedHours: 300, fee: 21000, mode: 'Offline', subjects: ['Quantitative Aptitude', 'Reasoning', 'English', 'General Awareness'] },
  { code: 'C10-MATH', name: 'Class 10 Mathematics Tuition', category: 'School Tuition', targetExam: 'Board Exam', duration: 10, durationUnit: 'months', plannedHours: 200, fee: 16000, mode: 'Offline', subjects: ['Algebra', 'Geometry', 'Trigonometry'] },
  { code: 'C12-PHY', name: 'Class 12 Physics Tuition', category: 'School Tuition', targetExam: 'Board Exam', duration: 10, durationUnit: 'months', plannedHours: 220, fee: 20000, mode: 'Hybrid', subjects: ['Electrostatics', 'Magnetism', 'Optics'] },
  { code: 'SPK-ENG', name: 'Spoken English', category: 'Language Training', targetExam: 'Fluency Certification', duration: 12, durationUnit: 'weeks', plannedHours: 96, fee: 12000, mode: 'Hybrid', subjects: ['Grammar', 'Communication', 'Public Speaking'] },
  { code: 'FSD-FND', name: 'Full Stack Development Foundation', category: 'Skill Development', targetExam: 'Project Certification', duration: 6, durationUnit: 'months', plannedHours: 320, fee: 42000, mode: 'Hybrid', subjects: ['HTML/CSS/JS', 'React & TypeScript', 'Backend Basics'] },
  { code: 'COMP-TS', name: 'Competitive Exam Test Series', category: 'Test Series', targetExam: 'Multi-Exam', duration: 6, durationUnit: 'months', plannedHours: 120, fee: 6500, mode: 'Online', subjects: ['Mock Tests', 'Speed Drills'] },
];

export async function seedDatabaseIfEmpty(): Promise<boolean> {
  const existingBranches = await db.branches.count();
  if (existingBranches > 0) {
    return false;
  }
  await populateDemoData();
  return true;
}

export async function resetAndReseedDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
  await populateDemoData();
}

async function populateDemoData(): Promise<void> {
  const rand = seededRandom(20261221);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const randInt = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
  const fullName = () => `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;

  // 1. Settings
  const settings: InstituteSettings = {
    id: 'default',
    instituteName: BRAND.defaultInstitute.name,
    instituteShortName: BRAND.defaultInstitute.shortName,
    instituteType: BRAND.defaultInstitute.type,
    address: BRAND.defaultInstitute.address,
    phone: BRAND.defaultInstitute.phone,
    email: BRAND.defaultInstitute.email,
    website: BRAND.defaultInstitute.website,
    ownerName: BRAND.defaultInstitute.ownerName,
    signatoryLabel: BRAND.defaultInstitute.signatoryLabel,
    academicSession: BRAND.defaultInstitute.academicSession,
    currency: 'INR',
    hostelEnabled: true,
    defaultTaxRatePercent: 0,
    attendanceLowThreshold: 75,
    weakTopicAccuracyThreshold: 60,
    rankingTiePolicy: 'competition',
    discountApprovalThresholdPaise: 500000, // ₹5,000
    demoReferenceDate: BRAND.demoReferenceDate,
    updatedAt: NOW,
  };

  // 2. Branches
  const branches: Branch[] = [
    {
      ...base('br-salem'),
      code: 'SLM',
      name: 'Salem Main Campus',
      city: 'Salem',
      district: 'Salem',
      state: 'Tamil Nadu',
      address: '42, Omalur Main Road, Five Roads, Salem - 636004',
      phone: '+91 427 244 0100',
      email: 'salem@poeageaspire.demo',
      managerName: 'Meenakshi Sundaram',
      openingDate: '2019-06-01',
      workingHours: '06:30 AM – 08:30 PM',
      classroomCount: 8,
      status: 'active',
    },
    {
      ...base('br-erode'),
      code: 'ERD',
      name: 'Erode Town Branch',
      city: 'Erode',
      district: 'Erode',
      state: 'Tamil Nadu',
      address: '18, Brough Road, Near Bus Stand, Erode - 638001',
      phone: '+91 424 225 0200',
      email: 'erode@poeageaspire.demo',
      managerName: 'Senthilnathan R',
      openingDate: '2021-04-15',
      workingHours: '07:00 AM – 08:00 PM',
      classroomCount: 5,
      status: 'active',
    },
    {
      ...base('br-cbe'),
      code: 'CBE',
      name: 'Coimbatore RS Puram Branch',
      city: 'Coimbatore',
      district: 'Coimbatore',
      state: 'Tamil Nadu',
      address: '104, DB Road, RS Puram, Coimbatore - 641002',
      phone: '+91 422 247 0300',
      email: 'coimbatore@poeageaspire.demo',
      managerName: 'Prakash Narayanan',
      openingDate: '2022-07-10',
      workingHours: '06:30 AM – 08:30 PM',
      classroomCount: 7,
      status: 'active',
    },
  ];

  // 3. Classrooms
  const classrooms: Classroom[] = [];
  let roomIdx = 1;
  for (const br of branches) {
    const count = br.id === 'br-salem' ? 8 : br.id === 'br-cbe' ? 7 : 5;
    for (let i = 1; i <= count; i++) {
      classrooms.push({
        ...base(`rm-${br.code.toLowerCase()}-${i}`),
        code: `${br.code}-R${padNum(i, 2)}`,
        name: i === count ? `${br.city} Seminar Hall` : i === count - 1 ? `${br.city} Computer Lab` : `${br.city} Smart Room ${i}`,
        branchId: br.id,
        floor: i <= 3 ? 'Ground Floor' : i <= 6 ? 'First Floor' : 'Second Floor',
        capacity: i === count ? 90 : i === count - 1 ? 45 : 40 + (i % 3) * 10,
        type: i === count ? 'Seminar room' : i === count - 1 ? 'Computer laboratory' : i % 2 === 0 ? 'Smart classroom' : 'Standard classroom',
        facilities: i === count - 1 ? ['Projector', 'Workstations', 'AC', 'High-speed Wi-Fi'] : ['Smart Display', 'Whiteboard', 'AC', 'Audio System'],
        status: roomIdx === 17 ? 'Maintenance' : 'Available',
      });
      roomIdx++;
    }
  }

  // 4. Courses, Packages, Subjects, Syllabus
  const courses: Course[] = [];
  const coursePackages: CoursePackage[] = [];
  const subjects: Subject[] = [];
  const syllabusTopics: SyllabusTopic[] = [];

  COURSE_CATALOG_SEED.forEach((c, idx) => {
    const courseId = `crs-${padNum(idx + 1, 2)}`;
    courses.push({
      ...base(courseId),
      code: c.code,
      name: c.name,
      category: c.category,
      targetExam: c.targetExam,
      description: `Structured coaching program for ${c.targetExam} with concept classes, practice sheets, periodic mock tests, and mentoring.`,
      duration: c.duration,
      durationUnit: c.durationUnit,
      plannedHours: c.plannedHours,
      eligibility: c.category === 'School Tuition' ? 'Current school students' : 'Graduates / Class 11–12 learners',
      learningMode: c.mode,
      standardFeePaise: c.fee * 100,
      registrationFeePaise: 150000,
      materialFeePaise: c.category === 'Test Series' ? 0 : 350000,
      maxBatchCapacity: c.category === 'Test Series' ? 120 : 45,
      accessDurationDays: c.durationUnit === 'months' ? c.duration * 30 : c.duration * 7,
      branchIds: branches.map((b) => b.id),
      coordinatorName: ['Dr. Anitha Rajendran', 'Prof. Senthil Kumar', 'Dr. Kavitha Balasubramanian'][idx % 3],
      version: 1,
      status: 'Active',
    });

    // Standard & Intensive packages
    coursePackages.push({
      ...base(`pkg-${courseId}-std`),
      courseId,
      name: `${c.name} – Standard`,
      type: 'Standard classroom',
      learningHours: c.plannedHours,
      includesTestSeries: true,
      includesMaterial: c.category !== 'Test Series',
      includesMentoring: false,
      accessDurationDays: c.durationUnit === 'months' ? c.duration * 30 : c.duration * 7,
      baseFeePaise: c.fee * 100,
      installmentAllowed: c.fee >= 15000,
      branchIds: branches.map((b) => b.id),
      status: 'Active',
    });

    if (idx < 10) {
      coursePackages.push({
        ...base(`pkg-${courseId}-pro`),
        courseId,
        name: `${c.name} – Premium Mentorship`,
        type: 'Premium mentorship',
        learningHours: Math.round(c.plannedHours * 1.15),
        includesTestSeries: true,
        includesMaterial: true,
        includesMentoring: true,
        accessDurationDays: (c.durationUnit === 'months' ? c.duration * 30 : c.duration * 7) + 60,
        baseFeePaise: Math.round(c.fee * 1.25) * 100,
        installmentAllowed: true,
        branchIds: branches.map((b) => b.id),
        status: 'Active',
      });
    }

    c.subjects.forEach((sName, sIdx) => {
      const subjectId = `sub-${courseId}-${sIdx + 1}`;
      subjects.push({
        ...base(subjectId),
        code: `${c.code}-${sName.slice(0, 3).toUpperCase()}`,
        name: sName,
        courseId,
        plannedHours: Math.round(c.plannedHours / c.subjects.length),
        description: `Core ${sName} curriculum tailored for ${c.name}.`,
        displayOrder: sIdx + 1,
        status: 'Active',
      });

      // 3 syllabus topics per subject
      for (let t = 1; t <= 3; t++) {
        syllabusTopics.push({
          ...base(`top-${subjectId}-${t}`),
          courseId,
          subjectId,
          unitName: `Unit ${t}`,
          chapterName: `${sName} Module ${t}`,
          topicName: `${sName}: Key Concepts & Problem Solving ${t}`,
          plannedHours: Math.round(c.plannedHours / (c.subjects.length * 3)),
          difficulty: t === 1 ? 'Beginner' : t === 2 ? 'Intermediate' : 'Advanced',
          sequence: t,
          learningObjectives: `Build mastery in ${sName} Module ${t} through examples and practice tests.`,
          completedBatchIds: [],
          status: t === 1 ? 'Completed' : t === 2 ? 'In Progress' : 'Planned',
        });
      }
    });
  });

  // 5. Staff & Faculty (30 members: 20 Faculty, 10 Staff)
  const counsellors = ['Priya Venkatesh', 'Deepa Balasubramanian', 'Aravindhan S', 'Saranya Moorthy'];
  const staff: StaffMember[] = [];
  const expertisePool = ['Physics', 'Chemistry', 'Biology', 'Mathematics', 'General Studies', 'Indian Polity', 'Aptitude', 'Reasoning', 'English', 'General Tamil', 'React & TypeScript'];
  for (let i = 1; i <= 30; i++) {
    const isFaculty = i <= 20;
    const br = branches[(i - 1) % branches.length];
    const name = i === 1 ? 'Prof. Senthil Kumar' : i === 2 ? 'Dr. Kavitha Balasubramanian' : i === 21 ? 'Priya Venkatesh' : i === 22 ? 'Deepa Balasubramanian' : fullName();
    const salaryType: StaffMember['salaryType'] = isFaculty && i % 4 === 0 ? 'Hourly' : 'Fixed Monthly';
    staff.push({
      ...base(`stf-${padNum(i, 3)}`),
      employeeNo: `${isFaculty ? 'FAC' : 'EMP'}-${padNum(i, 3)}`,
      name,
      kind: isFaculty ? 'Faculty' : 'Staff',
      designation: isFaculty ? (i % 5 === 0 ? 'Senior Faculty' : 'Subject Faculty') : i <= 24 ? 'Admission Counsellor' : i <= 26 ? 'Accountant' : i <= 28 ? 'Academic Coordinator' : 'Support Executive',
      qualification: isFaculty ? (i % 3 === 0 ? 'Ph.D.' : 'M.Sc., B.Ed.') : 'MBA / M.Com',
      subjectExpertise: isFaculty ? [expertisePool[i % expertisePool.length], expertisePool[(i + 2) % expertisePool.length]] : ['Operations'],
      experienceYears: randInt(2, 16),
      branchId: br.id,
      employmentType: isFaculty && i % 5 === 0 ? 'Visiting faculty' : isFaculty && i % 4 === 0 ? 'Hourly faculty' : 'Full-time',
      joiningDate: addDaysISO('2020-01-15', i * 55),
      email: `${isFaculty ? 'fac' : 'emp'}${i}@poeageaspire.demo`,
      phone: `+91 90000 ${padNum(10000 + i, 5)}`,
      salaryType,
      baseSalaryPaise: salaryType === 'Fixed Monthly' ? randInt(32, 75) * 100000 : 0,
      hourlyRatePaise: salaryType === 'Hourly' ? randInt(600, 1400) * 100 : 0,
      status: i === 19 ? 'On Leave' : 'Active',
    });
  }
  const facultyList = staff.filter((s) => s.kind === 'Faculty');

  // 6. Batches (30 active/upcoming/completed)
  const batches: Batch[] = [];
  const batchCategories: Batch['category'][] = ['Morning', 'Evening', 'Weekend', 'Regular', 'Intensive', 'Hybrid'];
  for (let i = 0; i < 30; i++) {
    const course = courses[i % courses.length];
    const br = branches[i % branches.length];
    const cat = batchCategories[i % batchCategories.length];
    const assignedFac = [facultyList[i % facultyList.length].id, facultyList[(i + 3) % facultyList.length].id];
    const room = classrooms.find((r) => r.branchId === br.id && r.status === 'Available') ?? classrooms[0];
    const status: Batch['status'] = i >= 26 ? 'Upcoming' : i === 25 ? 'Completed' : i === 4 ? 'Open for Admission' : 'Active';
    batches.push({
      ...base(`bat-${padNum(i + 1, 3)}`),
      code: `${course.code}-${br.code}-${padNum((i % 9) + 1, 2)}`,
      name: `${course.name} (${br.city} ${cat})`,
      courseId: course.id,
      branchId: br.id,
      academicSession: BRAND.defaultInstitute.academicSession,
      category: cat,
      startDate: status === 'Upcoming' ? addDaysISO(BRAND.demoReferenceDate, 14 + i) : addDaysISO(BRAND.demoReferenceDate, -randInt(60, 180)),
      endDate: status === 'Completed' ? addDaysISO(BRAND.demoReferenceDate, -10) : addDaysISO(BRAND.demoReferenceDate, randInt(45, 220)),
      maxCapacity: course.maxBatchCapacity,
      learningMode: course.learningMode,
      timingLabel: cat === 'Morning' ? '07:00 AM – 09:30 AM' : cat === 'Evening' ? '05:30 PM – 08:00 PM' : cat === 'Weekend' ? 'Sat–Sun 09:00 AM – 01:00 PM' : '10:00 AM – 01:00 PM',
      facultyIds: assignedFac,
      classroomId: room.id,
      coordinatorName: 'Dr. Anitha Rajendran',
      plannedHours: course.plannedHours,
      color: BATCH_COLORS[i % BATCH_COLORS.length],
      status,
    });
  }

  // 7. Campaigns (12)
  const campaigns: MarketingCampaign[] = [];
  const channels: MarketingCampaign['channel'][] = ['Facebook', 'Instagram', 'Google', 'YouTube', 'Seminar', 'School outreach', 'Referral', 'Website', 'Print', 'Walk-in'];
  for (let i = 0; i < 12; i++) {
    const course = courses[i % courses.length];
    const br = branches[i % branches.length];
    const budget = randInt(25, 120) * 100000;
    campaigns.push({
      ...base(`cmp-${padNum(i + 1, 2)}`),
      code: `CMP-26-${padNum(i + 1, 2)}`,
      name: `${course.targetExam} ${channels[i % channels.length]} Drive ${i + 1}`,
      channel: channels[i % channels.length],
      courseId: course.id,
      branchId: br.id,
      startDate: addDaysISO(BRAND.demoReferenceDate, -randInt(40, 120)),
      endDate: addDaysISO(BRAND.demoReferenceDate, randInt(10, 60)),
      budgetPaise: budget,
      actualSpendPaise: Math.round(budget * (0.55 + rand() * 0.4)),
      responsibleStaff: 'Harishankar P',
      objective: `Generate qualified admission leads for ${course.name}.`,
      status: i < 8 ? 'Active' : 'Completed',
    });
  }

  // 8. Students (220), Enrolments (260), Fee Demands, Payments, Discounts
  const students: Student[] = [];
  const enrolments: CourseEnrolment[] = [];
  const feeDemands: FeeDemand[] = [];
  const payments: Payment[] = [];
  const discounts: DiscountOrScholarship[] = [];
  const activeBatches = batches.filter((b) => b.status === 'Active' || b.status === 'Open for Admission');
  const batchOccupancyCount = new Map<string, number>();

  for (let i = 1; i <= 220; i++) {
    const batch = activeBatches[(i - 1) % activeBatches.length];
    const course = courses.find((c) => c.id === batch.courseId)!;
    const pkg = coursePackages.find((p) => p.courseId === course.id)!;
    const studentId = `stu-${padNum(i, 4)}`;
    const sName = i === 1 ? 'Aarav Krishnan' : fullName();
    const gName = i === 1 ? 'Krishnan Pillai' : fullName();
    const admissionDate = addDaysISO(BRAND.demoReferenceDate, -randInt(10, 190));
    const status: Student['status'] = i <= 198 ? 'Active' : i <= 206 ? 'On Hold' : i <= 214 ? 'Course Completed' : i <= 217 ? 'Alumni' : 'Withdrawn';

    students.push({
      ...base(studentId, `${admissionDate}T09:00:00.000Z`),
      studentNo: `POEAGE-26-${padNum(i, 4)}`,
      name: sName,
      dob: `${randInt(2001, 2010)}-${padNum(randInt(1, 12), 2)}-${padNum(randInt(1, 28), 2)}`,
      gender: i % 2 === 0 ? 'Female' : 'Male',
      email: `student${i}@poeageaspire.demo`,
      phone: `+91 98400 ${padNum(20000 + i, 5)}`,
      address: `${randInt(1, 95)}, Main Road, ${batch.branchId === 'br-salem' ? 'Fairlands' : batch.branchId === 'br-erode' ? 'Perundurai Road' : 'RS Puram'}`,
      district: batch.branchId === 'br-salem' ? 'Salem' : batch.branchId === 'br-erode' ? 'Erode' : 'Coimbatore',
      state: 'Tamil Nadu',
      postalCode: batch.branchId === 'br-salem' ? '636016' : batch.branchId === 'br-erode' ? '638001' : '641002',
      guardianName: gName,
      guardianPhone: `+91 94430 ${padNum(30000 + i, 5)}`,
      guardianRelation: i % 2 === 0 ? 'Mother' : 'Father',
      educationLevel: course.category === 'School Tuition' ? 'Class 10–12' : 'Undergraduate / HSC',
      currentInstitution: pick(['Government Higher Secondary', 'Sona College', 'PSG Tech', 'Bharathi Vidyalaya', 'Holy Cross Academy']),
      targetExam: course.targetExam,
      branchId: batch.branchId,
      admissionDate,
      assignedCounsellor: counsellors[i % counsellors.length],
      status,
    });

    const discountPaise = i % 5 === 0 ? randInt(1, 4) * 100000 : 0;
    const scholarshipPaise = i % 9 === 0 ? 250000 : 0;
    const grossPaise = pkg.baseFeePaise;
    const netPaise = Math.max(0, grossPaise - discountPaise - scholarshipPaise);
    const enrId = `enr-${padNum(i, 4)}`;

    enrolments.push({
      ...base(enrId, `${admissionDate}T09:30:00.000Z`),
      enrolmentNo: `ENR-26-${padNum(i, 4)}`,
      studentId,
      courseId: course.id,
      packageId: pkg.id,
      branchId: batch.branchId,
      batchId: batch.id,
      learningMode: batch.learningMode,
      startDate: admissionDate,
      expectedEndDate: batch.endDate,
      grossFeePaise: grossPaise,
      discountPaise,
      scholarshipPaise,
      netFeePaise: netPaise,
      courseVersion: course.version,
      status: status === 'Withdrawn' ? 'Withdrawn' : status === 'Course Completed' || status === 'Alumni' ? 'Completed' : 'Active',
    });
    batchOccupancyCount.set(batch.id, (batchOccupancyCount.get(batch.id) ?? 0) + 1);

    if (discountPaise > 0) {
      discounts.push({
        ...base(`dsc-${padNum(discounts.length + 1, 3)}`),
        code: `DSC-26-${padNum(discounts.length + 1, 3)}`,
        name: i % 10 === 0 ? 'Early Admission Offer' : 'Sibling Concession',
        kind: 'Discount',
        category: i % 10 === 0 ? 'Early admission' : 'Sibling discount',
        studentId,
        courseId: course.id,
        branchId: batch.branchId,
        discountType: 'Fixed',
        value: discountPaise,
        awardedAmountPaise: discountPaise,
        approvedBy: 'Meenakshi Sundaram',
        awardDate: admissionDate,
        status: 'Approved',
      });
    }

    if (scholarshipPaise > 0) {
      discounts.push({
        ...base(`sch-${padNum(discounts.length + 1, 3)}`),
        code: `SCH-26-${padNum(discounts.length + 1, 3)}`,
        name: 'Poeage Merit Scholarship',
        kind: 'Scholarship',
        category: 'Merit scholarship',
        studentId,
        courseId: course.id,
        branchId: batch.branchId,
        discountType: 'Fixed',
        value: scholarshipPaise,
        awardedAmountPaise: scholarshipPaise,
        approvedBy: 'Dr. Sundaram Krishnan',
        awardDate: admissionDate,
        status: 'Approved',
      });
    }

    // Split into 2 installments
    const inst1Gross = Math.round(grossPaise * 0.55);
    const inst2Gross = grossPaise - inst1Gross;
    const inst1Net = Math.max(0, inst1Gross - discountPaise - scholarshipPaise);
    const inst2Net = Math.max(0, netPaise - inst1Net);

    const dem1Paid = i % 7 === 0 ? Math.round(inst1Net * 0.5) : inst1Net;
    const dem1Id = `dem-${padNum(i, 4)}-1`;
    const dem1Due = addDaysISO(admissionDate, 10);
    feeDemands.push({
      ...base(dem1Id, `${admissionDate}T09:45:00.000Z`),
      invoiceNo: `INV-26-${padNum(feeDemands.length + 1, 4)}`,
      studentId,
      enrolmentId: enrId,
      branchId: batch.branchId,
      courseId: course.id,
      category: 'Course tuition fee (Installment 1)',
      grossAmountPaise: inst1Gross,
      discountPaise,
      scholarshipPaise,
      netAmountPaise: inst1Net,
      paidAmountPaise: dem1Paid,
      refundedAmountPaise: 0,
      dueDate: dem1Due,
      description: `${course.name} – First installment`,
      status: dem1Paid >= inst1Net ? 'Paid' : dem1Due < BRAND.demoReferenceDate ? 'Overdue' : 'Partially Paid',
    });

    if (dem1Paid > 0) {
      const pDate = addDaysISO(admissionDate, randInt(0, 8));
      payments.push({
        ...base(`pay-${padNum(payments.length + 1, 4)}`, `${pDate}T11:00:00.000Z`),
        receiptNo: `RCP-26-${padNum(payments.length + 1, 4)}`,
        studentId,
        feeDemandId: dem1Id,
        branchId: batch.branchId,
        amountPaise: dem1Paid,
        paymentDate: pDate,
        method: pick(['UPI', 'Cash', 'Bank transfer', 'Card reference']),
        transactionRef: `DEMO-${padNum(100000 + payments.length, 6)}`,
        collectedBy: 'Vigneshwaran M',
        remarks: 'Demo fee installment receipt',
        reversed: false,
      });
    }

    const dem2Paid = i % 3 === 0 ? inst2Net : i % 4 === 0 ? Math.round(inst2Net * 0.4) : 0;
    const dem2Due = addDaysISO(admissionDate, 45);
    const dem2Id = `dem-${padNum(i, 4)}-2`;
    feeDemands.push({
      ...base(dem2Id, `${admissionDate}T09:45:00.000Z`),
      invoiceNo: `INV-26-${padNum(feeDemands.length + 1, 4)}`,
      studentId,
      enrolmentId: enrId,
      branchId: batch.branchId,
      courseId: course.id,
      category: 'Course tuition fee (Installment 2)',
      grossAmountPaise: inst2Gross,
      discountPaise: 0,
      scholarshipPaise: 0,
      netAmountPaise: inst2Net,
      paidAmountPaise: dem2Paid,
      refundedAmountPaise: 0,
      dueDate: dem2Due,
      description: `${course.name} – Second installment`,
      status:
        dem2Paid >= inst2Net
          ? 'Paid'
          : dem2Paid > 0
          ? dem2Due < BRAND.demoReferenceDate
            ? 'Overdue'
            : 'Partially Paid'
          : dem2Due < BRAND.demoReferenceDate
          ? 'Overdue'
          : 'Upcoming',
    });

    if (dem2Paid > 0) {
      const pDate = addDaysISO(BRAND.demoReferenceDate, -randInt(2, 35));
      payments.push({
        ...base(`pay-${padNum(payments.length + 1, 4)}`, `${pDate}T14:30:00.000Z`),
        receiptNo: `RCP-26-${padNum(payments.length + 1, 4)}`,
        studentId,
        feeDemandId: dem2Id,
        branchId: batch.branchId,
        amountPaise: dem2Paid,
        paymentDate: pDate,
        method: pick(['UPI', 'Bank transfer', 'Cash', 'Card reference']),
        transactionRef: `DEMO-${padNum(200000 + payments.length, 6)}`,
        collectedBy: 'Vigneshwaran M',
        remarks: 'Demo second installment payment',
        reversed: false,
      });
    }
  }

  // 9. Enquiries (150), Follow-ups (180), Counselling (40), Demo Classes (15)
  const enquiries: Enquiry[] = [];
  const followUps: FollowUp[] = [];
  const counselling: CounsellingAppointment[] = [];
  const stages: PipelineStage[] = [
    'New Enquiry', 'Contacted', 'Counselling Scheduled', 'Counselling Completed',
    'Demo Class Scheduled', 'Demo Class Attended', 'Interested', 'Fee Discussion',
    'Registration Pending', 'Admission Confirmed', 'Follow-up Later', 'Lost',
  ];

  for (let i = 1; i <= 150; i++) {
    const course = courses[(i - 1) % courses.length];
    const br = branches[(i - 1) % branches.length];
    const stage = i <= 32 ? 'Admission Confirmed' : stages[(i + 2) % stages.length];
    const enqDate = addDaysISO(BRAND.demoReferenceDate, -randInt(1, 140));
    const counsellor = counsellors[i % counsellors.length];
    const cmp = campaigns[i % campaigns.length];
    const enqId = `enq-${padNum(i, 4)}`;
    const nextFu = addDaysISO(BRAND.demoReferenceDate, randInt(-5, 10));
    enquiries.push({
      ...base(enqId, `${enqDate}T10:00:00.000Z`),
      enquiryNo: `ENQ-26-${padNum(i, 4)}`,
      enquiryDate: enqDate,
      studentName: i <= 32 ? students[i - 1].name : fullName(),
      phone: `+91 97890 ${padNum(40000 + i, 5)}`,
      email: `lead${i}@example.demo`,
      guardianName: fullName(),
      guardianPhone: `+91 94420 ${padNum(50000 + i, 5)}`,
      educationLevel: course.category === 'School Tuition' ? 'Class 10–12' : 'HSC / Degree',
      previousQualification: pick(['Class 10', 'Class 12', 'B.Sc.', 'B.E. / B.Tech', 'B.Com']),
      currentInstitution: pick(['SRV Public School', 'Vetri College', 'KSR Engineering', 'Government Arts']),
      courseId: course.id,
      targetExam: course.targetExam,
      preferredTiming: pick(['Morning', 'Evening', 'Weekend']),
      preferredMode: course.learningMode,
      branchId: br.id,
      leadSource: pick(LEAD_SOURCES),
      campaignId: cmp.id,
      assignedCounsellor: counsellor,
      priority: i % 3 === 0 ? 'High' : i % 3 === 1 ? 'Medium' : 'Low',
      nextFollowUpDate: nextFu,
      lastContactDate: addDaysISO(enqDate, randInt(1, 6)),
      stage,
      probability: stage === 'Admission Confirmed' ? 100 : stage === 'Lost' ? 0 : stage === 'Registration Pending' ? 85 : stage === 'Fee Discussion' ? 70 : randInt(20, 60),
      lostReason: stage === 'Lost' ? pick(['Fee budget concern', 'Location distance', 'Timing clash', 'Joined elsewhere']) : undefined,
      notes: `Interested in ${course.name} at ${br.name}.`,
      convertedStudentId: stage === 'Admission Confirmed' ? students[i - 1].id : undefined,
      status: stage === 'Admission Confirmed' ? 'Converted' : stage === 'Lost' ? 'Lost' : 'Open',
    });

    if (i <= 120) {
      const fDate = addDaysISO(BRAND.demoReferenceDate, randInt(-7, 7));
      followUps.push({
        ...base(`fu-${padNum(i, 4)}`),
        enquiryId: enqId,
        studentName: enquiries[i - 1].studentName,
        branchId: br.id,
        assignedCounsellor: counsellor,
        followUpDate: fDate,
        followUpTime: pick(['10:30', '11:45', '14:30', '16:15', '17:30']),
        method: pick(['Phone', 'In-person', 'WhatsApp reference', 'Email reference']),
        priority: enquiries[i - 1].priority,
        discussionNotes: 'Discussed batch timing, syllabus coverage, and fee installment options.',
        outcome: fDate < BRAND.demoReferenceDate ? pick(['Interested', 'Requested demo class', 'Will confirm with parents']) : '',
        nextFollowUpDate: addDaysISO(fDate, 3),
        status: fDate < BRAND.demoReferenceDate ? (i % 4 === 0 ? 'Overdue' : 'Completed') : 'Scheduled',
      });
    }

    if (i <= 40) {
      const aDate = addDaysISO(BRAND.demoReferenceDate, randInt(-14, 10));
      counselling.push({
        ...base(`cns-${padNum(i, 3)}`),
        enquiryId: enqId,
        studentName: enquiries[i - 1].studentName,
        guardianName: enquiries[i - 1].guardianName,
        counsellor,
        courseId: course.id,
        recommendedPackageId: coursePackages.find((p) => p.courseId === course.id)?.id,
        appointmentDate: aDate,
        startTime: pick(['10:00', '11:30', '14:00', '16:00']),
        durationMinutes: 30,
        branchId: br.id,
        mode: pick(['In-person', 'Phone', 'Online meeting reference']),
        academicGoals: `Targeting top score in ${course.targetExam}.`,
        outcome: aDate < BRAND.demoReferenceDate ? 'Recommended standard classroom batch' : '',
        nextFollowUpDate: addDaysISO(aDate, 2),
        notes: 'Academic background reviewed and study roadmap shared.',
        status: aDate < BRAND.demoReferenceDate ? 'Completed' : 'Scheduled',
      });
    }
  }

  const demoClasses: DemoClass[] = [];
  const demoRegistrations: DemoRegistration[] = [];
  for (let i = 1; i <= 15; i++) {
    const course = courses[(i - 1) % courses.length];
    const br = branches[(i - 1) % branches.length];
    const sub = subjects.find((s) => s.courseId === course.id)!;
    const fac = facultyList[i % facultyList.length];
    const room = classrooms.find((r) => r.branchId === br.id)!;
    const dDate = addDaysISO(BRAND.demoReferenceDate, randInt(-8, 12));
    const dcId = `dmc-${padNum(i, 3)}`;
    demoClasses.push({
      ...base(dcId),
      demoCode: `DEMO-26-${padNum(i, 3)}`,
      title: `${course.name} Free Demo Session`,
      courseId: course.id,
      subjectId: sub.id,
      facultyId: fac.id,
      branchId: br.id,
      classroomId: room.id,
      date: dDate,
      startTime: pick(['10:00', '15:00', '17:00']),
      durationMinutes: 60,
      capacity: 30,
      mode: course.learningMode,
      status: dDate < BRAND.demoReferenceDate ? 'Completed' : 'Scheduled',
    });

    for (let j = 0; j < 3; j++) {
      const enq = enquiries[(i * 3 + j) % enquiries.length];
      demoRegistrations.push({
        ...base(`dmr-${padNum(demoRegistrations.length + 1, 3)}`),
        demoClassId: dcId,
        enquiryId: enq.id,
        studentName: enq.studentName,
        registrationDate: addDaysISO(dDate, -2),
        attendanceStatus: dDate < BRAND.demoReferenceDate ? (j === 2 ? 'Absent' : 'Attended') : 'Registered',
        interestLevel: j === 0 ? 'High' : 'Medium',
        feedback: dDate < BRAND.demoReferenceDate && j !== 2 ? 'Clear explanation and engaging examples.' : '',
        assignedCounsellor: enq.assignedCounsellor,
        followUpDate: addDaysISO(dDate, 1),
      });
    }
  }

  // 10. Timetable Slots, Class Sessions, Attendance (real derived records)
  const timetableSlots: TimetableSlot[] = [];
  const classSessions: ClassSession[] = [];
  const attendance: AttendanceRecord[] = [];
  const days: TimetableSlot['dayOfWeek'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  activeBatches.slice(0, 18).forEach((batch, bIdx) => {
    const batchSubjects = subjects.filter((s) => s.courseId === batch.courseId);
    const room = classrooms.find((r) => r.id === batch.classroomId) ?? classrooms[0];
    const enrolledStudents = enrolments.filter((e) => e.batchId === batch.id && e.status === 'Active');

    for (let d = 0; d < 3; d++) {
      const sub = batchSubjects[d % batchSubjects.length];
      const facId = batch.facultyIds[d % batch.facultyIds.length];
      const slotId = `tt-${batch.id}-${d}`;
      timetableSlots.push({
        ...base(slotId),
        batchId: batch.id,
        courseId: batch.courseId,
        subjectId: sub.id,
        facultyId: facId,
        branchId: batch.branchId,
        classroomId: room.id,
        dayOfWeek: days[(d * 2 + (bIdx % 2)) % days.length],
        startTime: batch.category === 'Morning' ? '07:00' : batch.category === 'Evening' ? '17:30' : '10:00',
        endTime: batch.category === 'Morning' ? '09:00' : batch.category === 'Evening' ? '19:30' : '12:00',
        sessionType: d === 2 ? 'Doubt-clearing session' : 'Regular class',
        effectiveFrom: batch.startDate,
        effectiveTo: batch.endDate,
        status: 'Active',
      });
    }

    // 10 sessions per batch (8 past completed, 2 today/upcoming)
    for (let s = 0; s < 10; s++) {
      const sub = batchSubjects[s % batchSubjects.length];
      const facId = batch.facultyIds[s % batch.facultyIds.length];
      const sDate = s < 8 ? addDaysISO(BRAND.demoReferenceDate, -(8 - s) * 2) : addDaysISO(BRAND.demoReferenceDate, s === 8 ? 0 : 2);
      const status: ClassSession['status'] = s < 8 ? 'Completed' : 'Scheduled';
      const sesId = `ses-${batch.id}-${s}`;
      classSessions.push({
        ...base(sesId),
        sessionCode: `SES-${batch.code}-${padNum(s + 1, 2)}`,
        batchId: batch.id,
        subjectId: sub.id,
        facultyId: facId,
        branchId: batch.branchId,
        classroomId: room.id,
        date: sDate,
        startTime: batch.category === 'Morning' ? '07:00' : batch.category === 'Evening' ? '17:30' : '10:00',
        endTime: batch.category === 'Morning' ? '09:00' : batch.category === 'Evening' ? '19:30' : '12:00',
        actualDurationMinutes: status === 'Completed' ? 120 : 0,
        topicName: `${sub.name} – Unit ${(s % 3) + 1} Concepts`,
        mode: batch.learningMode,
        notes: status === 'Completed' ? 'Covered scheduled topics and solved practice problems.' : '',
        status,
      });

      if (status === 'Completed') {
        for (const enr of enrolledStudents) {
          const r = rand();
          const aStatus: AttendanceStatus = r < 0.82 ? 'Present' : r < 0.90 ? 'Late' : r < 0.94 ? 'Approved Leave' : 'Absent';
          attendance.push({
            ...base(`att-${sesId}-${enr.studentId}`),
            sessionId: sesId,
            batchId: batch.id,
            studentId: enr.studentId,
            date: sDate,
            status: aStatus,
          });
        }
      }
    }
  });

  // 11. Assignments, Submissions, Doubts, Materials, Lessons
  const assignments: Assignment[] = [];
  const assignmentSubmissions: AssignmentSubmission[] = [];
  const doubts: StudentDoubt[] = [];
  const studyMaterials: StudyMaterial[] = [];
  const lessons: LearningLesson[] = [];

  for (let i = 1; i <= 25; i++) {
    const batch = activeBatches[(i - 1) % activeBatches.length];
    const sub = subjects.find((s) => s.courseId === batch.courseId)!;
    const asgnId = `asg-${padNum(i, 3)}`;
    assignments.push({
      ...base(asgnId),
      assignmentCode: `ASG-26-${padNum(i, 3)}`,
      title: `${sub.name} Practice Worksheet ${i}`,
      courseId: batch.courseId,
      batchId: batch.id,
      subjectId: sub.id,
      chapterName: `${sub.name} Module ${(i % 3) + 1}`,
      facultyId: batch.facultyIds[0],
      description: `Solve all structured problems and submit your working notes before the due date.`,
      assignedDate: addDaysISO(BRAND.demoReferenceDate, -10),
      dueDate: addDaysISO(BRAND.demoReferenceDate, randInt(-2, 12)),
      maxMarks: 50,
      submissionType: i % 2 === 0 ? 'Written response' : 'Offline submission',
      status: 'Published',
    });

    const bStudents = enrolments.filter((e) => e.batchId === batch.id).slice(0, 6);
    for (const enr of bStudents) {
      const done = rand() > 0.3;
      assignmentSubmissions.push({
        ...base(`subm-${asgnId}-${enr.studentId}`),
        assignmentId: asgnId,
        studentId: enr.studentId,
        batchId: batch.id,
        submittedDate: done ? addDaysISO(BRAND.demoReferenceDate, -randInt(1, 6)) : undefined,
        responseText: done ? 'Completed all problems with step-by-step derivations.' : undefined,
        marksAwarded: done ? randInt(32, 49) : undefined,
        feedback: done ? 'Good clarity. Review problem 4 calculation.' : undefined,
        status: done ? 'Evaluated' : 'Not Submitted',
      });
    }
  }

  for (let i = 1; i <= 20; i++) {
    const stu = students[(i - 1) % students.length];
    const enr = enrolments.find((e) => e.studentId === stu.id)!;
    const sub = subjects.find((s) => s.courseId === enr.courseId)!;
    const resolved = i % 3 === 0;
    doubts.push({
      ...base(`dbt-${padNum(i, 3)}`),
      doubtCode: `DBT-26-${padNum(i, 3)}`,
      studentId: stu.id,
      courseId: enr.courseId,
      subjectId: sub.id,
      chapterName: `${sub.name} Module 1`,
      topicName: 'Problem Solving & Formula Application',
      question: `Could you clarify the shortcut approach for ${sub.name} question type ${i}?`,
      assignedFacultyId: facultyList[i % facultyList.length].id,
      priority: i % 4 === 0 ? 'High' : 'Medium',
      resolution: resolved ? 'Shared step-by-step worked example and practice tip.' : undefined,
      replies: resolved
        ? [{ id: `rep-${i}`, author: facultyList[i % facultyList.length].name, role: 'Faculty', text: 'Break the problem into two components and apply the standard identity first.', createdAt: NOW }]
        : [],
      status: resolved ? 'Resolved' : i % 2 === 0 ? 'Open' : 'Assigned',
    });
  }

  const matTypes: StudyMaterial['type'][] = ['PDF notes', 'Formula sheet', 'Practice worksheet', 'Chapter summary', 'Model answer sheet', 'Video lesson'];
  for (let i = 1; i <= 45; i++) {
    const course = courses[(i - 1) % courses.length];
    const sub = subjects.find((s) => s.courseId === course.id)!;
    const matId = `mat-${padNum(i, 3)}`;
    studyMaterials.push({
      ...base(matId),
      code: `RES-26-${padNum(i, 3)}`,
      title: `${course.name} – ${sub.name} ${matTypes[i % matTypes.length]}`,
      description: `Original demonstration study resource covering core concepts for ${sub.name}.`,
      courseId: course.id,
      subjectId: sub.id,
      chapterName: `${sub.name} Module ${(i % 3) + 1}`,
      topicName: `${sub.name} Fundamentals`,
      facultyId: facultyList[i % facultyList.length].id,
      type: matTypes[i % matTypes.length],
      fileName: `${course.code.toLowerCase()}-${sub.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${i}.pdf`,
      fileSizeKb: randInt(240, 2400),
      batchIds: batches.filter((b) => b.courseId === course.id).map((b) => b.id),
      publishDate: addDaysISO(BRAND.demoReferenceDate, -randInt(2, 60)),
      version: 1,
      status: 'Published',
    });
  }

  for (let i = 0; i < courses.length; i++) {
    const course = courses[i];
    const cSubs = subjects.filter((s) => s.courseId === course.id);
    for (let l = 1; l <= 4; l++) {
      const sub = cSubs[(l - 1) % cSubs.length];
      lessons.push({
        ...base(`les-${course.id}-${l}`),
        courseId: course.id,
        subjectId: sub.id,
        moduleName: `Module ${l}: ${sub.name}`,
        chapterName: `Chapter ${l}`,
        title: `${sub.name} – Lesson ${l}: Core Principles & Practice`,
        description: `Structured learning lesson with concept summary, examples, and quick self-check.`,
        type: l === 2 ? 'Recorded video' : l === 4 ? 'Practice activity' : 'Reading',
        durationMinutes: 25 + l * 10,
        resourceId: studyMaterials.find((m) => m.courseId === course.id)?.id,
        displayOrder: l,
        required: true,
        completedByStudentIds: l <= 2 ? ['stu-0001', 'stu-0002'] : [],
        bookmarkedByStudentIds: l === 1 ? ['stu-0001'] : [],
        status: 'Published',
      });
    }
  }

  // 12. Question Bank (120 original questions), Test Series (8), Tests (16), Attempts (120)
  const questions: Question[] = [];
  const sampleQs = [
    { stem: 'If the velocity of an object doubles while its mass remains constant, its kinetic energy becomes:', opts: ['Half', 'Double', 'Four times', 'Unchanged'], ans: 'C', exp: 'KE = 1/2 m v². Doubling v multiplies KE by 2² = 4.' },
    { stem: 'Which Constitutional Article guarantees equality before the law in India?', opts: ['Article 12', 'Article 14', 'Article 19', 'Article 21'], ans: 'B', exp: 'Article 14 guarantees equality before the law and equal protection of the laws.' },
    { stem: 'What is the value of sin(30°) + cos(60°)?', opts: ['0.5', '1', '1.5', '2'], ans: 'B', exp: 'sin(30°) = 0.5 and cos(60°) = 0.5, so their sum equals 1.' },
    { stem: 'A train 150 m long crosses a pole in 15 seconds. What is its speed in km/h?', opts: ['32 km/h', '36 km/h', '40 km/h', '45 km/h'], ans: 'B', exp: 'Speed = 150/15 = 10 m/s = 10 × 18/5 = 36 km/h.' },
    { stem: 'Which organelle is primarily responsible for ATP synthesis in eukaryotic cells?', opts: ['Ribosome', 'Golgi body', 'Mitochondria', 'Lysosome'], ans: 'C', exp: 'Mitochondria carry out aerobic respiration and produce most cellular ATP.' },
    { stem: 'Which React hook is best suited for memoizing an expensive derived value?', opts: ['useEffect', 'useRef', 'useMemo', 'useId'], ans: 'C', exp: 'useMemo caches the computed result between renders until dependencies change.' },
  ];

  for (let i = 1; i <= 120; i++) {
    const course = courses[(i - 1) % courses.length];
    const sub = subjects.find((s) => s.courseId === course.id)!;
    const tpl = sampleQs[(i - 1) % sampleQs.length];
    const qType: Question['type'] = i % 10 === 0 ? 'numerical' : i % 7 === 0 ? 'true_false' : 'single_mcq';
    questions.push({
      ...base(`q-${padNum(i, 4)}`),
      code: `QB-${padNum(i, 4)}`,
      title: `${sub.name} Practice Q${i}`,
      text:
        qType === 'numerical'
          ? `A coaching test has ${20 + (i % 10)} questions of 4 marks each. What is the maximum possible score?`
          : qType === 'true_false'
          ? `Statement ${i}: Consistent spaced revision improves long-term recall in competitive examinations.`
          : `[${course.code} Practice #${i}] ${tpl.stem}`,
      courseId: course.id,
      subjectId: sub.id,
      chapterName: `${sub.name} Module ${(i % 3) + 1}`,
      topicName: ['Mechanics & Energy', 'Algebra & Ratios', 'Polity Basics', 'Cell Biology', 'Quantitative Speed', 'Core Concepts'][i % 6],
      difficulty: i % 3 === 0 ? 'Difficult' : i % 3 === 1 ? 'Easy' : 'Moderate',
      type: qType,
      options:
        qType === 'numerical'
          ? []
          : qType === 'true_false'
          ? [
              { id: 'A', text: 'True' },
              { id: 'B', text: 'False' },
            ]
          : tpl.opts.map((t, idx) => ({ id: String.fromCharCode(65 + idx), text: t })),
      correctAnswer: qType === 'numerical' ? String((20 + (i % 10)) * 4) : qType === 'true_false' ? 'A' : tpl.ans,
      numericTolerance: qType === 'numerical' ? 0 : undefined,
      explanation: qType === 'numerical' ? `Total score = (${20 + (i % 10)}) × 4 = ${(20 + (i % 10)) * 4}.` : qType === 'true_false' ? 'True. Spaced repetition strengthens memory consolidation.' : tpl.exp,
      marks: 4,
      negativeMarks: 1,
      estimatedSeconds: 60,
      tags: [course.code, sub.name],
      authorName: facultyList[i % facultyList.length].name,
      reviewStatus: 'Approved',
      version: 1,
      status: 'Active',
    });
  }

  const testSeries: TestSeries[] = courses.slice(0, 8).map((c, idx) => ({
    ...base(`ts-${padNum(idx + 1, 2)}`),
    code: `TS-26-${padNum(idx + 1, 2)}`,
    name: `${c.name} Grand Test Series`,
    courseId: c.id,
    targetExam: c.targetExam,
    category: idx % 2 === 0 ? 'Weekly test' : 'Mock examination',
    description: `Structured practice series designed for ${c.targetExam} aspirants.`,
    startDate: addDaysISO(BRAND.demoReferenceDate, -60),
    endDate: addDaysISO(BRAND.demoReferenceDate, 90),
    pricePaise: 350000,
    accessDurationDays: 180,
    status: 'Active',
  }));

  const tests: TestExam[] = [];
  const testAttempts: TestAttempt[] = [];
  for (let i = 1; i <= 16; i++) {
    const course = courses[(i - 1) % courses.length];
    const courseBatches = batches.filter((b) => b.courseId === course.id);
    const pool = questions.slice(((i - 1) * 6) % 100, (((i - 1) * 6) % 100) + 10);
    const snapshots: TestQuestionSnapshot[] = pool.map((q) => ({
      questionId: q.id,
      version: q.version,
      title: q.title,
      text: q.text,
      subjectId: q.subjectId,
      topicName: q.topicName,
      difficulty: q.difficulty,
      type: q.type,
      options: q.options,
      correctAnswer: q.correctAnswer,
      numericTolerance: q.numericTolerance,
      explanation: q.explanation,
      marks: q.marks,
      negativeMarks: q.negativeMarks,
    }));
    const maxMarks = snapshots.reduce((s, q) => s + q.marks, 0);
    const tId = `tst-${padNum(i, 3)}`;
    const status: TestExam['status'] = i <= 10 ? 'Published' : i <= 13 ? 'Active' : 'Scheduled';
    tests.push({
      ...base(tId),
      code: `TST-26-${padNum(i, 3)}`,
      name: `${course.name} – Mock Test ${Math.ceil(i / 2)}`,
      courseId: course.id,
      testSeriesId: testSeries[i % testSeries.length].id,
      batchIds: courseBatches.map((b) => b.id),
      type: i % 2 === 0 ? 'Mock examination' : 'Weekly test',
      mode: i % 5 === 0 ? 'Offline' : 'Online',
      availableFrom: addDaysISO(BRAND.demoReferenceDate, status === 'Scheduled' ? 3 : -20),
      availableTo: addDaysISO(BRAND.demoReferenceDate, 30),
      durationMinutes: 25,
      maxMarks,
      qualifyingMarks: Math.round(maxMarks * 0.4),
      maxAttempts: 3,
      negativeMarkingEnabled: true,
      allowAnswerReview: true,
      randomizeQuestions: false,
      instructions: 'Each correct answer carries +4 marks. Incorrect objective answers carry -1 mark.',
      questionSnapshots: snapshots,
      status,
    });

    if (status === 'Published' || status === 'Active') {
      const targetStudents = students.slice(0, 12);
      for (let s = 0; s < targetStudents.length; s++) {
        const stu = targetStudents[s];
        const responses: Record<string, string> = {};
        let correct = 0;
        let incorrect = 0;
        let unanswered = 0;
        for (const snap of snapshots) {
          const r = rand();
          if (r < 0.1) {
            unanswered++;
          } else if (r < 0.75) {
            responses[snap.questionId] = snap.correctAnswer;
            correct++;
          } else {
            const wrongOpt = snap.options.find((o) => o.id !== snap.correctAnswer)?.id ?? '0';
            responses[snap.questionId] = wrongOpt;
            incorrect++;
          }
        }
        const obtained = correct * 4 - incorrect * 1;
        const attempted = correct + incorrect;
        testAttempts.push({
          ...base(`atm-${tId}-${stu.id}`),
          testId: tId,
          studentId: stu.id,
          batchId: enrolments.find((e) => e.studentId === stu.id)?.batchId ?? activeBatches[0].id,
          attemptNo: 1,
          startedAt: addDaysISO(BRAND.demoReferenceDate, -randInt(2, 18)) + 'T10:00:00.000Z',
          deadlineAt: addDaysISO(BRAND.demoReferenceDate, -randInt(2, 18)) + 'T10:25:00.000Z',
          submittedAt: addDaysISO(BRAND.demoReferenceDate, -randInt(2, 18)) + 'T10:21:00.000Z',
          responses,
          markedForReview: [],
          visitedIds: snapshots.map((q) => q.questionId),
          status: 'Evaluated',
          obtainedMarks: obtained,
          maxMarks,
          correctCount: correct,
          incorrectCount: incorrect,
          unansweredCount: unanswered,
          pendingEvaluationCount: 0,
          accuracyPercent: attempted > 0 ? Number(((correct / attempted) * 100).toFixed(1)) : 0,
          attemptRatePercent: Number(((attempted / snapshots.length) * 100).toFixed(1)),
          scorePercent: Number(((obtained / maxMarks) * 100).toFixed(1)),
          resultStatus: 'Published',
        });
      }
    }
  }

  // 13. Fee Structures, Expenses, Renewals, Refunds, Payroll
  const feeStructures: FeeStructure[] = courses.map((c, idx) => ({
    ...base(`fs-${padNum(idx + 1, 2)}`),
    code: `FS-${c.code}-26`,
    courseId: c.id,
    branchId: branches[idx % branches.length].id,
    academicSession: BRAND.defaultInstitute.academicSession,
    category: 'Course tuition fee',
    amountPaise: c.standardFeePaise,
    effectiveDate: '2026-04-01',
    dueRule: '55% on admission, 45% within 45 days',
    refundable: false,
    mandatory: true,
    version: 1,
    status: 'Active',
  }));

  const expenses: Expense[] = [];
  const expCats = ['Faculty salary', 'Classroom rent', 'Electricity', 'Internet', 'Marketing', 'Printing', 'Study material purchases', 'Maintenance'];
  for (let i = 1; i <= 48; i++) {
    const br = branches[(i - 1) % branches.length];
    const eDate = addDaysISO(BRAND.demoReferenceDate, -randInt(1, 150));
    const cat = expCats[(i - 1) % expCats.length];
    expenses.push({
      ...base(`exp-${padNum(i, 3)}`),
      voucherNo: `VCH-26-${padNum(i, 3)}`,
      date: eDate,
      branchId: br.id,
      category: cat,
      vendor: `${br.city} ${cat} Vendor`,
      description: `Monthly operating expense for ${cat.toLowerCase()}`,
      amountPaise: cat === 'Classroom rent' ? randInt(60, 120) * 100000 : cat === 'Faculty salary' ? randInt(120, 260) * 100000 : randInt(8, 45) * 100000,
      method: pick(['Bank transfer', 'UPI', 'Cheque']),
      reference: `EXP-REF-${padNum(i, 4)}`,
      enteredBy: 'Vigneshwaran M',
      status: 'Approved',
    });
  }

  const renewals: RenewalRequest[] = students.slice(200, 214).map((stu, idx) => {
    const enr = enrolments.find((e) => e.studentId === stu.id)!;
    const pkg = coursePackages.find((p) => p.courseId === enr.courseId)!;
    return {
      ...base(`ren-${padNum(idx + 1, 3)}`),
      studentId: stu.id,
      enrolmentId: enr.id,
      courseId: enr.courseId,
      branchId: stu.branchId,
      existingEndDate: addDaysISO(BRAND.demoReferenceDate, randInt(-5, 25)),
      newPackageId: pkg.id,
      newStartDate: addDaysISO(BRAND.demoReferenceDate, 15),
      newEndDate: addDaysISO(BRAND.demoReferenceDate, 195),
      renewalFeePaise: Math.round(pkg.baseFeePaise * 0.8),
      discountPaise: 200000,
      assignedCounsellor: counsellors[idx % counsellors.length],
      status: idx < 4 ? 'Upcoming' : idx < 9 ? 'Contact Pending' : 'Interested',
    };
  });

  const refunds: RefundRecord[] = [
    {
      ...base('ref-001'),
      refundNo: 'REF-26-0001',
      studentId: students[218].id,
      branchId: students[218].branchId,
      requestedPaise: 1200000,
      approvedPaise: 850000,
      reason: 'Relocation to another state',
      refundDate: addDaysISO(BRAND.demoReferenceDate, -10),
      methodRef: 'NEFT-DEMO-9012',
      status: 'Recorded',
    },
    {
      ...base('ref-002'),
      refundNo: 'REF-26-0002',
      studentId: students[219].id,
      branchId: students[219].branchId,
      requestedPaise: 900000,
      approvedPaise: 0,
      reason: 'Course withdrawal requested within grace period',
      status: 'Under Review',
    },
  ];

  const payroll: PayrollRecord[] = staff.slice(0, 15).map((s, idx) => {
    const hrs = s.salaryType === 'Hourly' ? randInt(32, 60) : 0;
    const baseE = s.baseSalaryPaise;
    const hourlyE = hrs * s.hourlyRatePaise;
    const inc = idx % 3 === 0 ? 250000 : 0;
    const ded = idx % 4 === 0 ? 150000 : 0;
    return {
      ...base(`prl-${padNum(idx + 1, 3)}`),
      payrollNo: `PAY-2612-${padNum(idx + 1, 3)}`,
      staffId: s.id,
      branchId: s.branchId,
      monthLabel: '2026-12',
      eligibleHours: hrs,
      baseEarningsPaise: baseE,
      hourlyEarningsPaise: hourlyE,
      incentivesPaise: inc,
      deductionsPaise: ded,
      netSalaryPaise: baseE + hourlyE + inc - ded,
      paidDate: idx < 10 ? addDaysISO(BRAND.demoReferenceDate, -5) : undefined,
      status: idx < 10 ? 'Paid' : idx < 13 ? 'Approved' : 'Draft',
    };
  });

  // 14. Referrals, Inventory, Vendors, Hostel, Support, Certificates, Announcements, Notifications, Approvals, Events
  const referrals: ReferralRecord[] = Array.from({ length: 18 }, (_, i) => {
    const br = branches[i % branches.length];
    const course = courses[i % courses.length];
    const admitted = i < 10;
    return {
      ...base(`rfr-${padNum(i + 1, 3)}`),
      referralCode: `REF-${padNum(100 + i, 3)}`,
      referrerType: i % 3 === 0 ? 'Student' : i % 3 === 1 ? 'Alumni' : 'Guardian',
      referrerName: fullName(),
      referredName: fullName(),
      courseId: course.id,
      branchId: br.id,
      referralDate: addDaysISO(BRAND.demoReferenceDate, -randInt(5, 80)),
      rewardPaise: 150000,
      admissionStatus: admitted ? 'Admitted' : 'Pending',
      rewardStatus: admitted ? (i < 6 ? 'Approved' : 'Pending') : 'Pending',
    };
  });

  const vendors: Vendor[] = [
    { ...base('vnd-01'), code: 'VND-01', companyName: 'Kongu Print & Publications', contactPerson: 'Selvakumar V', phone: '+91 90001 11101', email: 'orders@konguprint.demo', address: 'Erode, TN', category: 'Printed books', paymentTerms: 'Net 30', status: 'Active' },
    { ...base('vnd-02'), code: 'VND-02', companyName: 'Salem Stationery Mart', contactPerson: 'Raghavendra P', phone: '+91 90001 11102', email: 'sales@salemmart.demo', address: 'Salem, TN', category: 'Stationery', paymentTerms: 'Net 15', status: 'Active' },
    { ...base('vnd-03'), code: 'VND-03', companyName: 'Kovai EduTech Supplies', contactPerson: 'Gayathri S', phone: '+91 90001 11103', email: 'support@kovaiedu.demo', address: 'Coimbatore, TN', category: 'Learning kits', paymentTerms: 'Advance 50%', status: 'Active' },
  ];

  const inventoryItems: InventoryItem[] = [];
  const inventoryTx: InventoryTransaction[] = [];
  const invCats: InventoryItem['category'][] = ['Printed books', 'Course modules', 'Practice workbooks', 'Mock test papers', 'Learning kits', 'Stationery'];
  for (let i = 1; i <= 24; i++) {
    const br = branches[(i - 1) % branches.length];
    const course = courses[(i - 1) % courses.length];
    const stock = i % 5 === 0 ? randInt(4, 12) : randInt(30, 140);
    const id = `inv-${padNum(i, 3)}`;
    inventoryItems.push({
      ...base(id),
      code: `INV-${padNum(i, 3)}`,
      name: `${course.code} ${invCats[i % invCats.length]}`,
      category: invCats[i % invCats.length],
      courseId: course.id,
      sku: `SKU-${course.code}-${i}`,
      unit: 'Units',
      purchaseCostPaise: randInt(120, 480) * 100,
      sellingPricePaise: randInt(250, 750) * 100,
      stockQty: stock,
      minStockQty: 20,
      location: `${br.city} Store Rack ${(i % 6) + 1}`,
      branchId: br.id,
      status: 'Active',
    });
    inventoryTx.push({
      ...base(`itx-${padNum(i, 3)}`),
      itemId: id,
      branchId: br.id,
      type: 'Purchase receipt',
      quantity: stock + 10,
      vendorId: vendors[i % vendors.length].id,
      reference: `GRN-26-${padNum(i, 3)}`,
      date: addDaysISO(BRAND.demoReferenceDate, -30),
      notes: 'Opening stock receipt',
    });
  }

  const hostelRooms: HostelRoom[] = [
    { ...base('hrm-01'), hostelName: 'Poeage Scholars Residency (Salem)', branchId: 'br-salem', floor: 'First Floor', roomNo: '101', roomType: 'AC Twin', capacity: 2, occupiedBeds: 2, monthlyFeePaise: 650000, facilities: ['AC', 'Study Desk', 'Wi-Fi', 'Attached Bath'], status: 'Full' },
    { ...base('hrm-02'), hostelName: 'Poeage Scholars Residency (Salem)', branchId: 'br-salem', floor: 'First Floor', roomNo: '102', roomType: 'Non-AC Triple', capacity: 3, occupiedBeds: 2, monthlyFeePaise: 420000, facilities: ['Study Desk', 'Wi-Fi', 'Locker'], status: 'Available' },
    { ...base('hrm-03'), hostelName: 'Poeage Girls Hostel (Salem)', branchId: 'br-salem', floor: 'Second Floor', roomNo: '201', roomType: 'AC Twin', capacity: 2, occupiedBeds: 1, monthlyFeePaise: 650000, facilities: ['AC', 'Study Desk', '24x7 Warden'], status: 'Available' },
    { ...base('hrm-04'), hostelName: 'Poeage RS Puram Residency (CBE)', branchId: 'br-cbe', floor: 'First Floor', roomNo: '105', roomType: 'Non-AC Twin', capacity: 2, occupiedBeds: 1, monthlyFeePaise: 550000, facilities: ['Study Desk', 'Dining Hall', 'Wi-Fi'], status: 'Available' },
  ];

  const hostelAllocations: HostelAllocation[] = [
    { ...base('hal-01'), studentId: 'stu-0001', roomId: 'hrm-01', branchId: 'br-salem', bedLabel: 'Bed A', joiningDate: '2026-06-15', expectedVacatingDate: '2027-05-31', monthlyFeePaise: 650000, depositPaise: 1000000, status: 'Active' },
    { ...base('hal-02'), studentId: 'stu-0004', roomId: 'hrm-01', branchId: 'br-salem', bedLabel: 'Bed B', joiningDate: '2026-06-18', expectedVacatingDate: '2027-05-31', monthlyFeePaise: 650000, depositPaise: 1000000, status: 'Active' },
    { ...base('hal-03'), studentId: 'stu-0007', roomId: 'hrm-02', branchId: 'br-salem', bedLabel: 'Bed A', joiningDate: '2026-07-01', expectedVacatingDate: '2027-05-31', monthlyFeePaise: 420000, depositPaise: 600000, status: 'Active' },
  ];

  const supportTickets: SupportTicket[] = Array.from({ length: 18 }, (_, i) => {
    const stu = students[i % students.length];
    const cats: SupportTicket['category'][] = ['Academic support', 'Course access', 'Fee clarification', 'Study material', 'Batch transfer', 'Test issue'];
    return {
      ...base(`tkt-${padNum(i + 1, 3)}`),
      ticketNo: `TKT-26-${padNum(i + 1, 3)}`,
      studentId: stu.id,
      branchId: stu.branchId,
      category: cats[i % cats.length],
      subject: `${cats[i % cats.length]} request #${i + 1}`,
      description: 'Student requested assistance with schedule/resource access.',
      priority: i % 3 === 0 ? 'High' : 'Medium',
      assignedStaff: 'Nithya Selvam',
      resolution: i < 8 ? 'Resolved and confirmed with student.' : undefined,
      status: i < 8 ? 'Resolved' : i < 13 ? 'In Progress' : 'Open',
    };
  });

  const certificates: CertificateRecord[] = students.slice(206, 217).map((stu, i) => {
    const enr = enrolments.find((e) => e.studentId === stu.id)!;
    return {
      ...base(`crt-${padNum(i + 1, 3)}`),
      certificateNo: `CERT-26-${padNum(i + 1, 4)}`,
      studentId: stu.id,
      courseId: enr.courseId,
      branchId: stu.branchId,
      type: i % 2 === 0 ? 'Course completion' : 'Achievement',
      completionDate: addDaysISO(BRAND.demoReferenceDate, -15),
      issueDate: addDaysISO(BRAND.demoReferenceDate, -7),
      approvedBy: 'Dr. Sundaram Krishnan',
      status: i < 7 ? 'Issued' : 'Approved',
    };
  });

  const announcements: Announcement[] = [
    { ...base('ann-01'), title: 'Winter Grand Mock Test Schedule Released', body: 'All NEET, JEE, and TNPSC batches will have full-syllabus mock tests starting next week. Check the Exams module for timings.', audience: 'All users', priority: 'High', publishedDate: addDaysISO(BRAND.demoReferenceDate, -2), authorName: 'Dr. Anitha Rajendran', status: 'Published' },
    { ...base('ann-02'), title: 'Parent-Teacher Academic Review Meeting', body: 'Branches will host PTM sessions on Saturday from 10:00 AM to 01:00 PM to review attendance and test progress.', audience: 'Guardians', priority: 'Normal', publishedDate: addDaysISO(BRAND.demoReferenceDate, -5), authorName: 'Meenakshi Sundaram', status: 'Published' },
    { ...base('ann-03'), title: 'Updated Formula Sheets Available in LMS', body: 'Revised Physics, Chemistry, and Quantitative Aptitude formula sheets are now published in the Learning workspace.', audience: 'Students', priority: 'Normal', publishedDate: addDaysISO(BRAND.demoReferenceDate, -7), authorName: 'Lakshmi Narayanan', status: 'Published' },
    { ...base('ann-04'), title: 'Faculty Syllabus Review Checkpoint', body: 'Please update batch-wise topic completion before Friday evening for the monthly academic report.', audience: 'Faculty', priority: 'High', publishedDate: addDaysISO(BRAND.demoReferenceDate, -1), authorName: 'Dr. Anitha Rajendran', status: 'Published' },
  ];

  const notifications: NotificationItem[] = [
    { ...base('ntf-01'), title: 'Overdue Fee Installments', message: 'Several second-installment fee demands are past due. Review Finance > Fee Accounts.', category: 'Fee', link: '/finance/collections', read: false },
    { ...base('ntf-02'), title: 'Pending Approvals Queue', message: '6 items await administrator review across Discounts, Refunds, and Leave.', category: 'Approval', link: '/approvals', read: false },
    { ...base('ntf-03'), title: 'Upcoming Demo Classes', message: 'Demo sessions are scheduled across Salem, Erode, and Coimbatore this week.', category: 'Admission', link: '/crm/demo-classes', read: false },
    { ...base('ntf-04'), title: 'Low Stock Alert', message: '4 study material inventory items are below minimum stock threshold.', category: 'System', link: '/inventory', read: true },
  ];

  const approvals: ApprovalRequest[] = [
    { ...base('apr-01'), requestNo: 'APR-26-0001', module: 'Discount', relatedRecordId: 'dsc-001', relatedLabel: 'Merit Concession – ₹6,000', branchId: 'br-salem', requestedBy: 'Priya Venkatesh', requestDate: addDaysISO(BRAND.demoReferenceDate, -2), assignedApprover: 'Dr. Sundaram Krishnan', amountPaise: 600000, status: 'Pending' },
    { ...base('apr-02'), requestNo: 'APR-26-0002', module: 'Refund', relatedRecordId: 'ref-002', relatedLabel: 'Course Withdrawal Refund – ₹9,000', branchId: 'br-cbe', requestedBy: 'Vigneshwaran M', requestDate: addDaysISO(BRAND.demoReferenceDate, -3), assignedApprover: 'Dr. Sundaram Krishnan', amountPaise: 900000, status: 'Pending' },
    { ...base('apr-03'), requestNo: 'APR-26-0003', module: 'Payroll', relatedRecordId: 'prl-014', relatedLabel: 'December Faculty Payroll Draft', branchId: 'br-erode', requestedBy: 'Vigneshwaran M', requestDate: addDaysISO(BRAND.demoReferenceDate, -1), assignedApprover: 'Meenakshi Sundaram', amountPaise: payroll[13].netSalaryPaise, status: 'Pending' },
    { ...base('apr-04'), requestNo: 'APR-26-0004', module: 'Leave', relatedRecordId: 'stf-019', relatedLabel: 'Faculty Medical Leave (3 days)', branchId: 'br-salem', requestedBy: facultyList[18].name, requestDate: addDaysISO(BRAND.demoReferenceDate, -1), assignedApprover: 'Dr. Anitha Rajendran', status: 'Pending' },
    { ...base('apr-05'), requestNo: 'APR-26-0005', module: 'Certificate', relatedRecordId: 'crt-008', relatedLabel: 'Course Completion Certificate Batch', branchId: 'br-salem', requestedBy: 'Nithya Selvam', requestDate: addDaysISO(BRAND.demoReferenceDate, -4), assignedApprover: 'Dr. Sundaram Krishnan', status: 'Pending' },
    { ...base('apr-06'), requestNo: 'APR-26-0006', module: 'Batch Transfer', relatedRecordId: 'enr-0005', relatedLabel: 'Morning to Evening Batch Transfer', branchId: 'br-erode', requestedBy: 'Academic Coordinator', requestDate: addDaysISO(BRAND.demoReferenceDate, -2), assignedApprover: 'Meenakshi Sundaram', status: 'Pending' },
  ];

  const events: EventRecord[] = [
    { ...base('evt-01'), code: 'EVT-26-01', title: 'NEET 2027 Strategy Seminar', category: 'Seminar', branchId: 'br-salem', venue: 'Salem Seminar Hall', coordinator: 'Dr. Anitha Rajendran', startDate: addDaysISO(BRAND.demoReferenceDate, 5), endDate: addDaysISO(BRAND.demoReferenceDate, 5), capacity: 90, registeredCount: 64, status: 'Upcoming' },
    { ...base('evt-02'), code: 'EVT-26-02', title: 'TNPSC Group II Revision Workshop', category: 'Revision workshop', branchId: 'br-erode', venue: 'Erode Seminar Hall', coordinator: 'Prof. Senthil Kumar', startDate: addDaysISO(BRAND.demoReferenceDate, 9), endDate: addDaysISO(BRAND.demoReferenceDate, 10), capacity: 70, registeredCount: 48, status: 'Upcoming' },
    { ...base('evt-03'), code: 'EVT-26-03', title: 'Parent-Teacher Review Day', category: 'Parent meeting', branchId: 'br-cbe', venue: 'RS Puram Campus', coordinator: 'Prakash Narayanan', startDate: addDaysISO(BRAND.demoReferenceDate, 6), endDate: addDaysISO(BRAND.demoReferenceDate, 6), capacity: 120, registeredCount: 82, status: 'Upcoming' },
  ];

  const waitingList: WaitingListEntry[] = [
    { ...base('wl-01'), studentName: 'Rakshana Devi', phone: '+91 98421 11223', courseId: courses[1].id, preferredBatchId: activeBatches[1].id, preferredTiming: 'Morning', branchId: 'br-salem', requestedDate: addDaysISO(BRAND.demoReferenceDate, -3), priority: 'High', status: 'Waiting' },
    { ...base('wl-02'), studentName: 'Harishankar V', phone: '+91 98421 22334', courseId: courses[2].id, preferredBatchId: activeBatches[2].id, preferredTiming: 'Evening', branchId: 'br-cbe', requestedDate: addDaysISO(BRAND.demoReferenceDate, -5), priority: 'Medium', status: 'Seat Offered' },
  ];

  const studentLeaves: StudentLeave[] = [
    { ...base('slv-01'), studentId: 'stu-0002', enrolmentId: 'enr-0002', branchId: 'br-erode', startDate: addDaysISO(BRAND.demoReferenceDate, 2), endDate: addDaysISO(BRAND.demoReferenceDate, 4), reason: 'Family function', appliedDate: BRAND.demoReferenceDate, status: 'Pending' },
    { ...base('slv-02'), studentId: 'stu-0005', enrolmentId: 'enr-0005', branchId: 'br-erode', startDate: addDaysISO(BRAND.demoReferenceDate, -6), endDate: addDaysISO(BRAND.demoReferenceDate, -5), reason: 'Fever and rest', appliedDate: addDaysISO(BRAND.demoReferenceDate, -7), approvedBy: 'Dr. Anitha Rajendran', status: 'Approved' },
  ];

  const simulatedMessages: SimulatedMessage[] = [
    { ...base('msg-01'), channel: 'WhatsApp', recipient: '+91 98400 20001', templateName: 'Fee Installment Reminder', body: 'Dear Aarav Krishnan, your upcoming installment is due. Please review your fee ledger.', sentAt: NOW, status: 'Simulated Sent' },
    { ...base('msg-02'), channel: 'SMS', recipient: '+91 97890 40005', templateName: 'Demo Class Confirmation', body: 'Reminder: Your free demo session is scheduled at Poeage Aspire Coaching Academy.', sentAt: NOW, status: 'Simulated Sent' },
  ];

  const activityLogs: ActivityLog[] = [
    { ...base('act-01'), timestamp: NOW, user: 'Karthik Subramanian', role: 'Super Administrator', branchId: 'br-salem', module: 'System', action: 'Initialized Demo Data', relatedRecord: 'POEAGE-DEMO', description: 'Loaded interconnected demonstration dataset for Poeage Aspire Coaching Academy.' },
    { ...base('act-02'), timestamp: addDaysISO(BRAND.demoReferenceDate, -1) + 'T15:20:00.000Z', user: 'Priya Venkatesh', role: 'Admission Counsellor', branchId: 'br-salem', module: 'Admissions', action: 'Confirmed Admission', relatedRecord: 'POEAGE-26-0001', description: 'Converted enquiry into active student enrolment.' },
    { ...base('act-03'), timestamp: addDaysISO(BRAND.demoReferenceDate, -1) + 'T11:45:00.000Z', user: 'Vigneshwaran M', role: 'Accountant', branchId: 'br-erode', module: 'Finance', action: 'Collected Fee', relatedRecord: 'RCP-26-0001', description: 'Recorded installment payment via UPI reference.' },
  ];

  // Atomic bulk insert
  await db.transaction('rw', db.tables, async () => {
    await db.settings.put(settings);
    await db.branches.bulkPut(branches);
    await db.classrooms.bulkPut(classrooms);
    await db.courses.bulkPut(courses);
    await db.coursePackages.bulkPut(coursePackages);
    await db.subjects.bulkPut(subjects);
    await db.syllabusTopics.bulkPut(syllabusTopics);
    await db.staff.bulkPut(staff);
    await db.batches.bulkPut(batches);
    await db.campaigns.bulkPut(campaigns);
    await db.students.bulkPut(students);
    await db.enrolments.bulkPut(enrolments);
    await db.discounts.bulkPut(discounts);
    await db.feeDemands.bulkPut(feeDemands);
    await db.payments.bulkPut(payments);
    await db.enquiries.bulkPut(enquiries);
    await db.followUps.bulkPut(followUps);
    await db.counselling.bulkPut(counselling);
    await db.demoClasses.bulkPut(demoClasses);
    await db.demoRegistrations.bulkPut(demoRegistrations);
    await db.timetableSlots.bulkPut(timetableSlots);
    await db.classSessions.bulkPut(classSessions);
    await db.attendance.bulkPut(attendance);
    await db.assignments.bulkPut(assignments);
    await db.assignmentSubmissions.bulkPut(assignmentSubmissions);
    await db.doubts.bulkPut(doubts);
    await db.studyMaterials.bulkPut(studyMaterials);
    await db.lessons.bulkPut(lessons);
    await db.questions.bulkPut(questions);
    await db.testSeries.bulkPut(testSeries);
    await db.tests.bulkPut(tests);
    await db.testAttempts.bulkPut(testAttempts);
    await db.feeStructures.bulkPut(feeStructures);
    await db.expenses.bulkPut(expenses);
    await db.renewals.bulkPut(renewals);
    await db.refunds.bulkPut(refunds);
    await db.payroll.bulkPut(payroll);
    await db.referrals.bulkPut(referrals);
    await db.vendors.bulkPut(vendors);
    await db.inventoryItems.bulkPut(inventoryItems);
    await db.inventoryTx.bulkPut(inventoryTx);
    await db.hostelRooms.bulkPut(hostelRooms);
    await db.hostelAllocations.bulkPut(hostelAllocations);
    await db.supportTickets.bulkPut(supportTickets);
    await db.certificates.bulkPut(certificates);
    await db.announcements.bulkPut(announcements);
    await db.notifications.bulkPut(notifications);
    await db.approvals.bulkPut(approvals);
    await db.events.bulkPut(events);
    await db.waitingList.bulkPut(waitingList);
    await db.studentLeaves.bulkPut(studentLeaves);
    await db.simulatedMessages.bulkPut(simulatedMessages);
    await db.activityLogs.bulkPut(activityLogs);
  });
}
