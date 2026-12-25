export type RoleId =
  | 'super_admin'
  | 'institute_owner'
  | 'branch_manager'
  | 'academic_coordinator'
  | 'admission_counsellor'
  | 'receptionist'
  | 'faculty'
  | 'subject_expert'
  | 'exam_coordinator'
  | 'content_manager'
  | 'accountant'
  | 'marketing_coordinator'
  | 'student_support'
  | 'hostel_warden'
  | 'inventory_manager'
  | 'student'
  | 'parent';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'assign'
  | 'approve'
  | 'reject'
  | 'publish'
  | 'export'
  | 'print'
  | 'manage_settings';

export type AppModule =
  | 'overview'
  | 'crm'
  | 'students'
  | 'courses'
  | 'batches'
  | 'attendance'
  | 'academics'
  | 'learning'
  | 'exams'
  | 'performance'
  | 'finance'
  | 'faculty'
  | 'marketing'
  | 'communication'
  | 'inventory'
  | 'hostel'
  | 'services'
  | 'reports'
  | 'approvals'
  | 'settings';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  shortName: string;
  description: string;
  defaultRoute: string;
  demoUserName: string;
  demoEmail: string;
  scope: 'all' | 'branch' | 'assigned' | 'self';
  modules: AppModule[];
  actions: PermissionAction[];
}

const ALL_MODULES: AppModule[] = [
  'overview',
  'crm',
  'students',
  'courses',
  'batches',
  'attendance',
  'academics',
  'learning',
  'exams',
  'performance',
  'finance',
  'faculty',
  'marketing',
  'communication',
  'inventory',
  'hostel',
  'services',
  'reports',
  'approvals',
  'settings',
];

const ALL_ACTIONS: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'delete',
  'assign',
  'approve',
  'reject',
  'publish',
  'export',
  'print',
  'manage_settings',
];

