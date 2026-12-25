export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'assign'
  | 'approve'
  | 'reject'
  | 'evaluate'
  | 'publish'
  | 'export'
  | 'print'
  | 'manage_settings';

export type RoleId =
  | 'super_admin'
  | 'institute_owner'
  | 'branch_manager'
  | 'franchise_coordinator'
  | 'academic_coordinator'
  | 'admission_counsellor'
  | 'receptionist'
  | 'course_trainer'
  | 'technical_instructor'
  | 'lab_instructor'
  | 'lab_admin'
  | 'it_support'
  | 'exam_coordinator'
  | 'project_evaluator'
  | 'placement_officer'
  | 'internship_coordinator'
  | 'accountant'
  | 'hr_manager'
  | 'inventory_manager'
  | 'digital_content_manager'
  | 'student_support'
  | 'student'
  | 'parent'
  | 'corporate_coordinator';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  userName: string;
  defaultRoute: string;
  branchScoped: boolean;
  description: string;
  permissions: PermissionAction[];
  visibleGroups: string[];
}

const ALL_PERMS: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'delete',
  'assign',
  'approve',
  'reject',
  'evaluate',
  'publish',
  'export',
  'print',
  'manage_settings',
];

const ALL_GROUPS = [
  'OVERVIEW',
  'ADMISSION CRM',
  'STUDENT MANAGEMENT',
  'COURSES AND PROGRAMS',
  'BATCH MANAGEMENT',
  'TRAINING MANAGEMENT',
  'COMPUTER LAB MANAGEMENT',
  'LEARNING MANAGEMENT',
  'PROJECT MANAGEMENT',
  'ATTENDANCE',
  'TESTS AND ASSESSMENTS',
  'CERTIFICATIONS',
  'FINANCE',
  'TRAINERS AND STAFF',
  'INTERNSHIPS AND PLACEMENTS',
  'CORPORATE TRAINING',
  'MARKETING AND GROWTH',
  'INVENTORY AND PROCUREMENT',
  'COMMUNICATION',
  'PORTALS',
  'REPORTS',
  'SETTINGS',
];

