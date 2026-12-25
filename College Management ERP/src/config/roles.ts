export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'approve'
  | 'reject'
  | 'export'
  | 'print'
  | 'manage_settings'

export type RoleId =
  | 'super_admin'
  | 'college_admin'
  | 'principal'
  | 'dean'
  | 'hod'
  | 'faculty'
  | 'class_advisor'
  | 'admission_officer'
  | 'exam_controller'
  | 'accounts_manager'
  | 'accountant'
  | 'hr_manager'
  | 'librarian'
  | 'placement_officer'
  | 'hostel_warden'
  | 'transport_manager'
  | 'lab_assistant'
  | 'inventory_manager'
  | 'research_coordinator'
  | 'iqac_coordinator'
  | 'student'
  | 'parent'
  | 'receptionist'
  | 'office_admin'
  | 'management_rep'

export interface RoleDefinition {
  id: RoleId
  name: string
  shortName: string
  category: 'Administration' | 'Academic' | 'Operations' | 'Finance & HR' | 'Portal'
  description: string
  demoUserName: string
  demoEmail: string
  defaultRoute: string
  allowedModules: string[] // '*' for all
  actions: PermissionAction[]
}

const ALL_ACTIONS: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'delete',
  'approve',
  'reject',
  'export',
  'print',
  'manage_settings',
]