export const ROLES: RoleDefinition[] = [
  {
    id: 'super_admin',
    name: 'Super Administrator',
    shortName: 'Super Admin',
    description: 'Full access to all branches, modules, approvals, and system settings.',
    defaultRoute: '/dashboard',
    demoUserName: 'Karthik Subramanian',
    demoEmail: 'admin@poeageaspire.demo',
    scope: 'all',
    modules: ALL_MODULES,
    actions: ALL_ACTIONS,
  },
  {
    id: 'institute_owner',
    name: 'Institute Owner',
    shortName: 'Owner',
    description: 'Consolidated executive view across all branches, finance, and growth.',
    defaultRoute: '/dashboard',
    demoUserName: 'Dr. Sundaram Krishnan',
    demoEmail: 'owner@poeageaspire.demo',
    scope: 'all',
    modules: ALL_MODULES,
    actions: ALL_ACTIONS,
  },
  {
    id: 'branch_manager',
    name: 'Branch Manager',
    shortName: 'Branch Mgr',
    description: 'Full operational management scoped to the selected branch.',
    defaultRoute: '/dashboard',
    demoUserName: 'Meenakshi Sundaram',
    demoEmail: 'salem.mgr@poeageaspire.demo',
    scope: 'branch',
    modules: ALL_MODULES.filter((m) => m !== 'settings'),
    actions: ['view', 'create', 'edit', 'assign', 'approve', 'reject', 'publish', 'export', 'print'],
  },
  {
    id: 'academic_coordinator',
    name: 'Academic Coordinator',
    shortName: 'Academic Coord',
    description: 'Manages courses, batches, timetables, attendance, syllabus, and mentoring.',
    defaultRoute: '/dashboard',
    demoUserName: 'Dr. Anitha Rajendran',
    demoEmail: 'academics@poeageaspire.demo',
    scope: 'branch',
    modules: ['overview', 'students', 'courses', 'batches', 'attendance', 'academics', 'learning', 'exams', 'performance', 'faculty', 'communication', 'reports', 'approvals'],
    actions: ['view', 'create', 'edit', 'assign', 'approve', 'publish', 'export', 'print'],
  },
  {
    id: 'admission_counsellor',
    name: 'Admission Counsellor',
    shortName: 'Counsellor',
    description: 'Dedicated portal for leads, counselling, follow-ups, demo classes, and conversions.',
    defaultRoute: '/portal/counsellor',
    demoUserName: 'Priya Venkatesh',
    demoEmail: 'counsellor@poeageaspire.demo',
    scope: 'assigned',
    modules: ['overview', 'crm', 'students', 'courses', 'batches', 'communication', 'marketing', 'reports'],
    actions: ['view', 'create', 'edit', 'assign', 'export', 'print'],
  },
  {
    id: 'receptionist',
    name: 'Receptionist',
    shortName: 'Reception',
    description: 'Front desk enquiries, visitor follow-ups, appointments, and fee inquiries.',
    defaultRoute: '/crm/enquiries',
    demoUserName: 'Divya Natarajan',
    demoEmail: 'frontdesk@poeageaspire.demo',
    scope: 'branch',
    modules: ['overview', 'crm', 'students', 'communication', 'services'],
    actions: ['view', 'create', 'edit', 'print'],
  },
  {
    id: 'faculty',
    name: 'Faculty Member',
    shortName: 'Faculty',
    description: 'Teaching schedule, attendance, lessons, assignments, doubts, and evaluations.',
    defaultRoute: '/portal/faculty',
    demoUserName: 'Prof. Senthil Kumar',
    demoEmail: 'senthil.phy@poeageaspire.demo',
    scope: 'assigned',
    modules: ['overview', 'batches', 'attendance', 'academics', 'learning', 'exams', 'performance', 'communication'],
    actions: ['view', 'create', 'edit', 'publish', 'print'],
  },
  {
    id: 'subject_expert',
    name: 'Subject Expert',
    shortName: 'SME',
    description: 'Question bank authoring, syllabus structuring, and content quality review.',
    defaultRoute: '/exams/question-bank',
    demoUserName: 'Dr. Kavitha Balasubramanian',
    demoEmail: 'kavitha.chem@poeageaspire.demo',
    scope: 'assigned',
    modules: ['overview', 'courses', 'academics', 'learning', 'exams', 'performance'],
    actions: ['view', 'create', 'edit', 'approve', 'publish'],
  },
  {
    id: 'exam_coordinator',
    name: 'Examination Coordinator',
    shortName: 'Exam Coord',
    description: 'Question banks, test series, offline marks, result publishing, and merit lists.',
    defaultRoute: '/exams',
    demoUserName: 'Ramesh Babu',
    demoEmail: 'exams@poeageaspire.demo',
    scope: 'branch',
    modules: ['overview', 'students', 'batches', 'exams', 'performance', 'reports', 'approvals'],
    actions: ['view', 'create', 'edit', 'assign', 'approve', 'publish', 'export', 'print'],
  },
  {
    id: 'content_manager',
    name: 'Content Manager',
    shortName: 'Content Mgr',
    description: 'Study materials, recorded lessons, learning modules, and syllabus assets.',
    defaultRoute: '/learning/materials',
    demoUserName: 'Lakshmi Narayanan',
    demoEmail: 'content@poeageaspire.demo',
    scope: 'all',
    modules: ['overview', 'courses', 'academics', 'learning', 'communication'],
    actions: ['view', 'create', 'edit', 'delete', 'publish'],
  },
  {
    id: 'accountant',
    name: 'Accountant',
    shortName: 'Accountant',
    description: 'Fee collections, invoices, receipts, installments, expenses, and payroll.',
    defaultRoute: '/finance',
    demoUserName: 'Vigneshwaran M',
    demoEmail: 'accounts@poeageaspire.demo',
    scope: 'branch',
    modules: ['overview', 'students', 'finance', 'faculty', 'reports', 'approvals'],
    actions: ['view', 'create', 'edit', 'approve', 'export', 'print'],
  },
  {
    id: 'marketing_coordinator',
    name: 'Marketing Coordinator',
    shortName: 'Marketing',
    description: 'Campaigns, lead sources, referrals, admission targets, and conversion ROI.',
    defaultRoute: '/marketing',
    demoUserName: 'Harishankar P',
    demoEmail: 'marketing@poeageaspire.demo',
    scope: 'all',
    modules: ['overview', 'crm', 'marketing', 'communication', 'reports'],
    actions: ['view', 'create', 'edit', 'export'],
  },
  {
    id: 'student_support',
    name: 'Student Support Executive',
    shortName: 'Support',
    description: 'Student tickets, feedback, counselling requests, certificates, and events.',
    defaultRoute: '/support',
    demoUserName: 'Nithya Selvam',
    demoEmail: 'support@poeageaspire.demo',
    scope: 'branch',
    modules: ['overview', 'students', 'attendance', 'services', 'communication', 'reports'],
    actions: ['view', 'create', 'edit', 'assign', 'print'],
  },
  {
    id: 'hostel_warden',
    name: 'Hostel Warden',
    shortName: 'Warden',
    description: 'Hostel buildings, rooms, beds, student allocation, and maintenance requests.',
    defaultRoute: '/hostel',
    demoUserName: 'Muruganandam S',
    demoEmail: 'hostel@poeageaspire.demo',
    scope: 'branch',
    modules: ['overview', 'students', 'hostel', 'communication', 'reports'],
    actions: ['view', 'create', 'edit', 'assign', 'print'],
  },
  {
    id: 'inventory_manager',
    name: 'Inventory Manager',
    shortName: 'Inventory',
    description: 'Books, modules, study material distribution, vendors, and purchase orders.',
    defaultRoute: '/inventory',
    demoUserName: 'Saravanan R',
    demoEmail: 'inventory@poeageaspire.demo',
    scope: 'branch',
    modules: ['overview', 'inventory', 'reports', 'approvals'],
    actions: ['view', 'create', 'edit', 'export', 'print'],
  },
  {
    id: 'student',
    name: 'Student',
    shortName: 'Student',
    description: 'Personal learning portal for timetable, lessons, tests, results, and fees.',
    defaultRoute: '/portal/student',
    demoUserName: 'Aarav Krishnan',
    demoEmail: 'aarav.s@poeageaspire.demo',
    scope: 'self',
    modules: ['overview', 'learning', 'exams', 'performance', 'finance', 'services', 'communication'],
    actions: ['view', 'create', 'print'],
  },
  {
    id: 'parent',
    name: 'Parent or Guardian',
    shortName: 'Parent',
    description: 'Guardian view of linked student attendance, progress, results, and fee balance.',
    defaultRoute: '/portal/parent',
    demoUserName: 'Krishnan Pillai',
    demoEmail: 'parent.aarav@poeageaspire.demo',
    scope: 'self',
    modules: ['overview', 'attendance', 'performance', 'finance', 'communication', 'services'],
    actions: ['view', 'create', 'print'],
  },
];

export const ROLE_MAP: Record<RoleId, RoleDefinition> = Object.fromEntries(
  ROLES.map((r) => [r.id, r])
) as Record<RoleId, RoleDefinition>;

export function canAccessModule(roleId: RoleId, module: AppModule): boolean {
  const role = ROLE_MAP[roleId];
  return role ? role.modules.includes(module) : false;
}

export function canPerformAction(roleId: RoleId, action: PermissionAction): boolean {
  const role = ROLE_MAP[roleId];
  return role ? role.actions.includes(action) : false;
}
