import { db } from './db';
import { BRAND_CONFIG } from '@/config/brand';
import { createSeededRng } from '@/utils';
import type {
  AcademicSession,
  Achievement,
  ActivityLog,
  Announcement,
  ApplicationSettings,
  AppNotification,
  ApprovalRequest,
  Assignment,
  AssignmentSubmission,
  CalendarEvent,
  CandidateRegistration,
  Certificate,
  CertificateTemplate,
  ContentAsset,
  Course,
  CourseCategory,
  CourseEnrollment,
  CourseReview,
  CourseVersion,
  Department,
  DiscussionReply,
  DiscussionThread,
  ExamAttempt,
  Examination,
  ExamQuestionSnapshot,
  ExamTemplate,
  GradeScale,
  GroupCategory,
  GroupMembership,
  Institution,
  Instructor,
  Learner,
  LearnerGroup,
  LearningModule,
  LearningOutcome,
  LearningPath,
  LearningSession,
  Lesson,
  LessonProgress,
  LessonType,
  MarkingPolicy,
  ProjectAssessment,
  Question,
  QuestionDifficulty,
  QuestionEvaluation,
  QuestionType,
  ReassessmentRequest,
  RevisionPlan,
  Rubric,
  SessionAttendance,
  StudentDoubt,
  SupportTicket,
  TestResult,
} from '@/types/models';

const NOW_REF = new Date('2026-12-21T09:00:00.000Z');
const isoDaysFromRef = (days: number, hourOffset = 0): string => {
  const d = new Date(NOW_REF.getTime() + days * 86400000 + hourOffset * 3600000);
  return d.toISOString();
};
const dateDaysFromRef = (days: number): string => isoDaysFromRef(days).slice(0, 10);

const FIRST_NAMES = [
  'Aarav', 'Karthik', 'Priya', 'Divya', 'Vignesh', 'Ananya', 'Surya', 'Meena',
  'Arjun', 'Kavya', 'Deepak', 'Nandhini', 'Rohan', 'Swathi', 'Prakash', 'Harini',
  'Vikram', 'Keerthana', 'Sathish', 'Janani', 'Ashwin', 'Shruti', 'Balaji', 'Aishwarya',
  'Naveen', 'Subhashini', 'Manoj', 'Ramya', 'Gowtham', 'Vidya', 'Senthil', 'Pooja',
  'Dinesh', 'Bhavani', 'Raghav', 'Lavanya', 'Harish', 'Madhuri', 'Sanjay', 'Nithya',
];

const LAST_NAMES = [
  'Subramanian', 'Krishnan', 'Raman', 'Sundaram', 'Natrajan', 'Venkatesh', 'Balasubramanian',
  'Murugan', 'Iyer', 'Nair', 'Rajendran', 'Pillai', 'Selvam', 'Ganesan', 'Palani',
  'Moorthy', 'Arumugam', 'Chandran', 'Shankar', 'Prabhu', 'Srinivasan', 'Ramesh',
  'Kumar', 'Lakshmi', 'Narayanan', 'Durai', 'Pandian', 'Manickam', 'Thiyagarajan', 'Saravanan',
];

const COURSE_CATALOG = [
  { code: 'CS-101', title: 'Python Programming Fundamentals', dept: 0, cat: 'Programming', diff: 'Beginner', hours: 32, color: '#4338CA' },
  { code: 'CS-201', title: 'Full Stack Web Development', dept: 0, cat: 'Programming', diff: 'Intermediate', hours: 64, color: '#3575E2' },
  { code: 'CS-102', title: 'JavaScript Essentials', dept: 0, cat: 'Programming', diff: 'Beginner', hours: 28, color: '#06B6D4' },
  { code: 'AI-101', title: 'Artificial Intelligence Fundamentals', dept: 1, cat: 'Artificial Intelligence', diff: 'Beginner', hours: 36, color: '#6366F1' },
  { code: 'AI-201', title: 'Machine Learning Basics', dept: 1, cat: 'Artificial Intelligence', diff: 'Intermediate', hours: 48, color: '#4F46E5' },
  { code: 'DS-201', title: 'Data Science with Python', dept: 2, cat: 'Data Science', diff: 'Intermediate', hours: 52, color: '#0284C7' },
  { code: 'CS-202', title: 'SQL and Database Concepts', dept: 0, cat: 'Data Science', diff: 'Beginner', hours: 30, color: '#0D9488' },
  { code: 'CS-203', title: 'Computer Networking Fundamentals', dept: 0, cat: 'Programming', diff: 'Intermediate', hours: 34, color: '#2563EB' },
  { code: 'MA-101', title: 'Mathematics for Engineering', dept: 3, cat: 'Mathematics', diff: 'Intermediate', hours: 44, color: '#7C3AED' },
  { code: 'MA-102', title: 'Quantitative Aptitude', dept: 3, cat: 'Competitive Examination Preparation', diff: 'All Levels', hours: 30, color: '#9333EA' },
  { code: 'MA-103', title: 'Logical Reasoning', dept: 3, cat: 'Competitive Examination Preparation', diff: 'All Levels', hours: 24, color: '#A855F7' },
  { code: 'CM-101', title: 'Business Communication', dept: 5, cat: 'Communication Skills', diff: 'Beginner', hours: 22, color: '#D97706' },
  { code: 'BS-101', title: 'Digital Marketing Foundations', dept: 6, cat: 'Business Management', diff: 'Beginner', hours: 26, color: '#EA580C' },
  { code: 'BS-201', title: 'Project Management Basics', dept: 6, cat: 'Business Management', diff: 'Intermediate', hours: 30, color: '#DC2626' },
  { code: 'CS-204', title: 'Cybersecurity Awareness', dept: 0, cat: 'Corporate Training', diff: 'Beginner', hours: 18, color: '#15803D' },
  { code: 'CS-205', title: 'Introduction to Cloud Computing', dept: 0, cat: 'Programming', diff: 'Intermediate', hours: 36, color: '#0891B2' },
  { code: 'PD-101', title: 'Professional Skills Development', dept: 7, cat: 'Professional Development', diff: 'All Levels', hours: 20, color: '#059669' },
  { code: 'CM-102', title: 'Spoken English Foundation', dept: 5, cat: 'Communication Skills', diff: 'Beginner', hours: 24, color: '#CA8A04' },
  { code: 'EX-301', title: 'Competitive Examination Practice', dept: 3, cat: 'Competitive Examination Preparation', diff: 'Advanced', hours: 60, color: '#B45309' },
  { code: 'CT-101', title: 'Employee Induction Program', dept: 7, cat: 'Corporate Training', diff: 'All Levels', hours: 12, color: '#475569' },
] as const;

const QUESTION_BANK_TEMPLATES = [
  {
    subject: 'Computer Science',
    chapter: 'Python Basics',
    topic: 'Variables & Data Types',
    stem: 'Which Python data type is immutable?',
    options: ['list', 'dict', 'tuple', 'set'],
    correctIdx: 2,
    explanation: 'Tuples in Python cannot be modified after creation, unlike lists, dictionaries, and sets.',
  },
  {
    subject: 'Computer Science',
    chapter: 'Web Development',
    topic: 'HTTP & REST',
    stem: 'Which HTTP status code indicates a resource was successfully created?',
    options: ['200 OK', '201 Created', '204 No Content', '304 Not Modified'],
    correctIdx: 1,
    explanation: 'HTTP 201 Created indicates that the request has succeeded and led to the creation of one or more resources.',
  },
  {
    subject: 'Computer Science',
    chapter: 'Algorithms',
    topic: 'Time Complexity',
    stem: 'What is the worst-case time complexity of binary search on a sorted array of size n?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIdx: 1,
    explanation: 'Binary search halves the search space on each iteration, giving O(log n) worst-case complexity.',
  },
  {
    subject: 'Computer Science',
    chapter: 'Databases',
    topic: 'SQL Joins',
    stem: 'Which SQL clause filters grouped aggregate results?',
    options: ['WHERE', 'GROUP BY', 'HAVING', 'ORDER BY'],
    correctIdx: 2,
    explanation: 'HAVING filters groups created by GROUP BY, whereas WHERE filters individual rows before grouping.',
  },
  {
    subject: 'Artificial Intelligence',
    chapter: 'Machine Learning',
    topic: 'Supervised Learning',
    stem: 'Which algorithm is primarily used for classification rather than regression?',
    options: ['Linear Regression', 'Logistic Regression', 'K-Means Clustering', 'PCA'],
    correctIdx: 1,
    explanation: 'Despite its name, Logistic Regression models class probabilities using the sigmoid function for classification.',
  },
  {
    subject: 'Artificial Intelligence',
    chapter: 'Evaluation Metrics',
    topic: 'Classification Metrics',
    stem: 'Precision is defined as the ratio of true positives to which quantity?',
    options: ['TP + FN', 'TP + FP', 'TN + FP', 'Total Samples'],
    correctIdx: 1,
    explanation: 'Precision = TP / (TP + FP), measuring how many predicted positives are actually positive.',
  },
  {
    subject: 'Data Science',
    chapter: 'Statistics',
    topic: 'Central Tendency',
    stem: 'Which measure of central tendency is least affected by extreme outliers?',
    options: ['Mean', 'Median', 'Range', 'Variance'],
    correctIdx: 1,
    explanation: 'The median depends only on the middle position(s) of sorted data and is robust to outliers.',
  },
  {
    subject: 'Mathematics',
    chapter: 'Calculus',
    topic: 'Derivatives',
    stem: 'What is the derivative of f(x) = 3x² + 5x − 2 with respect to x?',
    options: ['3x + 5', '6x + 5', '6x − 2', 'x³ + 5x'],
    correctIdx: 1,
    math: '\\frac{d}{dx}(3x^2 + 5x - 2) = 6x + 5',
    explanation: 'Applying the power rule gives d/dx(3x²) = 6x, d/dx(5x) = 5, and d/dx(-2) = 0.',
  },
  {
    subject: 'Mathematics',
    chapter: 'Linear Algebra',
    topic: 'Matrices',
    stem: 'What is the determinant of the 2×2 identity matrix I₂?',
    options: ['0', '1', '2', '-1'],
    correctIdx: 1,
    math: '\\det\\begin{pmatrix}1 & 0\\\\0 & 1\\end{pmatrix} = 1',
    explanation: 'For [[1, 0], [0, 1]], ad − bc = (1)(1) − (0)(0) = 1.',
  },
  {
    subject: 'Physics',
    chapter: 'Mechanics',
    topic: 'Newton Laws',
    stem: 'Which SI unit measures force?',
    options: ['Joule', 'Watt', 'Newton', 'Pascal'],
    correctIdx: 2,
    explanation: 'Force is measured in Newtons (1 N = 1 kg·m/s²).',
  },
  {
    subject: 'Communication Skills',
    chapter: 'Business Writing',
    topic: 'Email Etiquette',
    stem: 'Which element makes a professional email subject line most effective?',
    options: ['Using all capital letters', 'Clear and specific summary', 'Leaving it blank', 'Adding urgent repeatedly'],
    correctIdx: 1,
    explanation: 'A concise, specific subject line helps recipients immediately understand the email purpose and priority.',
  },
  {
    subject: 'Business Studies',
    chapter: 'Project Management',
    topic: 'Agile Practices',
    stem: 'In Scrum, what is the maximum typical duration of a single Sprint?',
    options: ['1 day', '4 weeks', '12 weeks', '6 months'],
    correctIdx: 1,
    explanation: 'According to the Scrum Guide, sprints are fixed-length events of one month (4 weeks) or less.',
  },
];