export const ROLES: RoleDefinition[] = [
  {
    id: 'super_admin',
    name: 'Super Administrator',
    userName: 'Aravindhan Sundaram',
    defaultRoute: '/dashboard',
    branchScoped: false,
    description: 'Full demonstration access across all branches and ERP modules.',
    permissions: ALL_PERMS,
    visibleGroups: ALL_GROUPS,
  },
  {
    id: 'institute_owner',
    name: 'Institute Owner',
    userName: 'Rajeshwari Natarajan',
    defaultRoute: '/dashboard',
    branchScoped: false,
    description: 'Executive visibility across branches, finance, growth, and placements.',
    permissions: ALL_PERMS,
    visibleGroups: ALL_GROUPS,
  },
  {
    id: 'branch_manager',
    name: 'Branch Manager',
    userName: 'Karthikeyan Muthu',
    defaultRoute: '/dashboard',
    branchScoped: true,
    description: 'Manages daily branch admissions, labs, batches, staff, and collections.',
    permissions: ['view', 'create', 'edit', 'assign', 'approve', 'reject', 'export', 'print'],
    visibleGroups: ALL_GROUPS.filter((g) => g !== 'SETTINGS'),
  },
  {
    id: 'franchise_coordinator',
    name: 'Franchise Coordinator',
    userName: 'Priyadharshini S',
    defaultRoute: '/dashboard',
    branchScoped: false,
    description: 'Coordinates multi-branch standards, reports, and corporate programs.',
    permissions: ['view', 'create', 'edit', 'export', 'print'],
    visibleGroups: ['OVERVIEW', 'COURSES AND PROGRAMS', 'CORPORATE TRAINING', 'MARKETING AND GROWTH', 'REPORTS'],
  },
  {
    id: 'academic_coordinator',
    name: 'Academic Coordinator',
    userName: 'Senthil Kumar R',
    defaultRoute: '/dashboard',
    branchScoped: true,
    description: 'Oversees courses, curriculum, batches, trainers, and assessments.',
    permissions: ['view', 'create', 'edit', 'assign', 'approve', 'evaluate', 'publish', 'export', 'print'],
    visibleGroups: ['OVERVIEW', 'STUDENT MANAGEMENT', 'COURSES AND PROGRAMS', 'BATCH MANAGEMENT', 'TRAINING MANAGEMENT', 'PROJECT MANAGEMENT', 'ATTENDANCE', 'TESTS AND ASSESSMENTS', 'CERTIFICATIONS', 'REPORTS'],
  },
  {
    id: 'admission_counsellor',
    name: 'Admission Counsellor',
    userName: 'Divya Bharathi K',
    defaultRoute: '/crm/pipeline',
    branchScoped: true,
    description: 'Handles enquiries, counselling, demo classes, and admissions.',
    permissions: ['view', 'create', 'edit', 'assign', 'export', 'print'],
    visibleGroups: ['OVERVIEW', 'ADMISSION CRM', 'STUDENT MANAGEMENT', 'COURSES AND PROGRAMS', 'BATCH MANAGEMENT', 'MARKETING AND GROWTH', 'COMMUNICATION', 'REPORTS'],
  },
  {
    id: 'receptionist',
    name: 'Receptionist',
    userName: 'Meenakshi V',
    defaultRoute: '/crm/enquiries',
    branchScoped: true,
    description: 'Front-desk enquiry logging, schedules, and student notices.',
    permissions: ['view', 'create', 'edit', 'print'],
    visibleGroups: ['OVERVIEW', 'ADMISSION CRM', 'STUDENT MANAGEMENT', 'BATCH MANAGEMENT', 'COMMUNICATION'],
  },
  {
    id: 'course_trainer',
    name: 'Course Trainer',
    userName: 'Vijayakumar Palani',
    defaultRoute: '/portal/trainer',
    branchScoped: true,
    description: 'Delivers theory and practical sessions, marks attendance, and evaluates work.',
    permissions: ['view', 'create', 'edit', 'evaluate', 'print'],
    visibleGroups: ['OVERVIEW', 'PORTALS', 'BATCH MANAGEMENT', 'TRAINING MANAGEMENT', 'LEARNING MANAGEMENT', 'PROJECT MANAGEMENT', 'ATTENDANCE', 'TESTS AND ASSESSMENTS', 'COMMUNICATION'],
  },
  {
    id: 'technical_instructor',
    name: 'Technical Instructor',
    userName: 'Saravanan T',
    defaultRoute: '/portal/trainer',
    branchScoped: true,
    description: 'Guides coding practice, practical exercises, and technical doubts.',
    permissions: ['view', 'create', 'edit', 'evaluate'],
    visibleGroups: ['OVERVIEW', 'PORTALS', 'TRAINING MANAGEMENT', 'LEARNING MANAGEMENT', 'PROJECT MANAGEMENT', 'COMPUTER LAB MANAGEMENT', 'TESTS AND ASSESSMENTS'],
  },
  {
    id: 'lab_instructor',
    name: 'Laboratory Instructor',
    userName: 'Balasubramanian N',
    defaultRoute: '/labs',
    branchScoped: true,
    description: 'Supports practical lab sessions, workstation allocations, and equipment.',
    permissions: ['view', 'create', 'edit', 'assign'],
    visibleGroups: ['OVERVIEW', 'PORTALS', 'COMPUTER LAB MANAGEMENT', 'TRAINING MANAGEMENT', 'ATTENDANCE'],
  },
  {
    id: 'lab_admin',
    name: 'Lab Administrator',
    userName: 'Gopinath Ramasamy',
    defaultRoute: '/portal/lab-admin',
    branchScoped: true,
    description: 'Manages labs, computer assets, workstation maps, software, and maintenance.',
    permissions: ['view', 'create', 'edit', 'assign', 'approve', 'export', 'print'],
    visibleGroups: ['OVERVIEW', 'PORTALS', 'COMPUTER LAB MANAGEMENT', 'INVENTORY AND PROCUREMENT', 'REPORTS'],
  },
  {
    id: 'it_support',
    name: 'IT Support Technician',
    userName: 'Dinesh Babu M',
    defaultRoute: '/maintenance',
    branchScoped: true,
    description: 'Resolves hardware/software maintenance tickets and preventive checks.',
    permissions: ['view', 'create', 'edit'],
    visibleGroups: ['OVERVIEW', 'COMPUTER LAB MANAGEMENT', 'INVENTORY AND PROCUREMENT'],
  },
  {
    id: 'exam_coordinator',
    name: 'Examination Coordinator',
    userName: 'Lakshmi Narayanan',
    defaultRoute: '/assessments',
    branchScoped: true,
    description: 'Manages question bank, theory/practical exams, and result publication.',
    permissions: ['view', 'create', 'edit', 'assign', 'evaluate', 'publish', 'export', 'print'],
    visibleGroups: ['OVERVIEW', 'TESTS AND ASSESSMENTS', 'CERTIFICATIONS', 'STUDENT MANAGEMENT', 'REPORTS'],
  },
  {
    id: 'project_evaluator',
    name: 'Project Evaluator',
    userName: 'Anitha Krishnan',
    defaultRoute: '/projects',
    branchScoped: true,
    description: 'Reviews mini/major projects, milestones, rubrics, and student portfolios.',
    permissions: ['view', 'evaluate', 'approve', 'reject', 'print'],
    visibleGroups: ['OVERVIEW', 'PROJECT MANAGEMENT', 'TESTS AND ASSESSMENTS', 'STUDENT MANAGEMENT'],
  },
  {
    id: 'placement_officer',
    name: 'Placement Officer',
    userName: 'Harishankar P',
    defaultRoute: '/placements',
    branchScoped: false,
    description: 'Coordinates recruiters, placement drives, interviews, and offers.',
    permissions: ['view', 'create', 'edit', 'assign', 'export', 'print'],
    visibleGroups: ['OVERVIEW', 'INTERNSHIPS AND PLACEMENTS', 'STUDENT MANAGEMENT', 'COMMUNICATION', 'REPORTS'],
  },
  {
    id: 'internship_coordinator',
    name: 'Internship Coordinator',
    userName: 'Revathi Balasundaram',
    defaultRoute: '/internships',
    branchScoped: false,
    description: 'Manages internship opportunities, mentors, and completion evidence.',
    permissions: ['view', 'create', 'edit', 'assign', 'export'],
    visibleGroups: ['OVERVIEW', 'INTERNSHIPS AND PLACEMENTS', 'PROJECT MANAGEMENT', 'STUDENT MANAGEMENT'],
  },
  {
    id: 'accountant',
    name: 'Accountant',
    userName: 'Subramanian K',
    defaultRoute: '/finance',
    branchScoped: true,
    description: 'Handles fee structures, collections, installments, receipts, and expenses.',
    permissions: ['view', 'create', 'edit', 'approve', 'export', 'print'],
    visibleGroups: ['OVERVIEW', 'FINANCE', 'STUDENT MANAGEMENT', 'TRAINERS AND STAFF', 'REPORTS'],
  },
  {
    id: 'hr_manager',
    name: 'HR Manager',
    userName: 'Kavitha Rajendran',
    defaultRoute: '/trainers',
    branchScoped: false,
    description: 'Oversees trainers, employees, attendance, leave, and monthly payroll.',
    permissions: ['view', 'create', 'edit', 'approve', 'export', 'print'],
    visibleGroups: ['OVERVIEW', 'TRAINERS AND STAFF', 'FINANCE', 'REPORTS'],
  },
  {
    id: 'inventory_manager',
    name: 'Inventory Manager',
    userName: 'Muthukumar S',
    defaultRoute: '/inventory',
    branchScoped: true,
    description: 'Manages stock transactions, vendors, purchase requests, orders, and GRNs.',
    permissions: ['view', 'create', 'edit', 'approve', 'export', 'print'],
    visibleGroups: ['OVERVIEW', 'INVENTORY AND PROCUREMENT', 'COMPUTER LAB MANAGEMENT', 'REPORTS'],
  },
  {
    id: 'digital_content_manager',
    name: 'Digital Content Manager',
    userName: 'Nandhini G',
    defaultRoute: '/learning',
    branchScoped: false,
    description: 'Curates learning modules, resources, exercises, and recorded lessons.',
    permissions: ['view', 'create', 'edit', 'publish'],
    visibleGroups: ['OVERVIEW', 'LEARNING MANAGEMENT', 'COURSES AND PROGRAMS', 'TRAINING MANAGEMENT'],
  },
  {
    id: 'student_support',
    name: 'Student Support Executive',
    userName: 'Deepika S',
    defaultRoute: '/communication',
    branchScoped: true,
    description: 'Handles doubts, follow-ups, leave requests, and student notifications.',
    permissions: ['view', 'create', 'edit'],
    visibleGroups: ['OVERVIEW', 'STUDENT MANAGEMENT', 'ATTENDANCE', 'COMMUNICATION', 'PORTALS'],
  },
  {
    id: 'student',
    name: 'Student',
    userName: 'Kavin Prakash M',
    defaultRoute: '/portal/student',
    branchScoped: true,
    description: 'Student learning portal for courses, coding practice, exams, and career.',
    permissions: ['view', 'create', 'print'],
    visibleGroups: ['PORTALS', 'LEARNING MANAGEMENT', 'PROJECT MANAGEMENT', 'TESTS AND ASSESSMENTS', 'CERTIFICATIONS', 'INTERNSHIPS AND PLACEMENTS'],
  },
  {
    id: 'parent',
    name: 'Parent or Guardian',
    userName: 'Prakash Murugan',
    defaultRoute: '/portal/student',
    branchScoped: true,
    description: 'Read-only view of ward attendance, published results, fees, and notices.',
    permissions: ['view', 'print'],
    visibleGroups: ['PORTALS', 'COMMUNICATION'],
  },
  {
    id: 'corporate_coordinator',
    name: 'Corporate Training Coordinator',
    userName: 'Vigneshwaran S',
    defaultRoute: '/corporate-training',
    branchScoped: false,
    description: 'Manages B2B corporate clients, proposals, training groups, and reports.',
    permissions: ['view', 'create', 'edit', 'export', 'print'],
    visibleGroups: ['OVERVIEW', 'CORPORATE TRAINING', 'COURSES AND PROGRAMS', 'FINANCE', 'REPORTS'],
  },
];

export function getRole(id: RoleId): RoleDefinition {
  return ROLES.find((r) => r.id === id) ?? ROLES[0];
}

export function hasPermission(role: RoleDefinition, action: PermissionAction): boolean {
  return role.permissions.includes(action);
}