export const ROLES: RoleDefinition[] = [
  {
    id: 'super_admin',
    name: 'Super Administrator',
    shortName: 'Super Admin',
    category: 'Administration',
    description: 'Unrestricted demonstration access across all campuses, modules, and settings.',
    demoUserName: 'Karthikeyan Selvam',
    demoEmail: 'admin@poeage-its.demo.edu.in',
    defaultRoute: '/dashboard',
    allowedModules: ['*'],
    actions: ALL_ACTIONS,
  },
  {
    id: 'college_admin',
    name: 'College Administrator',
    shortName: 'College Admin',
    category: 'Administration',
    description: 'Institutional administration, operations, students, staff, and reporting.',
    demoUserName: 'Aravind Subramanian',
    demoEmail: 'collegeadmin@poeage-its.demo.edu.in',
    defaultRoute: '/dashboard',
    allowedModules: ['*'],
    actions: ['view', 'create', 'edit', 'approve', 'reject', 'export', 'print', 'manage_settings'],
  },
  {
    id: 'principal',
    name: 'Principal',
    shortName: 'Principal',
    category: 'Academic',
    description: 'Executive oversight of academics, results, finance, placements, and approvals.',
    demoUserName: 'Dr. Sundararajan Krishnan',
    demoEmail: 'principal@poeage-its.demo.edu.in',
    defaultRoute: '/portal/principal',
    allowedModules: [
      'overview', 'admissions', 'students', 'academics', 'faculty', 'attendance',
      'timetable', 'examinations', 'finance', 'hr', 'library', 'placements',
      'hostel', 'transport', 'research', 'campus', 'student-services', 'quality',
      'communication', 'reports', 'portals',
    ],
    actions: ['view', 'approve', 'reject', 'export', 'print'],
  },
  {
    id: 'dean',
    name: 'Dean',
    shortName: 'Dean',
    category: 'Academic',
    description: 'Academic quality, curriculum, faculty workload, research, and IQAC oversight.',
    demoUserName: 'Dr. Kavitha Balasubramanian',
    demoEmail: 'dean@poeage-its.demo.edu.in',
    defaultRoute: '/dashboard',
    allowedModules: ['overview', 'academics', 'faculty', 'attendance', 'timetable', 'examinations', 'research', 'quality', 'reports', 'communication'],
    actions: ['view', 'create', 'edit', 'approve', 'reject', 'export', 'print'],
  },
  {
    id: 'hod',
    name: 'Head of Department',
    shortName: 'HOD',
    category: 'Academic',
    description: 'Department-level students, faculty allocation, timetable, marks approval, and budgets.',
    demoUserName: 'Dr. Rajeshwari Murugan',
    demoEmail: 'hod.cse@poeage-its.demo.edu.in',
    defaultRoute: '/portal/department',
    allowedModules: ['overview', 'students', 'academics', 'faculty', 'attendance', 'timetable', 'examinations', 'placements', 'research', 'quality', 'communication', 'reports', 'portals'],
    actions: ['view', 'create', 'edit', 'approve', 'reject', 'export', 'print'],
  },
  {
    id: 'faculty',
    name: 'Faculty Member',
    shortName: 'Faculty',
    category: 'Academic',
    description: 'Assigned classes, attendance marking, internal marks, lesson plans, and research.',
    demoUserName: 'Prof. Senthil Kumar P',
    demoEmail: 'senthil.cse@poeage-its.demo.edu.in',
    defaultRoute: '/portal/faculty',
    allowedModules: ['overview', 'students', 'attendance', 'timetable', 'examinations', 'research', 'library', 'communication', 'portals'],
    actions: ['view', 'create', 'edit', 'export', 'print'],
  },
  {
    id: 'class_advisor',
    name: 'Class Advisor',
    shortName: 'Advisor',
    category: 'Academic',
    description: 'Student mentoring, attendance shortage review, leave approvals, and performance.',
    demoUserName: 'Prof. Deepa Narayanan',
    demoEmail: 'deepa.it@poeage-its.demo.edu.in',
    defaultRoute: '/portal/faculty',
    allowedModules: ['overview', 'students', 'attendance', 'timetable', 'examinations', 'student-services', 'communication', 'portals'],
    actions: ['view', 'create', 'edit', 'approve', 'export', 'print'],
  },
  {
    id: 'admission_officer',
    name: 'Admission Officer',
    shortName: 'Admissions',
    category: 'Administration',
    description: 'Enquiries, applications, merit lists, counselling, and seat confirmations.',
    demoUserName: 'Priya Dharshini V',
    demoEmail: 'admissions@poeage-its.demo.edu.in',
    defaultRoute: '/admissions',
    allowedModules: ['overview', 'admissions', 'students', 'academics', 'communication', 'reports'],
    actions: ['view', 'create', 'edit', 'approve', 'reject', 'export', 'print'],
  },
  {
    id: 'exam_controller',
    name: 'Examination Controller',
    shortName: 'COE',
    category: 'Academic',
    description: 'Schedules, registrations, hall tickets, seating, marks verification, and results.',
    demoUserName: 'Dr. Meenakshi Natarajan',
    demoEmail: 'coe@poeage-its.demo.edu.in',
    defaultRoute: '/examinations',
    allowedModules: ['overview', 'examinations', 'students', 'academics', 'attendance', 'reports', 'communication'],
    actions: ['view', 'create', 'edit', 'approve', 'reject', 'export', 'print'],
  },
  {
    id: 'accounts_manager',
    name: 'Accounts Manager',
    shortName: 'Accounts Mgr',
    category: 'Finance & HR',
    description: 'Fee structures, collections, scholarships, refunds, accounting ledger, and budgets.',
    demoUserName: 'Vigneshwaran R',
    demoEmail: 'accounts@poeage-its.demo.edu.in',
    defaultRoute: '/finance',
    allowedModules: ['overview', 'finance', 'students', 'reports', 'communication'],
    actions: ['view', 'create', 'edit', 'approve', 'reject', 'export', 'print'],
  },
  {
    id: 'accountant',
    name: 'Accountant',
    shortName: 'Accountant',
    category: 'Finance & HR',
    description: 'Daily fee collections, receipts, vouchers, and expense recording.',
    demoUserName: 'Lakshmi Narayanan S',
    demoEmail: 'cashier@poeage-its.demo.edu.in',
    defaultRoute: '/finance/collections',
    allowedModules: ['overview', 'finance', 'students', 'reports'],
    actions: ['view', 'create', 'edit', 'export', 'print'],
  },
  {
    id: 'hr_manager',
    name: 'Human Resources Manager',
    shortName: 'HR Manager',
    category: 'Finance & HR',
    description: 'Employee directory, attendance, leave management, payroll, and payslips.',
    demoUserName: 'Nithya Ramachandran',
    demoEmail: 'hr@poeage-its.demo.edu.in',
    defaultRoute: '/hr',
    allowedModules: ['overview', 'hr', 'faculty', 'finance', 'reports', 'communication'],
    actions: ['view', 'create', 'edit', 'approve', 'reject', 'export', 'print'],
  },
  {
    id: 'librarian',
    name: 'Librarian',
    shortName: 'Librarian',
    category: 'Operations',
    description: 'Catalogue, physical copies, circulation, reservations, overdues, and fines.',
    demoUserName: 'Balasubramanian K',
    demoEmail: 'library@poeage-its.demo.edu.in',
    defaultRoute: '/library',
    allowedModules: ['overview', 'library', 'students', 'faculty', 'reports'],
    actions: ['view', 'create', 'edit', 'delete', 'export', 'print'],
  },
  {
    id: 'placement_officer',
    name: 'Placement Officer',
    shortName: 'Placement',
    category: 'Operations',
    description: 'Recruiters, placement drives, student eligibility, offers, and internships.',
    demoUserName: 'Suresh Babu M',
    demoEmail: 'placements@poeage-its.demo.edu.in',
    defaultRoute: '/placements',
    allowedModules: ['overview', 'placements', 'students', 'communication', 'reports'],
    actions: ['view', 'create', 'edit', 'approve', 'export', 'print'],
  },
  {
    id: 'hostel_warden',
    name: 'Hostel Warden',
    shortName: 'Warden',
    category: 'Operations',
    description: 'Hostel buildings, rooms, beds, allocations, mess, visitors, and maintenance.',
    demoUserName: 'Murugesan T',
    demoEmail: 'warden@poeage-its.demo.edu.in',
    defaultRoute: '/hostel',
    allowedModules: ['overview', 'hostel', 'students', 'communication', 'reports'],
    actions: ['view', 'create', 'edit', 'approve', 'export', 'print'],
  },
  {
    id: 'transport_manager',
    name: 'Transport Manager',
    shortName: 'Transport',
    category: 'Operations',
    description: 'Vehicles, drivers, routes, boarding points, student allocations, and maintenance.',
    demoUserName: 'Palanisamy G',
    demoEmail: 'transport@poeage-its.demo.edu.in',
    defaultRoute: '/transport',
    allowedModules: ['overview', 'transport', 'students', 'reports'],
    actions: ['view', 'create', 'edit', 'export', 'print'],
  },
  {
    id: 'lab_assistant',
    name: 'Laboratory Assistant',
    shortName: 'Lab Asst',
    category: 'Operations',
    description: 'Laboratories, equipment register, maintenance, and practical session scheduling.',
    demoUserName: 'Saravanan E',
    demoEmail: 'lab@poeage-its.demo.edu.in',
    defaultRoute: '/campus',
    allowedModules: ['overview', 'campus', 'timetable', 'reports'],
    actions: ['view', 'create', 'edit', 'print'],
  },
  {
    id: 'inventory_manager',
    name: 'Inventory Manager',
    shortName: 'Inventory',
    category: 'Operations',
    description: 'Assets, stock movements, vendors, purchase requests, orders, and GRNs.',
    demoUserName: 'Thirumalai P',
    demoEmail: 'inventory@poeage-its.demo.edu.in',
    defaultRoute: '/campus',
    allowedModules: ['overview', 'campus', 'reports'],
    actions: ['view', 'create', 'edit', 'approve', 'export', 'print'],
  },
  {
    id: 'research_coordinator',
    name: 'Research Coordinator',
    shortName: 'Research',
    category: 'Academic',
    description: 'Research projects, publications, funding, conferences, and patent records.',
    demoUserName: 'Dr. Anitha Venkatraman',
    demoEmail: 'research@poeage-its.demo.edu.in',
    defaultRoute: '/research',
    allowedModules: ['overview', 'research', 'faculty', 'reports'],
    actions: ['view', 'create', 'edit', 'approve', 'export', 'print'],
  },
  {
    id: 'iqac_coordinator',
    name: 'IQAC Coordinator',
    shortName: 'IQAC',
    category: 'Academic',
    description: 'Quality initiatives, KPIs, accreditation evidence, surveys, and audits.',
    demoUserName: 'Dr. Geetha Krishnan',
    demoEmail: 'iqac@poeage-its.demo.edu.in',
    defaultRoute: '/quality',
    allowedModules: ['overview', 'quality', 'academics', 'faculty', 'examinations', 'placements', 'research', 'reports'],
    actions: ['view', 'create', 'edit', 'approve', 'export', 'print'],
  },
  {
    id: 'student',
    name: 'Student',
    shortName: 'Student',
    category: 'Portal',
    description: 'Personal academic dashboard, attendance, timetable, results, fees, and services.',
    demoUserName: 'Harishankar R (22CS001)',
    demoEmail: '22cs001@poeage-its.demo.edu.in',
    defaultRoute: '/portal/student',
    allowedModules: ['overview', 'portals', 'library', 'placements', 'student-services', 'communication'],
    actions: ['view', 'create', 'print'],
  },
  {
    id: 'parent',
    name: 'Parent or Guardian',
    shortName: 'Parent',
    category: 'Portal',
    description: 'Linked ward attendance, published results, fees, calendar, and announcements.',
    demoUserName: 'Ramesh Kumar (Guardian)',
    demoEmail: 'guardian.22cs001@poeage-its.demo.edu.in',
    defaultRoute: '/portal/parent',
    allowedModules: ['overview', 'portals', 'communication'],
    actions: ['view', 'print'],
  },
  {
    id: 'receptionist',
    name: 'Receptionist',
    shortName: 'Reception',
    category: 'Administration',
    description: 'Front-desk enquiries, visitor register, notices, and general directory.',
    demoUserName: 'Divya Bharathi S',
    demoEmail: 'reception@poeage-its.demo.edu.in',
    defaultRoute: '/admissions',
    allowedModules: ['overview', 'admissions', 'hostel', 'communication'],
    actions: ['view', 'create', 'edit'],
  },
  {
    id: 'office_admin',
    name: 'Office Administrator',
    shortName: 'Office Admin',
    category: 'Administration',
    description: 'Certificates, student services, official letters, and campus records.',
    demoUserName: 'Manikandan N',
    demoEmail: 'office@poeage-its.demo.edu.in',
    defaultRoute: '/student-services',
    allowedModules: ['overview', 'students', 'student-services', 'campus', 'communication', 'reports'],
    actions: ['view', 'create', 'edit', 'approve', 'export', 'print'],
  },
  {
    id: 'management_rep',
    name: 'Management Representative',
    shortName: 'Management',
    category: 'Administration',
    description: 'Strategic institutional KPIs, finance summary, placements, and quality reports.',
    demoUserName: 'Shanmugam Chettiar',
    demoEmail: 'management@poeage-its.demo.edu.in',
    defaultRoute: '/portal/principal',
    allowedModules: ['overview', 'finance', 'admissions', 'examinations', 'placements', 'quality', 'reports', 'portals'],
    actions: ['view', 'approve', 'reject', 'export', 'print'],
  },
]

export const ROLE_MAP: Record<RoleId, RoleDefinition> = Object.fromEntries(
  ROLES.map((r) => [r.id, r]),
) as Record<RoleId, RoleDefinition>

export function canAccessModule(roleId: RoleId, moduleKey: string): boolean {
  const role = ROLE_MAP[roleId]
  if (!role) return false
  if (role.allowedModules.includes('*')) return true
  return role.allowedModules.includes(moduleKey)
}

export function canPerformAction(roleId: RoleId, action: PermissionAction): boolean {
  const role = ROLE_MAP[roleId]
  if (!role) return false
  return role.actions.includes(action)
}