export async function seedDatabase(): Promise<void> {
  const rng = createSeededRng(20261221);
  const pick = <T,>(arr: readonly T[] | T[]): T => arr[Math.floor(rng() * arr.length)];
  const int = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
  const now = NOW_REF.toISOString();
  const base = { createdAt: now, updatedAt: now, createdBy: 'system', updatedBy: 'system' };

  // 1. Settings
  const settings: ApplicationSettings = {
    id: 'default',
    institutionName: BRAND_CONFIG.demoOrganization,
    institutionTagline: BRAND_CONFIG.productTagline,
    institutionEmail: 'admin@poeagelearnexam.example',
    institutionWebsite: BRAND_CONFIG.developerWebsite,
    institutionLogoUrl: BRAND_CONFIG.developerLogoUrl,
    defaultDurationMinutes: 60,
    defaultPassingPct: 40,
    defaultNegativeMarking: true,
    defaultVideoThresholdPct: 80,
    enableAchievements: true,
    certificatePrefix: 'POEAGE-CERT',
    examPrefix: 'EXM',
    learnerPrefix: 'LRN',
    theme: 'light',
    readingScale: 1,
    tableDensity: 'normal',
    updatedAt: now,
  };

  // 2. Institutions
  const institutions: Institution[] = [
    {
      ...base,
      id: 'inst_1',
      code: 'POEAGE-TN-01',
      name: 'Poeage Digital Learning Academy',
      type: 'University',
      logoUrl: BRAND_CONFIG.developerLogoUrl,
      address: '100 Anna Salai, Guindy, Chennai, Tamil Nadu 600032, India',
      email: 'chennai@poeagelearnexam.example',
      phone: '+91 44 2000 0101',
      website: 'https://poeagetechnology.com',
      administrator: 'Dr. Aravindhan Sundaram',
      status: 'Active',
      primaryColor: '#4338CA',
    },
    {
      ...base,
      id: 'inst_2',
      code: 'POEAGE-TN-02',
      name: 'Poeage Centre for Competitive & Corporate Learning',
      type: 'Corporate Training Organization',
      logoUrl: BRAND_CONFIG.developerLogoUrl,
      address: '45 Race Course Road, Coimbatore, Tamil Nadu 641018, India',
      email: 'coimbatore@poeagelearnexam.example',
      phone: '+91 422 2000 0202',
      website: 'https://poeagetechnology.com',
      administrator: 'Prof. Meenakshi Krishnan',
      status: 'Active',
      primaryColor: '#3575E2',
    },
  ];

  // 3. Departments
  const deptSpecs = [
    { code: 'CSE', name: 'Computer Science', inst: 'inst_1', head: 'Dr. Karthik Subramanian' },
    { code: 'AI', name: 'Artificial Intelligence', inst: 'inst_1', head: 'Dr. Priya Natarajan' },
    { code: 'DS', name: 'Data Science', inst: 'inst_1', head: 'Dr. Vignesh Iyer' },
    { code: 'MAT', name: 'Mathematics', inst: 'inst_1', head: 'Prof. Nandhini Raman' },
    { code: 'PHY', name: 'Physics', inst: 'inst_1', head: 'Dr. Prakash Murugan' },
    { code: 'COM', name: 'Communication Skills', inst: 'inst_2', head: 'Prof. Swathi Nair' },
    { code: 'BUS', name: 'Business Studies', inst: 'inst_2', head: 'Dr. Deepak Venkatesh' },
    { code: 'PRO', name: 'Professional Development', inst: 'inst_2', head: 'Ms. Ananya Balasubramanian' },
  ];
  const departments: Department[] = deptSpecs.map((d, i) => ({
    ...base,
    id: `dept_${i + 1}`,
    code: d.code,
    name: d.name,
    institutionId: d.inst,
    headName: d.head,
    description: `Academic department for ${d.name} programs, courses, and assessments.`,
    status: 'Active',
  }));

  // 4. Academic Sessions
  const academicSessions: AcademicSession[] = [
    { ...base, id: 'sess_1', name: '2025–2026', institutionId: 'inst_1', startDate: '2025-06-01', endDate: '2026-05-31', status: 'Completed' },
    { ...base, id: 'sess_2', name: '2026–2027', institutionId: 'inst_1', startDate: '2026-06-01', endDate: '2027-05-31', status: 'Active' },
    { ...base, id: 'sess_3', name: '2027–2028', institutionId: 'inst_2', startDate: '2027-06-01', endDate: '2028-05-31', status: 'Upcoming' },
  ];

  // 5. Instructors (35)
  const instructors: Instructor[] = Array.from({ length: 35 }, (_, i) => {
    const fn = FIRST_NAMES[i % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 3) % LAST_NAMES.length];
    const dept = departments[i % departments.length];
    return {
      ...base,
      id: `instr_${i + 1}`,
      instructorCode: `INS-${String(i + 1).padStart(3, '0')}`,
      name: `${i % 3 === 0 ? 'Dr.' : 'Prof.'} ${fn} ${ln}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i + 1}@poeagelearnexam.example`,
      phone: `+91 98400 ${String(10000 + i * 17).slice(0, 5)}`,
      institutionId: dept.institutionId,
      departmentId: dept.id,
      specialization: dept.name,
      qualification: i % 3 === 0 ? 'Ph.D.' : 'M.Tech / M.Sc',
      experienceYears: int(3, 18),
      availability: i % 11 === 0 ? 'Limited' : 'Available',
      roleLabel: i < 5 ? 'Lead Instructor' : i < 20 ? 'Faculty' : 'Subject Expert',
      status: 'Active',
    };
  });

  // 6. Learner Groups (30)
  const groupCategories: GroupCategory[] = [
    'College semester', 'Coaching batch', 'Training cohort', 'Employee group', 'Certification group', 'Academic section',
  ];
  const learnerGroups: LearnerGroup[] = Array.from({ length: 30 }, (_, i) => {
    const dept = departments[i % departments.length];
    return {
      ...base,
      id: `grp_${i + 1}`,
      code: `GRP-${dept.code}-${String(i + 1).padStart(2, '0')}`,
      name: `${dept.name} Cohort ${String(i + 1).padStart(2, '0')}`,
      category: groupCategories[i % groupCategories.length],
      institutionId: dept.institutionId,
      departmentId: dept.id,
      sessionId: 'sess_2',
      coordinatorId: instructors[i % instructors.length].id,
      capacity: int(25, 60),
      startDate: '2026-06-15',
      endDate: '2027-05-20',
      status: 'Active',
    };
  });

  // 7. Learners (500)
  const learners: Learner[] = Array.from({ length: 500 }, (_, i) => {
    const fn = FIRST_NAMES[i % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 7 + Math.floor(i / 40)) % LAST_NAMES.length];
    const grp = learnerGroups[i % learnerGroups.length];
    const statusPool: Learner['status'][] = ['Active', 'Active', 'Active', 'Active', 'Pending Enrollment', 'Completed', 'Temporarily Inactive'];
    return {
      ...base,
      id: `lrn_${i + 1}`,
      learnerCode: `LRN-2026-${String(i + 1).padStart(4, '0')}`,
      name: `${fn} ${ln}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}.${i + 1}@student.poeagelearnexam.example`,
      mobile: `+91 97890 ${String(10000 + i * 13).slice(0, 5)}`,
      institutionId: grp.institutionId,
      departmentId: grp.departmentId,
      groupId: grp.id,
      sessionId: 'sess_2',
      registrationDate: dateDaysFromRef(-int(30, 180)),
      educationLevel: i % 3 === 0 ? 'Undergraduate' : i % 3 === 1 ? 'Postgraduate' : 'Working Professional',
      guardianName: `${pick(FIRST_NAMES)} ${ln}`,
      guardianPhone: `+91 94440 ${String(20000 + i * 7).slice(0, 5)}`,
      status: i < 20 ? 'Active' : statusPool[i % statusPool.length],
    };
  });

  const groupMemberships: GroupMembership[] = learners.map((l) => ({
    ...base,
    id: `gm_${l.id}`,
    learnerId: l.id,
    groupId: l.groupId,
    effectiveFrom: l.registrationDate,
    status: 'Active',
  }));

  // 8. Course Categories
  const catNames = [
    { name: 'Programming', icon: 'Code2' },
    { name: 'Artificial Intelligence', icon: 'Brain' },
    { name: 'Data Science', icon: 'Database' },
    { name: 'Mathematics', icon: 'Sigma' },
    { name: 'Physics', icon: 'Atom' },
    { name: 'Communication Skills', icon: 'MessageSquare' },
    { name: 'Business Management', icon: 'Briefcase' },
    { name: 'Professional Development', icon: 'TrendingUp' },
    { name: 'Competitive Examination Preparation', icon: 'Target' },
    { name: 'Corporate Training', icon: 'Building2' },
  ];
  const courseCategories: CourseCategory[] = catNames.map((c, i) => ({
    ...base,
    id: `cat_${i + 1}`,
    name: c.name,
    parentId: null,
    description: `Structured learning programs and courses in ${c.name}.`,
    icon: c.icon,
    displayOrder: i + 1,
    status: 'Active',
  }));

  const findCatId = (name: string) => courseCategories.find((c) => c.name === name)?.id ?? 'cat_1';

  // 9. Courses (20), Versions, Reviews, Modules (100), Lessons (300)
  const courses: Course[] = [];
  const courseVersions: CourseVersion[] = [];
  const courseReviews: CourseReview[] = [];
  const modules: LearningModule[] = [];
  const lessons: Lesson[] = [];
  const lessonTypes: LessonType[] = ['rich_text', 'video', 'pdf', 'math', 'audio', 'interactive'];

  COURSE_CATALOG.forEach((c, idx) => {
    const courseId = `crs_${idx + 1}`;
    const dept = departments[c.dept];
    const instr = instructors[idx % instructors.length];
    const status = idx === 18 ? 'Under Review' : idx === 19 ? 'Draft' : 'Published';
    courses.push({
      ...base,
      id: courseId,
      code: c.code,
      title: c.title,
      shortDescription: `Comprehensive mastery program covering core principles and applied assessments for ${c.title}.`,
      description: `${c.title} equips learners with structured lessons, worked examples, practice quizzes, hands-on assignments, and proctored-style local evaluations designed for Poeage Digital Learning Academy.`,
      categoryId: findCatId(c.cat),
      institutionId: dept.institutionId,
      departmentId: dept.id,
      thumbnailColor: c.color,
      instructorId: instr.id,
      difficulty: c.diff as Course['difficulty'],
      estimatedHours: c.hours,
      objectives: [
        `Understand the foundational concepts of ${c.title}`,
        `Apply practical techniques through guided assignments`,
        `Evaluate readiness using chapter quizzes and formal assessments`,
      ],
      prerequisites: idx > 3 ? ['Basic analytical thinking', 'Foundational computer literacy'] : ['None'],
      targetAudience: 'Undergraduate students, competitive exam candidates, and professionals',
      learningMode: idx % 3 === 0 ? 'Self-paced' : idx % 3 === 1 ? 'Blended learning' : 'Instructor-led',
      language: idx % 7 === 0 ? 'English / Tamil' : 'English',
      completionThreshold: 80,
      enrollmentType: 'Open',
      enrollmentLimit: 120,
      availabilityStart: '2026-06-01',
      availabilityEnd: '2027-05-31',
      certificateAvailable: true,
      currentVersion: 1,
      status,
    });

    courseVersions.push({
      ...base,
      id: `cv_${idx + 1}_1`,
      courseId,
      versionNumber: 1,
      summary: 'Initial academic release for session 2026–2027',
      snapshotTitle: c.title,
      isPublished: status === 'Published',
      publishedAt: status === 'Published' ? isoDaysFromRef(-120) : null,
      status,
    });

    if (status === 'Published') {
      courseReviews.push({
        ...base,
        id: `cr_${idx + 1}`,
        courseId,
        courseVersion: 1,
        reviewerId: instructors[(idx + 3) % instructors.length].id,
        reviewDate: isoDaysFromRef(-125),
        qualityComments: 'Curriculum objectives, lessons, and assessments are well aligned.',
        accessibilityComments: 'Clear headings and readable mathematical expressions verified.',
        decision: 'Approved',
      });
    }

    // 5 modules per course = 100 modules
    for (let m = 0; m < 5; m++) {
      const modId = `mod_${idx + 1}_${m + 1}`;
      modules.push({
        ...base,
        id: modId,
        courseId,
        courseVersion: 1,
        sectionTitle: m < 3 ? 'Core Curriculum' : 'Applied Practice & Review',
        title: `Module ${m + 1}: ${['Foundations & Context', 'Core Principles', 'Hands-On Techniques', 'Case Studies & Analysis', 'Revision & Capstone'][m]}`,
        description: `Structured module exploring key concepts of ${c.title}.`,
        objectives: [`Master section ${m + 1} outcomes`, 'Complete all required learning activities'],
        displayOrder: m + 1,
        isRequired: true,
        unlockRule: m === 0 ? 'immediate' : 'previous_completed',
      });

      // 3 lessons per module = 300 lessons
      for (let l = 0; l < 3; l++) {
        const lType = lessonTypes[(idx + m + l) % lessonTypes.length];
        const lessonId = `les_${idx + 1}_${m + 1}_${l + 1}`;
        lessons.push({
          ...base,
          id: lessonId,
          courseId,
          moduleId: modId,
          title: `${m + 1}.${l + 1} ${['Overview & Learning Goals', 'Concept Deep Dive', 'Worked Example & Practice'][l]}`,
          type: lType,
          description: `Interactive ${lType.replace('_', ' ')} lesson for ${c.title}.`,
          content: `<h3>${c.title} — Module ${m + 1}, Lesson ${l + 1}</h3><p>This lesson introduces essential principles with clear step-by-step explanations and structured examples tailored for learners in the 2026–2027 academic session.</p><ul><li>Review key definitions and core formulas carefully.</li><li>Work through the practice scenarios before marking this lesson complete.</li><li>Save personal notes or bookmark key concepts for revision.</li></ul>`,
          mathExpression: lType === 'math' || idx === 8 ? 'E = \\frac{1}{n} \\sum_{i=1}^{n} (y_i - \\hat{y}_i)^2' : undefined,
          estimatedMinutes: int(15, 45),
          displayOrder: l + 1,
          completionRequirement: lType === 'video' ? 'playback_threshold' : 'mark_complete',
          playbackThresholdPct: 80,
          isRequired: true,
        });
      }
    }
  });

  // 10. Content Assets (150)
  const assetTypes: ContentAsset['assetType'][] = ['PDF', 'Video', 'Audio', 'Presentation', 'Document', 'Image', 'Spreadsheet', 'Worksheet'];
  const contentAssets: ContentAsset[] = Array.from({ length: 150 }, (_, i) => {
    const aType = assetTypes[i % assetTypes.length];
    const course = courses[i % courses.length];
    return {
      ...base,
      id: `ast_${i + 1}`,
      code: `AST-${String(i + 1).padStart(3, '0')}`,
      title: `${course.title.split(' ').slice(0, 2).join(' ')} ${aType} Resource #${i + 1}`,
      description: `Reference ${aType.toLowerCase()} study material mapped to ${course.code}.`,
      assetType: aType,
      fileName: `${course.code.toLowerCase()}_resource_${i + 1}.${aType === 'PDF' ? 'pdf' : aType === 'Video' ? 'mp4' : aType === 'Audio' ? 'mp3' : aType === 'Spreadsheet' ? 'xlsx' : 'docx'}`,
      fileSizeBytes: int(120000, 12000000),
      mimeType: aType === 'PDF' ? 'application/pdf' : 'application/octet-stream',
      ownerId: instructors[i % instructors.length].id,
      institutionId: course.institutionId,
      category: courseCategories[(i % courseCategories.length)].name,
      tags: [course.code, aType.toLowerCase(), '2026-27'],
      version: 1,
      status: 'Active',
    };
  });

  // 11. Learning Paths (10)
  const pathNames = [
    'Full Stack Development',
    'Artificial Intelligence Fundamentals',
    'Data Science Essentials',
    'Digital Marketing Foundations',
    'Competitive Examination Foundation',
    'Business Communication Track',
    'Employee Induction & Compliance',
    'Cybersecurity Awareness Path',
    'Cloud & Networking Specialist',
    'Analytical Reasoning Mastery',
  ];
  const learningPaths: LearningPath[] = pathNames.map((name, i) => {
    const cIds = [courses[i % 20].id, courses[(i + 1) % 20].id, courses[(i + 2) % 20].id];
    return {
      ...base,
      id: `lp_${i + 1}`,
      code: `LP-${String(i + 1).padStart(2, '0')}`,
      title: name,
      description: `Sequential multi-course learning journey designed for structured mastery in ${name}.`,
      institutionId: i % 2 === 0 ? 'inst_1' : 'inst_2',
      categoryId: courseCategories[i % courseCategories.length].id,
      targetAudience: 'Enrolled learners seeking guided certification',
      estimatedHours: int(60, 140),
      courseIds: cIds,
      requiredCourseIds: cIds.slice(0, 2),
      completionCriteria: 'Complete all required courses with at least 80% progress and pass final assessments.',
      status: 'Published',
    };
  });

  // 12. Course Enrollments (900) & Lesson Progress
  const enrollments: CourseEnrollment[] = [];
  const lessonProgress: LessonProgress[] = [];
  const enrollmentSet = new Set<string>();
  let enrIdx = 0;
  for (let i = 0; i < 900; i++) {
    const lrn = learners[i % learners.length];
    const course = courses[(i * 3 + Math.floor(i / 20)) % 18]; // published courses
    const key = `${lrn.id}_${course.id}`;
    if (enrollmentSet.has(key)) continue;
    enrollmentSet.add(key);
    enrIdx++;

    const courseLessons = lessons.filter((l) => l.courseId === course.id);
    const totalReq = courseLessons.length;
    const isCompleted = i % 5 === 0;
    const isExpiring = i % 17 === 0 && !isCompleted;
    const isPending = i % 23 === 0 && !isCompleted;
    const completedCount = isCompleted ? totalReq : isPending ? 0 : int(1, Math.max(1, totalReq - 2));
    const progressPct = totalReq > 0 ? Math.round((completedCount / totalReq) * 100) : 0;

    const enrollment: CourseEnrollment = {
      ...base,
      id: `enr_${enrIdx}`,
      enrollmentCode: `ENR-2026-${String(enrIdx).padStart(4, '0')}`,
      learnerId: lrn.id,
      courseId: course.id,
      courseVersion: 1,
      institutionId: lrn.institutionId,
      groupId: lrn.groupId,
      instructorId: course.instructorId,
      enrolledDate: dateDaysFromRef(-int(15, 140)),
      accessStartDate: dateDaysFromRef(-int(15, 140)),
      accessEndDate: isExpiring ? dateDaysFromRef(int(3, 10)) : dateDaysFromRef(int(60, 180)),
      enrollmentType: i % 4 === 0 ? 'Group' : i % 3 === 0 ? 'Admin' : 'Self',
      progressPct,
      completedLessonsCount: completedCount,
      totalRequiredLessons: totalReq,
      lastAccessedAt: isPending ? null : isoDaysFromRef(-int(0, 14)),
      completedAt: isCompleted ? isoDaysFromRef(-int(1, 30)) : null,
      status: isCompleted ? 'Completed' : isPending ? 'Pending' : 'Active',
    };
    enrollments.push(enrollment);

    // Seed lesson progress records for first 250 enrollments to keep IndexedDB fast
    if (enrIdx <= 250) {
      for (let k = 0; k < Math.min(completedCount, totalReq); k++) {
        lessonProgress.push({
          ...base,
          id: `lp_${enrollment.id}_${k}`,
          enrollmentId: enrollment.id,
          learnerId: lrn.id,
          courseId: course.id,
          lessonId: courseLessons[k].id,
          startedAt: isoDaysFromRef(-int(10, 60)),
          lastAccessedAt: isoDaysFromRef(-int(0, 10)),
          completedAt: isoDaysFromRef(-int(0, 9)),
          completionStatus: 'Completed',
          playbackPositionSec: 0,
          trackedDurationSec: int(300, 1800),
        });
      }
    }
  }

  // 13. Learning Sessions (100) & Attendance
  const learningSessions: LearningSession[] = Array.from({ length: 100 }, (_, i) => {
    const course = courses[i % 18];
    const grp = learnerGroups[i % learnerGroups.length];
    const dayOffset = i - 60;
    return {
      ...base,
      id: `ls_${i + 1}`,
      code: `CLS-${String(i + 1).padStart(3, '0')}`,
      title: `${course.title} — Live Session ${Math.floor(i / 18) + 1}`,
      courseId: course.id,
      instructorId: course.instructorId,
      groupId: grp.id,
      date: dateDaysFromRef(dayOffset),
      startTime: `${String(9 + (i % 6)).padStart(2, '0')}:00`,
      endTime: `${String(10 + (i % 6)).padStart(2, '0')}:30`,
      mode: i % 3 === 0 ? 'Online meeting reference' : i % 3 === 1 ? 'Hybrid' : 'In-person',
      meetingUrl: i % 3 === 0 ? 'https://meet.example.com/poeage-session-demo' : undefined,
      resources: [`Slides ${i + 1}.pdf`, `Worksheet ${i + 1}.pdf`],
      feedbackCount: dayOffset < 0 ? int(8, 28) : 0,
      avgRating: dayOffset < 0 ? Number((3.8 + rng() * 1.1).toFixed(1)) : 0,
      status: dayOffset < 0 ? 'Completed' : dayOffset === 0 ? 'In Progress' : 'Scheduled',
    };
  });

  const sessionAttendance: SessionAttendance[] = [];
  for (let s = 0; s < 60; s++) {
    const sess = learningSessions[s];
    const groupLearners = learners.filter((l) => l.groupId === sess.groupId).slice(0, 20);
    for (const l of groupLearners) {
      const r = rng();
      sessionAttendance.push({
        ...base,
        id: `att_${sess.id}_${l.id}`,
        sessionId: sess.id,
        learnerId: l.id,
        courseId: sess.courseId,
        attendanceStatus: r < 0.78 ? 'Present' : r < 0.88 ? 'Late' : r < 0.94 ? 'Excused' : 'Absent',
        recordedBy: sess.instructorId,
        recordedAt: isoDaysFromRef(s - 60, 2),
      });
    }
  }

  // 14. Question Bank (1,200 validated original questions)
  const difficulties: QuestionDifficulty[] = ['Easy', 'Moderate', 'Difficult', 'Expert'];
  const qTypes: QuestionType[] = [
    'single_mcq', 'single_mcq', 'single_mcq', 'multiple_mcq', 'true_false',
    'numerical', 'fill_blank', 'short_answer', 'descriptive', 'matching', 'ordering',
  ];
  const questions: Question[] = Array.from({ length: 1200 }, (_, i) => {
    const tpl = QUESTION_BANK_TEMPLATES[i % QUESTION_BANK_TEMPLATES.length];
    const qType = i < 40 ? qTypes[i % qTypes.length] : i % 10 === 0 ? 'descriptive' : i % 7 === 0 ? 'multiple_mcq' : i % 8 === 0 ? 'true_false' : i % 9 === 0 ? 'numerical' : 'single_mcq';
    const diff = difficulties[i % difficulties.length];
    const qId = `q_${i + 1}`;
    const variant = Math.floor(i / QUESTION_BANK_TEMPLATES.length) + 1;

    if (qType === 'true_false') {
      return {
        ...base,
        id: qId,
        code: `Q-${String(i + 1).padStart(4, '0')}`,
        title: `${tpl.topic} — True/False #${variant}`,
        content: `Statement ${variant}: In ${tpl.topic}, "${tpl.options[tpl.correctIdx]}" is the correct answer to: ${tpl.stem}`,
        institutionId: 'inst_1',
        subject: tpl.subject,
        chapter: tpl.chapter,
        topic: tpl.topic,
        type: 'true_false',
        difficulty: diff,
        options: [
          { id: `${qId}_t`, text: 'True', isCorrect: true },
          { id: `${qId}_f`, text: 'False', isCorrect: false },
        ],
        correctAnswer: true,
        explanation: tpl.explanation,
        positiveMarks: 1,
        negativeMarks: 0.25,
        suggestedTimeSec: 45,
        allowOptionShuffle: false,
        tags: [tpl.subject.toLowerCase(), tpl.topic.toLowerCase()],
        authorId: instructors[i % instructors.length].id,
        version: 1,
        reviewStatus: i % 15 === 0 ? 'Pending' : 'Approved',
        status: i % 15 === 0 ? 'Under Review' : 'Published',
      };
    }

    if (qType === 'numerical') {
      const val = (i % 12) + 2;
      return {
        ...base,
        id: qId,
        code: `Q-${String(i + 1).padStart(4, '0')}`,
        title: `${tpl.topic} — Numerical Problem #${variant}`,
        content: `Compute the value of x if 2x + ${val} = ${val * 3}.`,
        mathExpression: `2x + ${val} = ${val * 3}`,
        institutionId: 'inst_1',
        subject: 'Mathematics',
        chapter: 'Algebra',
        topic: 'Linear Equations',
        type: 'numerical',
        difficulty: diff,
        options: [],
        correctAnswer: val,
        numericalTolerance: 0.01,
        explanation: `Subtract ${val} from both sides: 2x = ${val * 2}, therefore x = ${val}.`,
        positiveMarks: 2,
        negativeMarks: 0,
        suggestedTimeSec: 90,
        tags: ['numerical', 'algebra'],
        authorId: instructors[i % instructors.length].id,
        version: 1,
        reviewStatus: 'Approved',
        status: 'Published',
      };
    }

    if (qType === 'descriptive' || qType === 'short_answer') {
      return {
        ...base,
        id: qId,
        code: `Q-${String(i + 1).padStart(4, '0')}`,
        title: `${tpl.topic} — ${qType === 'descriptive' ? 'Descriptive' : 'Short Answer'} #${variant}`,
        content: `Explain the practical significance of ${tpl.topic} within ${tpl.chapter} with one real-world example (Set ${variant}).`,
        institutionId: 'inst_1',
        subject: tpl.subject,
        chapter: tpl.chapter,
        topic: tpl.topic,
        type: qType,
        difficulty: diff,
        options: [],
        correctAnswer: tpl.explanation,
        explanation: `Expected points: clear definition of ${tpl.topic}, accurate reasoning, and a relevant example.`,
        positiveMarks: qType === 'descriptive' ? 10 : 4,
        negativeMarks: 0,
        suggestedTimeSec: qType === 'descriptive' ? 420 : 180,
        tags: [qType, tpl.subject.toLowerCase()],
        authorId: instructors[i % instructors.length].id,
        version: 1,
        reviewStatus: i % 12 === 0 ? 'Pending' : 'Approved',
        status: i % 12 === 0 ? 'Under Review' : 'Published',
      };
    }

    if (qType === 'multiple_mcq') {
      const opts = tpl.options.map((text, oi) => ({
        id: `${qId}_opt_${oi}`,
        text,
        isCorrect: oi === tpl.correctIdx || oi === (tpl.correctIdx + 1) % 4,
      }));
      return {
        ...base,
        id: qId,
        code: `Q-${String(i + 1).padStart(4, '0')}`,
        title: `${tpl.topic} — Multi-Select #${variant}`,
        content: `[Select all that apply] Regarding ${tpl.topic}: ${tpl.stem} (Primary + related option, Set ${variant})`,
        institutionId: 'inst_1',
        subject: tpl.subject,
        chapter: tpl.chapter,
        topic: tpl.topic,
        type: 'multiple_mcq',
        difficulty: diff,
        options: opts,
        correctAnswer: opts.filter((o) => o.isCorrect).map((o) => o.id),
        partialCredit: true,
        allowOptionShuffle: true,
        explanation: tpl.explanation,
        positiveMarks: 4,
        negativeMarks: 1,
        suggestedTimeSec: 90,
        tags: ['multi-mcq', tpl.subject.toLowerCase()],
        authorId: instructors[i % instructors.length].id,
        version: 1,
        reviewStatus: 'Approved',
        status: 'Published',
      };
    }

    // Default single_mcq
    const opts = tpl.options.map((text, oi) => ({
      id: `${qId}_opt_${oi}`,
      text,
      isCorrect: oi === tpl.correctIdx,
    }));
    return {
      ...base,
      id: qId,
      code: `Q-${String(i + 1).padStart(4, '0')}`,
      title: `${tpl.topic} #${variant}`,
      content: `${tpl.stem}${variant > 1 ? ` (Question Set ${variant})` : ''}`,
      mathExpression: tpl.math,
      institutionId: i % 3 === 0 ? 'inst_2' : 'inst_1',
      subject: tpl.subject,
      chapter: tpl.chapter,
      topic: tpl.topic,
      type: 'single_mcq',
      difficulty: diff,
      options: opts,
      correctAnswer: opts[tpl.correctIdx].id,
      allowOptionShuffle: true,
      explanation: tpl.explanation,
      positiveMarks: 2,
      negativeMarks: 0.5,
      suggestedTimeSec: 60,
      tags: [tpl.subject.toLowerCase(), tpl.chapter.toLowerCase()],
      authorId: instructors[i % instructors.length].id,
      version: 1,
      reviewStatus: i % 18 === 0 ? 'Pending' : 'Approved',
      status: i % 18 === 0 ? 'Under Review' : 'Published',
    };
  });

  // 15. Marking Policies & Exam Templates
  const markingPolicies: MarkingPolicy[] = [
    { ...base, id: 'mp_1', name: 'Standard Positive Only', questionType: 'all', positiveMarks: 2, incorrectPenalty: 0, unansweredScore: 0, partialCreditRule: 'none', minQuestionScore: 0, roundingDecimals: 2 },
    { ...base, id: 'mp_2', name: 'Competitive Negative (1/4)', questionType: 'single_mcq', positiveMarks: 2, incorrectPenalty: 0.5, unansweredScore: 0, partialCreditRule: 'none', minQuestionScore: -0.5, roundingDecimals: 2 },
    { ...base, id: 'mp_3', name: 'Partial Credit Multi-Select', questionType: 'multiple_mcq', positiveMarks: 4, incorrectPenalty: 1, unansweredScore: 0, partialCreditRule: 'proportional', minQuestionScore: -1, roundingDecimals: 2 },
  ];

  const examTemplateSpecs = [
    ['Standard MCQ Exam', 'Unit test', 45, 40, 40, false, 'free'],
    ['Negative Marking Mock Test', 'Mock examination', 90, 100, 45, true, 'free'],
    ['Subject Assessment', 'Internal assessment', 60, 50, 40, false, 'section_restricted'],
    ['Descriptive Examination', 'Final examination', 120, 80, 40, false, 'free'],
    ['Mixed Question Assessment', 'Midterm assessment', 90, 75, 40, true, 'free'],
    ['Numerical Reasoning Test', 'Aptitude assessment', 60, 60, 50, true, 'sequential'],
    ['Employee Training Quiz', 'Employee training assessment', 30, 20, 70, false, 'free'],
  ] as const;
  const examTemplates: ExamTemplate[] = examTemplateSpecs.map((t, i) => ({
    ...base,
    id: `tpl_${i + 1}`,
    name: t[0],
    examType: t[1],
    durationMinutes: t[2],
    totalMarks: t[3],
    passingPct: t[4],
    negativeMarking: t[5],
    navigationMode: t[6],
    attemptLimit: i === 6 ? 3 : 1,
    resultPublicationMode: i === 3 ? 'manual' : 'immediate',
    description: `Reusable demonstration template for ${t[0].toLowerCase()}.`,
  }));

  // 16. Examinations (45: published, active, upcoming, closed, practice)
  const publishedQuestions = questions.filter((q) => q.status === 'Published');
  const examinations: Examination[] = Array.from({ length: 45 }, (_, i) => {
    const course = courses[i % 18];
    const isPractice = i >= 35;
    const isUpcoming = i >= 22 && i < 30;
    const isDraft = i >= 30 && i < 35;
    const sectionAQs = publishedQuestions.slice((i * 10) % (publishedQuestions.length - 20), ((i * 10) % (publishedQuestions.length - 20)) + 8);
    const descQ = publishedQuestions.find((q) => q.type === 'descriptive') ?? publishedQuestions[0];
    const includeDesc = i % 3 === 0 && !isPractice;
    const allQs = includeDesc ? [...sectionAQs, descQ] : sectionAQs;

    const snapshots: ExamQuestionSnapshot[] = allQs.map((q, qi) => ({
      snapshotId: `snap_${i + 1}_${qi + 1}`,
      questionId: q.id,
      questionVersion: q.version,
      sectionId: includeDesc && qi === allQs.length - 1 ? `sec_${i + 1}_b` : `sec_${i + 1}_a`,
      order: qi + 1,
      code: q.code,
      title: q.title,
      content: q.content,
      mathExpression: q.mathExpression,
      type: q.type,
      difficulty: q.difficulty,
      subject: q.subject,
      topic: q.topic,
      options: q.options,
      correctAnswer: q.correctAnswer,
      numericalTolerance: q.numericalTolerance,
      acceptedAnswers: q.acceptedAnswers,
      explanation: q.explanation,
      positiveMarks: q.positiveMarks,
      negativeMarks: q.negativeMarks,
      partialCredit: q.partialCredit,
      allowOptionShuffle: q.allowOptionShuffle,
    }));

    const maxMarks = snapshots.reduce((s, q) => s + q.positiveMarks, 0);
    return {
      ...base,
      id: `exam_${i + 1}`,
      code: `EXM-2026-${String(i + 1).padStart(3, '0')}`,
      title: isPractice
        ? `${course.title} — Practice Quiz ${i - 34}`
        : `${course.title} — ${['Unit Test', 'Midterm Assessment', 'Final Examination', 'Mock Test'][i % 4]}`,
      examType: isPractice ? 'Practice quiz' : ['Unit test', 'Midterm assessment', 'Final examination', 'Mock examination'][i % 4],
      institutionId: course.institutionId,
      departmentId: course.departmentId,
      courseId: course.id,
      targetGroupIds: [learnerGroups[i % learnerGroups.length].id],
      description: `Formal assessment covering key learning outcomes of ${course.title}.`,
      instructions: 'Read every question carefully. Responses autosave locally after each selection. The timer survives browser refresh.',
      durationMinutes: isPractice ? 20 : 45,
      maxMarks,
      passingPct: 40,
      availabilityStart: isUpcoming ? isoDaysFromRef(int(3, 20)) : isoDaysFromRef(-int(5, 60)),
      availabilityEnd: isUpcoming ? isoDaysFromRef(int(25, 45)) : isoDaysFromRef(int(10, 40)),
      attemptLimit: isPractice ? 5 : 2,
      navigationMode: 'free',
      randomizeQuestions: true,
      randomizeOptions: true,
      allowNegativeMarking: i % 2 === 0,
      resultPublicationMode: includeDesc ? 'after_evaluation' : 'immediate',
      allowAnswerReview: true,
      requiresEvaluation: includeDesc,
      isPractice,
      sections: [
        {
          id: `sec_${i + 1}_a`,
          name: 'Section A — Objective Questions',
          subject: course.title,
          instructions: 'Answer all objective questions. Negative marking applies if enabled.',
          questionCount: sectionAQs.length,
          requiredCount: sectionAQs.length,
          maxMarks: sectionAQs.reduce((s, q) => s + q.positiveMarks, 0),
          isOptional: false,
          positiveMarks: 2,
          negativeMarks: i % 2 === 0 ? 0.5 : 0,
          questionIds: sectionAQs.map((q) => q.id),
        },
        ...(includeDesc
          ? [{
              id: `sec_${i + 1}_b`,
              name: 'Section B — Descriptive Response',
              subject: course.title,
              instructions: 'Provide a clear, structured written answer.',
              questionCount: 1,
              requiredCount: 1,
              maxMarks: descQ.positiveMarks,
              isOptional: false,
              positiveMarks: descQ.positiveMarks,
              negativeMarks: 0,
              questionIds: [descQ.id],
            }]
          : []),
      ],
      questionSnapshots: snapshots,
      version: 1,
      status: isDraft ? 'Draft' : 'Published',
    };
  });

  // 17. Candidate Registrations (600), Attempts (320), Evaluations, Results
  const candidateRegistrations: CandidateRegistration[] = [];
  const examAttempts: ExamAttempt[] = [];
  const questionEvaluations: QuestionEvaluation[] = [];
  const testResults: TestResult[] = [];
  const regKeys = new Set<string>();

  for (let i = 0; i < 600; i++) {
    const lrn = learners[i % 120];
    const exam = examinations[i % 22]; // published exams
    const key = `${lrn.id}_${exam.id}`;
    if (regKeys.has(key)) continue;
    regKeys.add(key);

    const regId = `reg_${candidateRegistrations.length + 1}`;
    candidateRegistrations.push({
      ...base,
      id: regId,
      candidateCode: `CND-2026-${String(candidateRegistrations.length + 1).padStart(4, '0')}`,
      learnerId: lrn.id,
      examId: exam.id,
      examVersion: 1,
      institutionId: exam.institutionId,
      groupId: lrn.groupId,
      registrationDate: dateDaysFromRef(-int(5, 30)),
      eligibilityStatus: 'Eligible',
      approvedAttemptLimit: exam.attemptLimit,
      extraTimeMinutes: i % 15 === 0 ? 15 : 0,
      centreName: i % 2 === 0 ? 'Main Block — Lab A' : 'Academic Wing — Hall 2',
      roomNumber: `R-${101 + (i % 8)}`,
      seatNumber: `S-${String((i % 40) + 1).padStart(2, '0')}`,
      registrationStatus: 'Approved',
    });

    // Generate attempts for first 320 registrations
    if (examAttempts.length < 320) {
      const attemptId = `att_ex_${examAttempts.length + 1}`;
      const snaps = exam.questionSnapshots;
      const responses: Record<string, any> = {};
      let correct = 0;
      let incorrect = 0;
      let unanswered = 0;
      let objMarks = 0;
      let hasPendingDesc = false;

      snaps.forEach((sn, si) => {
        if (sn.type === 'descriptive' || sn.type === 'short_answer') {
          responses[sn.snapshotId] = `Structured answer discussing ${sn.topic} with an applied scenario and clear reasoning.`;
          const isEvaluated = examAttempts.length % 3 !== 0;
          if (!isEvaluated) {
            hasPendingDesc = true;
          }
          questionEvaluations.push({
            ...base,
            id: `qev_${attemptId}_${si}`,
            attemptId,
            snapshotId: sn.snapshotId,
            questionId: sn.questionId,
            learnerId: lrn.id,
            examId: exam.id,
            evaluatorId: instructors[si % instructors.length].id,
            maxMarks: sn.positiveMarks,
            awardedMarks: isEvaluated ? int(Math.floor(sn.positiveMarks * 0.5), sn.positiveMarks) : null,
            penaltyApplied: 0,
            isObjective: false,
            feedback: isEvaluated ? 'Clear conceptual explanation with appropriate example.' : '',
            evaluatedAt: isEvaluated ? isoDaysFromRef(-int(1, 10)) : null,
            reviewStatus: isEvaluated ? 'Approved' : 'Pending',
          });
        } else {
          const roll = rng();
          if (roll < 0.08) {
            unanswered++;
          } else if (roll < 0.72) {
            correct++;
            objMarks += sn.positiveMarks;
            responses[sn.snapshotId] = sn.correctAnswer;
          } else {
            incorrect++;
            if (exam.allowNegativeMarking) objMarks -= sn.negativeMarks;
            responses[sn.snapshotId] = sn.options[0]?.id === sn.correctAnswer ? sn.options[1]?.id : sn.options[0]?.id;
          }
        }
      });

      const descMarks = questionEvaluations
        .filter((e) => e.attemptId === attemptId && e.awardedMarks !== null)
        .reduce((s, e) => s + (e.awardedMarks ?? 0), 0);
      const totalMarks = Math.round((objMarks + descMarks) * 100) / 100;
      const pct = exam.maxMarks > 0 ? Math.max(0, Math.round((totalMarks / exam.maxMarks) * 1000) / 10) : 0;

      const attempt: ExamAttempt = {
        ...base,
        id: attemptId,
        attemptCode: `ATM-2026-${String(examAttempts.length + 1).padStart(4, '0')}`,
        registrationId: regId,
        learnerId: lrn.id,
        examId: exam.id,
        examVersion: 1,
        seed: `seed_${attemptId}`,
        questionOrder: snaps.map((s) => s.snapshotId),
        optionOrderMap: {},
        currentQuestionIndex: 0,
        responses,
        reviewFlags: {},
        visitedFlags: {},
        startedAt: isoDaysFromRef(-int(2, 35), -1),
        allowedDurationMinutes: exam.durationMinutes,
        approvedExtraTimeMinutes: 0,
        effectiveDeadline: isoDaysFromRef(-int(2, 35), 1),
        lastSavedAt: isoDaysFromRef(-int(2, 35)),
        submittedAt: isoDaysFromRef(-int(2, 35)),
        completionReason: 'manual_submit',
        focusEventsCount: rng() < 0.15 ? 1 : 0,
        focusEvents: [],
        objectiveMarksObtained: Math.round(objMarks * 100) / 100,
        descriptiveMarksObtained: descMarks,
        totalMarksObtained: totalMarks,
        maxMarks: exam.maxMarks,
        correctCount: correct,
        incorrectCount: incorrect,
        unansweredCount: unanswered,
        status: hasPendingDesc ? 'Pending Evaluation' : 'Evaluated',
      };
      examAttempts.push(attempt);

      const grade =
        pct >= 90 ? { l: 'A+', gp: 10 } :
        pct >= 80 ? { l: 'A', gp: 9 } :
        pct >= 70 ? { l: 'B+', gp: 8 } :
        pct >= 60 ? { l: 'B', gp: 7 } :
        pct >= 50 ? { l: 'C', gp: 6 } :
        pct >= 40 ? { l: 'D', gp: 5 } : { l: 'F', gp: 0 };

      testResults.push({
        ...base,
        id: `res_${examAttempts.length}`,
        resultCode: `RES-2026-${String(examAttempts.length).padStart(4, '0')}`,
        learnerId: lrn.id,
        registrationId: regId,
        examId: exam.id,
        examVersion: 1,
        attemptId,
        maxMarks: exam.maxMarks,
        obtainedMarks: totalMarks,
        percentage: pct,
        accuracyPct: correct + incorrect > 0 ? Math.round((correct / (correct + incorrect)) * 1000) / 10 : 0,
        attemptRatePct: snaps.length > 0 ? Math.round(((snaps.length - unanswered) / snaps.length) * 1000) / 10 : 0,
        correctCount: correct,
        incorrectCount: incorrect,
        unansweredCount: unanswered,
        passStatus: hasPendingDesc ? 'Pending' : pct >= exam.passingPct ? 'Pass' : 'Fail',
        grade: hasPendingDesc ? '—' : grade.l,
        gradePoint: hasPendingDesc ? 0 : grade.gp,
        approvedBy: hasPendingDesc ? undefined : 'Results Approver',
        publishedAt: hasPendingDesc ? null : isoDaysFromRef(-int(1, 20)),
        status: hasPendingDesc ? 'Pending Evaluation' : examAttempts.length % 5 === 0 ? 'Approved' : 'Published',
      });
    }
  }

  // 18. Grade Scale
  const gradeScales: GradeScale[] = [
    {
      ...base,
      id: 'gs_default',
      name: 'Poeage Standard Percentage Scale (Demo)',
      institutionId: 'inst_1',
      isDefault: true,
      items: [
        { label: 'A+', minPct: 90, maxPct: 100, gradePoint: 10, passStatus: 'Pass', description: 'Outstanding' },
        { label: 'A', minPct: 80, maxPct: 89.99, gradePoint: 9, passStatus: 'Pass', description: 'Excellent' },
        { label: 'B+', minPct: 70, maxPct: 79.99, gradePoint: 8, passStatus: 'Pass', description: 'Very Good' },
        { label: 'B', minPct: 60, maxPct: 69.99, gradePoint: 7, passStatus: 'Pass', description: 'Good' },
        { label: 'C', minPct: 50, maxPct: 59.99, gradePoint: 6, passStatus: 'Pass', description: 'Satisfactory' },
        { label: 'D', minPct: 40, maxPct: 49.99, gradePoint: 5, passStatus: 'Pass', description: 'Pass' },
        { label: 'F', minPct: 0, maxPct: 39.99, gradePoint: 0, passStatus: 'Fail', description: 'Needs Improvement' },
      ],
    },
  ];

  // 19. Rubrics (12)
  const rubrics: Rubric[] = Array.from({ length: 12 }, (_, i) => ({
    ...base,
    id: `rub_${i + 1}`,
    code: `RUB-${String(i + 1).padStart(2, '0')}`,
    title: `${['Technical Assignment', 'Project Capstone', 'Descriptive Exam', 'Case Study'][i % 4]} Rubric #${i + 1}`,
    assessmentType: (['Assignment', 'Project', 'Descriptive Exam'] as const)[i % 3],
    description: 'Standard multi-criterion evaluation rubric for consistent grading.',
    totalMaxMarks: 20,
    criteria: [
      { id: `rc_${i}_1`, name: 'Technical Accuracy', description: 'Correctness of concepts and solutions.', maxMarks: 8, weight: 40, levels: [{ label: 'Excellent', score: 8, description: 'Fully accurate' }, { label: 'Good', score: 6, description: 'Minor gaps' }, { label: 'Needs Work', score: 3, description: 'Major errors' }] },
      { id: `rc_${i}_2`, name: 'Conceptual Understanding', description: 'Depth of reasoning and explanation.', maxMarks: 6, weight: 30, levels: [{ label: 'Excellent', score: 6, description: 'Deep mastery' }, { label: 'Good', score: 4, description: 'Solid grasp' }, { label: 'Needs Work', score: 2, description: 'Surface level' }] },
      { id: `rc_${i}_3`, name: 'Presentation & Structure', description: 'Clarity, formatting, and completeness.', maxMarks: 6, weight: 30, levels: [{ label: 'Excellent', score: 6, description: 'Well organized' }, { label: 'Good', score: 4, description: 'Clear enough' }, { label: 'Needs Work', score: 2, description: 'Disorganized' }] },
    ],
    status: 'Active',
  }));

  // 20. Assignments (80) & Submissions (320)
  const assignments: Assignment[] = Array.from({ length: 80 }, (_, i) => {
    const course = courses[i % 18];
    return {
      ...base,
      id: `asg_${i + 1}`,
      code: `ASG-${String(i + 1).padStart(3, '0')}`,
      title: `${course.title} — Assignment ${Math.floor(i / 18) + 1}`,
      courseId: course.id,
      instructorId: course.instructorId,
      groupIds: [learnerGroups[i % learnerGroups.length].id],
      instructions: `Complete the practical exercise for ${course.title} and submit your structured solution before the deadline.`,
      assignedDate: dateDaysFromRef(-int(5, 30)),
      dueDate: dateDaysFromRef(int(-5, 21)),
      maxMarks: 20,
      rubricId: rubrics[i % rubrics.length].id,
      submissionType: i % 3 === 0 ? 'file' : 'mixed',
      allowLateSubmission: true,
      status: i % 10 === 0 ? 'Closed' : 'Open',
    };
  });

  const assignmentSubmissions: AssignmentSubmission[] = Array.from({ length: 320 }, (_, i) => {
    const asg = assignments[i % assignments.length];
    const lrn = learners[i % 120];
    const evaluated = i % 3 !== 0;
    return {
      ...base,
      id: `sub_${i + 1}`,
      assignmentId: asg.id,
      learnerId: lrn.id,
      courseId: asg.courseId,
      content: `Submitted solution demonstrating core principles of ${asg.title}. Includes step-by-step analysis and references.`,
      fileName: `solution_${lrn.learnerCode.toLowerCase()}.pdf`,
      submittedAt: isoDaysFromRef(-int(1, 15)),
      isLate: i % 9 === 0,
      marksObtained: evaluated ? int(12, 20) : null,
      maxMarks: asg.maxMarks,
      feedback: evaluated ? 'Good structure and accurate problem solving.' : undefined,
      evaluatedBy: evaluated ? asg.instructorId : undefined,
      evaluatedAt: evaluated ? isoDaysFromRef(-int(0, 6)) : null,
      status: evaluated ? 'Evaluated' : i % 9 === 0 ? 'Late' : 'Submitted',
    };
  });

  // 21. Project Assessments (25)
  const projectAssessments: ProjectAssessment[] = Array.from({ length: 25 }, (_, i) => {
    const course = courses[i % 18];
    return {
      ...base,
      id: `prj_${i + 1}`,
      code: `PRJ-${String(i + 1).padStart(3, '0')}`,
      title: `${course.title} Capstone Project`,
      courseId: course.id,
      instructorId: course.instructorId,
      learnerIds: [learners[i].id, learners[i + 1].id],
      isGroupProject: i % 2 === 0,
      objectives: `Design, build, and document a real-world solution applying concepts from ${course.title}.`,
      deliverables: 'Architecture note, source demo, presentation deck, and reflection report.',
      startDate: dateDaysFromRef(-20),
      dueDate: dateDaysFromRef(int(10, 40)),
      milestones: [
        { id: `pm_${i}_1`, title: 'Proposal & Scope', dueDate: dateDaysFromRef(-10), completed: true },
        { id: `pm_${i}_2`, title: 'Mid-Point Review', dueDate: dateDaysFromRef(5), completed: i % 2 === 0 },
        { id: `pm_${i}_3`, title: 'Final Submission', dueDate: dateDaysFromRef(25), completed: false },
      ],
      maxMarks: 100,
      awardedMarks: i % 4 === 0 ? int(72, 95) : null,
      rubricId: rubrics[1].id,
      status: i % 4 === 0 ? 'Evaluated' : i % 2 === 0 ? 'In Progress' : 'Assigned',
    };
  });

  // 22. Certificate Templates & Certificates (120)
  const certificateTemplates: CertificateTemplate[] = [
    { ...base, id: 'ctpl_1', name: 'Poeage Classic Academic', title: 'Certificate of Completion', subtitle: 'This is to proudly certify that', signatoryLabel: 'Academic Director', orientation: 'landscape', primaryColor: '#4338CA', accentColor: '#06B6D4', style: 'classic', isDefault: true },
    { ...base, id: 'ctpl_2', name: 'Modern Executive', title: 'Certificate of Achievement', subtitle: 'Awarded in recognition of successful completion to', signatoryLabel: 'Examination Controller', orientation: 'landscape', primaryColor: '#18233D', accentColor: '#F59E0B', style: 'modern', isDefault: false },
    { ...base, id: 'ctpl_3', name: 'Portrait Merit', title: 'Merit Certificate', subtitle: 'Presented to', signatoryLabel: 'Program Coordinator', orientation: 'portrait', primaryColor: '#3575E2', accentColor: '#15803D', style: 'minimal', isDefault: false },
  ];

  const certificates: Certificate[] = Array.from({ length: 120 }, (_, i) => {
    const lrn = learners[i % learners.length];
    const crs = courses[i % 18];
    return {
      ...base,
      id: `cert_${i + 1}`,
      certificateNumber: `POEAGE-CERT-2026-${String(i + 1).padStart(4, '0')}`,
      referenceCode: `REF-${(100000 + i * 7919).toString(36).toUpperCase()}`,
      learnerId: lrn.id,
      learnerName: lrn.name,
      courseId: crs.id,
      courseTitle: crs.title,
      institutionId: crs.institutionId,
      templateId: certificateTemplates[i % certificateTemplates.length].id,
      completionDate: dateDaysFromRef(-int(5, 60)),
      issueDate: dateDaysFromRef(-int(1, 30)),
      approverName: 'Dr. Aravindhan Sundaram',
      status: i === 15 ? 'Revoked' : 'Issued',
      revocationReason: i === 15 ? 'Reissued with corrected learner spelling.' : undefined,
    };
  });

  // 23. Achievements
  const achievements: Achievement[] = [
    { ...base, id: 'ach_1', code: 'ACH-01', title: 'First Course Completed', description: 'Completed your first published course.', icon: 'GraduationCap', rule: 'completed_courses >= 1', awardedCount: 120 },
    { ...base, id: 'ach_2', code: 'ACH-02', title: 'First Assessment Completed', description: 'Submitted your first online examination.', icon: 'FileCheck2', rule: 'completed_exams >= 1', awardedCount: 240 },
    { ...base, id: 'ach_3', code: 'ACH-03', title: 'Learning Path Milestone', description: 'Completed all required courses in a path.', icon: 'Route', rule: 'completed_paths >= 1', awardedCount: 38 },
    { ...base, id: 'ach_4', code: 'ACH-04', title: 'Consistent Weekly Participation', description: 'Active across 4 consecutive weeks.', icon: 'Flame', rule: 'weekly_streak >= 4', awardedCount: 84 },
  ];

  // 24. Learning Outcomes, Revision Plans, Reassessment Requests
  const learningOutcomes: LearningOutcome[] = courses.slice(0, 12).flatMap((c, ci) => [
    { ...base, id: `lo_${ci}_1`, code: `LO-${c.code}-1`, courseId: c.id, description: `Explain foundational principles of ${c.title}.`, competencyCategory: 'Knowledge', targetAttainmentPct: 75, achievedPct: int(62, 92), evidenceCount: int(18, 65) },
    { ...base, id: `lo_${ci}_2`, code: `LO-${c.code}-2`, courseId: c.id, description: `Apply core techniques to solve domain problems in ${c.title}.`, competencyCategory: 'Application', targetAttainmentPct: 70, achievedPct: int(55, 88), evidenceCount: int(12, 48) },
  ]);

  const revisionPlans: RevisionPlan[] = Array.from({ length: 30 }, (_, i) => ({
    ...base,
    id: `rp_${i + 1}`,
    learnerId: learners[i].id,
    courseId: courses[i % 18].id,
    subject: departments[i % departments.length].name,
    topic: QUESTION_BANK_TEMPLATES[i % QUESTION_BANK_TEMPLATES.length].topic,
    gap: 'Accuracy below 60% in recent objective assessment.',
    suggestedAction: 'Review core lesson, retry incorrect questions, and attempt practice quiz.',
    targetDate: dateDaysFromRef(int(3, 14)),
    source: i % 2 === 0 ? 'System' : 'Instructor',
    status: i % 3 === 0 ? 'Completed' : i % 2 === 0 ? 'In Progress' : 'Pending',
  }));

  const reassessmentRequests: ReassessmentRequest[] = testResults.slice(0, 12).map((r, i) => ({
    ...base,
    id: `rr_${i + 1}`,
    code: `REA-${String(i + 1).padStart(3, '0')}`,
    learnerId: r.learnerId,
    examId: r.examId,
    resultId: r.id,
    requestType: i % 2 === 0 ? 'Marks review' : 'Descriptive answer re-evaluation',
    reason: 'Requesting verification of partial marks awarded in Section B.',
    assignedReviewerId: instructors[i % instructors.length].id,
    originalMarks: r.obtainedMarks,
    status: i < 4 ? 'Submitted' : i < 8 ? 'Under Review' : 'Closed',
  }));

  // 25. Discussions, Doubts, Announcements, Notifications, Support, Approvals
  const discussionThreads: DiscussionThread[] = Array.from({ length: 50 }, (_, i) => {
    const crs = courses[i % 18];
    const lrn = learners[i % 60];
    return {
      ...base,
      id: `thr_${i + 1}`,
      courseId: crs.id,
      authorId: lrn.id,
      authorName: lrn.name,
      title: `Question about ${crs.title} — Module ${(i % 5) + 1} concepts`,
      content: `Can someone clarify the practical approach demonstrated in Module ${(i % 5) + 1}? I want to make sure I apply the right formula in the upcoming assessment.`,
      isPinned: i < 3,
      isLocked: false,
      replyCount: 2,
      status: i % 4 === 0 ? 'Resolved' : 'Open',
    };
  });

  const discussionReplies: DiscussionReply[] = discussionThreads.flatMap((t, i) => [
    { ...base, id: `rep_${i}_1`, threadId: t.id, authorId: instructors[i % instructors.length].id, authorName: instructors[i % instructors.length].name, authorRole: 'Instructor', content: 'Great question! Focus on the worked example in Lesson 2 and compare your steps with the rubric.', isAccepted: true },
    { ...base, id: `rep_${i}_2`, threadId: t.id, authorId: learners[(i + 5) % 60].id, authorName: learners[(i + 5) % 60].name, authorRole: 'Learner', content: 'Thank you, that clarified the step I missed!' },
  ]);

  const studentDoubts: StudentDoubt[] = Array.from({ length: 40 }, (_, i) => ({
    ...base,
    id: `dbt_${i + 1}`,
    code: `DBT-${String(i + 1).padStart(3, '0')}`,
    learnerId: learners[i % 60].id,
    courseId: courses[i % 18].id,
    topic: QUESTION_BANK_TEMPLATES[i % QUESTION_BANK_TEMPLATES.length].topic,
    question: `Need help understanding the edge case in ${QUESTION_BANK_TEMPLATES[i % QUESTION_BANK_TEMPLATES.length].topic}.`,
    assignedInstructorId: instructors[i % instructors.length].id,
    resolution: i % 2 === 0 ? 'Explained with step-by-step worked example.' : undefined,
    status: i % 2 === 0 ? 'Resolved' : i % 3 === 0 ? 'Assigned' : 'Open',
  }));

  const announcements: Announcement[] = Array.from({ length: 30 }, (_, i) => ({
    ...base,
    id: `ann_${i + 1}`,
    title: `${['Upcoming Assessment Schedule', 'New Course Module Released', 'Assignment Deadline Reminder', 'Academic Session Update', 'Workshop Invitation'][i % 5]} #${Math.floor(i / 5) + 1}`,
    body: `Important institutional notice for Poeage Digital Learning Academy learners and faculty regarding the 2026–2027 academic schedule.`,
    institutionId: i % 2 === 0 ? 'inst_1' : 'inst_2',
    audience: i % 3 === 0 ? 'All Learners' : i % 3 === 1 ? 'Course' : 'All Instructors',
    publishedAt: isoDaysFromRef(-i),
    channel: i % 4 === 0 ? 'Simulated Email' : 'In-App',
    status: 'Published',
  }));

  const notifications: AppNotification[] = [
    { ...base, id: 'ntf_1', title: 'Pending Evaluations', message: 'Descriptive responses are awaiting evaluator review.', category: 'evaluation', targetRole: 'all', link: '/evaluations', isRead: false },
    { ...base, id: 'ntf_2', title: 'Courses Awaiting Approval', message: 'Competitive Examination Practice is under review.', category: 'course', targetRole: 'all', link: '/approvals', isRead: false },
    { ...base, id: 'ntf_3', title: 'Upcoming Examination Window', message: '8 examinations are scheduled to open within the next 14 days.', category: 'exam', targetRole: 'all', link: '/examinations', isRead: false },
    { ...base, id: 'ntf_4', title: 'Certificates Issued', message: '119 demonstration certificates are active in the local registry.', category: 'certificate', targetRole: 'all', link: '/certificates', isRead: true },
  ];

  const supportTickets: SupportTicket[] = Array.from({ length: 50 }, (_, i) => ({
    ...base,
    id: `tkt_${i + 1}`,
    ticketCode: `SUP-${String(i + 1).padStart(4, '0')}`,
    learnerId: learners[i % 100].id,
    institutionId: learners[i % 100].institutionId,
    category: (['Course access', 'Content issue', 'Assessment issue', 'Result clarification', 'Certificate issue', 'Assignment submission'] as const)[i % 6],
    subject: `Assistance needed with ${['lesson unlock', 'video playback', 'exam instructions', 'grade calculation', 'certificate PDF', 'file upload'][i % 6]}`,
    description: 'Learner submitted a local demonstration support inquiry for review by Student Support.',
    priority: (['Low', 'Medium', 'High', 'Urgent'] as const)[i % 4],
    assignedAgent: 'Support Desk Executive',
    resolution: i % 3 === 0 ? 'Resolved and verified with learner.' : undefined,
    status: i % 3 === 0 ? 'Resolved' : i % 4 === 0 ? 'In Progress' : 'Open',
  }));

  const approvalRequests: ApprovalRequest[] = [
    { ...base, id: 'apr_1', code: 'APR-001', module: 'Course publication', sourceId: 'crs_19', sourceTitle: 'Competitive Examination Practice', requestedBy: 'Prof. Nandhini Raman', requestDate: isoDaysFromRef(-2), assignedApprover: 'Super Administrator', status: 'Pending' },
    { ...base, id: 'apr_2', code: 'APR-002', module: 'Question approval', sourceId: 'q_18', sourceTitle: 'Batch of 60 Under-Review Questions', requestedBy: 'Question Bank Manager', requestDate: isoDaysFromRef(-1), assignedApprover: 'Content Reviewer', status: 'Pending' },
    { ...base, id: 'apr_3', code: 'APR-003', module: 'Result publication', sourceId: 'res_5', sourceTitle: 'Full Stack Web Development Midterm', requestedBy: 'Examination Controller', requestDate: isoDaysFromRef(-1), assignedApprover: 'Results Approver', status: 'Pending' },
    { ...base, id: 'apr_4', code: 'APR-004', module: 'Marks correction', sourceId: 'rr_1', sourceTitle: 'Reassessment Request REA-001', requestedBy: 'Evaluator', requestDate: isoDaysFromRef(-3), assignedApprover: 'Results Approver', status: 'Pending' },
    { ...base, id: 'apr_5', code: 'APR-005', module: 'Examination publication', sourceId: 'exam_31', sourceTitle: 'Draft Assessment Review', requestedBy: 'Examiner', requestDate: isoDaysFromRef(-4), assignedApprover: 'Examination Controller', status: 'Approved', decision: 'Approved', decisionDate: isoDaysFromRef(-2) },
  ];

  // 26. Calendar Events
  const calendarEvents: CalendarEvent[] = [
    ...examinations.slice(0, 15).map((e, i) => ({
      ...base,
      id: `cal_ex_${i + 1}`,
      title: e.title,
      category: 'Examination' as const,
      institutionId: e.institutionId,
      courseId: e.courseId,
      startDate: e.availabilityStart,
      endDate: e.availabilityEnd,
      referenceId: e.id,
    })),
    ...learningSessions.slice(55, 75).map((s, i) => ({
      ...base,
      id: `cal_ls_${i + 1}`,
      title: s.title,
      category: 'Scheduled class' as const,
      institutionId: 'inst_1',
      courseId: s.courseId,
      groupId: s.groupId,
      instructorId: s.instructorId,
      startDate: `${s.date}T${s.startTime}:00.000Z`,
      endDate: `${s.date}T${s.endTime}:00.000Z`,
      referenceId: s.id,
    })),
    ...assignments.slice(0, 10).map((a, i) => ({
      ...base,
      id: `cal_asg_${i + 1}`,
      title: `Due: ${a.title}`,
      category: 'Assignment deadline' as const,
      institutionId: 'inst_1',
      courseId: a.courseId,
      startDate: `${a.dueDate}T18:00:00.000Z`,
      endDate: `${a.dueDate}T23:59:00.000Z`,
      referenceId: a.id,
    })),
  ];

  // 27. Activity Logs
  const activityLogs: ActivityLog[] = [
    { ...base, id: 'act_1', timestamp: isoDaysFromRef(0, -2), userName: 'Super Administrator', roleId: 'super_admin', institutionId: 'inst_1', module: 'System', action: 'Initialized', recordRef: 'DEMO-2026', description: 'Poeage LearnExam360 demonstration database initialized with interconnected records.' },
    { ...base, id: 'act_2', timestamp: isoDaysFromRef(-1, -4), userName: 'Examination Controller', roleId: 'exam_controller', institutionId: 'inst_1', module: 'Examinations', action: 'Published', recordRef: 'EXM-2026-001', description: 'Published Python Programming Fundamentals Unit Test.' },
    { ...base, id: 'act_3', timestamp: isoDaysFromRef(-2, -1), userName: 'Results Approver', roleId: 'results_approver', institutionId: 'inst_1', module: 'Results', action: 'Approved', recordRef: 'RES-BATCH-12', description: 'Approved evaluated batch results for publication.' },
    { ...base, id: 'act_4', timestamp: isoDaysFromRef(-3), userName: 'Academic Coordinator', roleId: 'academic_coordinator', institutionId: 'inst_1', module: 'Certificates', action: 'Issued', recordRef: 'POEAGE-CERT-2026-0120', description: 'Issued completion certificates for eligible learners.' },
  ];

  // Bulk insert in chunks within IndexedDB
  await db.transaction(
    'rw',
    [
      db.settings, db.institutions, db.departments, db.academicSessions, db.instructors,
      db.learnerGroups, db.learners, db.groupMemberships, db.courseCategories, db.courses,
      db.courseVersions, db.courseReviews, db.modules, db.lessons, db.contentAssets,
      db.learningPaths, db.enrollments, db.lessonProgress, db.learningSessions,
      db.sessionAttendance, db.questions, db.markingPolicies, db.examTemplates,
      db.examinations, db.candidateRegistrations, db.examAttempts, db.questionEvaluations,
      db.testResults, db.gradeScales, db.rubrics, db.assignments, db.assignmentSubmissions,
      db.projectAssessments, db.certificateTemplates, db.certificates, db.achievements,
      db.learningOutcomes, db.revisionPlans, db.reassessmentRequests, db.discussionThreads,
      db.discussionReplies, db.studentDoubts, db.announcements, db.notifications,
      db.supportTickets, db.approvalRequests, db.calendarEvents, db.activityLogs,
    ],
    async () => {
      await db.settings.put(settings);
      await db.institutions.bulkPut(institutions);
      await db.departments.bulkPut(departments);
      await db.academicSessions.bulkPut(academicSessions);
      await db.instructors.bulkPut(instructors);
      await db.learnerGroups.bulkPut(learnerGroups);
      await db.learners.bulkPut(learners);
      await db.groupMemberships.bulkPut(groupMemberships);
      await db.courseCategories.bulkPut(courseCategories);
      await db.courses.bulkPut(courses);
      await db.courseVersions.bulkPut(courseVersions);
      await db.courseReviews.bulkPut(courseReviews);
      await db.modules.bulkPut(modules);
      await db.lessons.bulkPut(lessons);
      await db.contentAssets.bulkPut(contentAssets);
      await db.learningPaths.bulkPut(learningPaths);
      await db.enrollments.bulkPut(enrollments);
      await db.lessonProgress.bulkPut(lessonProgress);
      await db.learningSessions.bulkPut(learningSessions);
      await db.sessionAttendance.bulkPut(sessionAttendance);
      await db.questions.bulkPut(questions);
      await db.markingPolicies.bulkPut(markingPolicies);
      await db.examTemplates.bulkPut(examTemplates);
      await db.examinations.bulkPut(examinations);
      await db.candidateRegistrations.bulkPut(candidateRegistrations);
      await db.examAttempts.bulkPut(examAttempts);
      await db.questionEvaluations.bulkPut(questionEvaluations);
      await db.testResults.bulkPut(testResults);
      await db.gradeScales.bulkPut(gradeScales);
      await db.rubrics.bulkPut(rubrics);
      await db.assignments.bulkPut(assignments);
      await db.assignmentSubmissions.bulkPut(assignmentSubmissions);
      await db.projectAssessments.bulkPut(projectAssessments);
      await db.certificateTemplates.bulkPut(certificateTemplates);
      await db.certificates.bulkPut(certificates);
      await db.achievements.bulkPut(achievements);
      await db.learningOutcomes.bulkPut(learningOutcomes);
      await db.revisionPlans.bulkPut(revisionPlans);
      await db.reassessmentRequests.bulkPut(reassessmentRequests);
      await db.discussionThreads.bulkPut(discussionThreads);
      await db.discussionReplies.bulkPut(discussionReplies);
      await db.studentDoubts.bulkPut(studentDoubts);
      await db.announcements.bulkPut(announcements);
      await db.notifications.bulkPut(notifications);
      await db.supportTickets.bulkPut(supportTickets);
      await db.approvalRequests.bulkPut(approvalRequests);
      await db.calendarEvents.bulkPut(calendarEvents);
      await db.activityLogs.bulkPut(activityLogs);
    }
  );
}

let seedPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const count = await db.institutions.count();
    if (count === 0) {
      await seedDatabase();
    }
  })();
  return seedPromise;
}

export async function resetDemoDatabase(): Promise<void> {
  await Promise.all(db.tables.map((t) => t.clear()));
  seedPromise = null;
  await seedDatabase();
}
