export type UserRoleId =
  | 'super_admin'
  | 'owner'
  | 'centre_director'
  | 'branch_manager'
  | 'principal'
  | 'academic_coordinator'
  | 'admission_coordinator'
  | 'receptionist'
  | 'lead_teacher'
  | 'classroom_teacher'
  | 'teaching_assistant'
  | 'daycare_caregiver'
  | 'childcare_supervisor'
  | 'safeguarding_staff'
  | 'wellness_staff'
  | 'accountant'
  | 'transport_coordinator'
  | 'kitchen_coordinator'
  | 'inventory_manager'
  | 'parent_comm_coordinator'
  | 'parent'
  | 'authorized_guardian'
  | 'authorized_pickup';

export type PermissionKey =
  | 'view'
  | 'create'
  | 'edit'
  | 'review'
  | 'approve'
  | 'publish'
  | 'check_in'
  | 'check_out'
  | 'confirm_handover'
  | 'export'
  | 'print'
  | 'manage_settings'
  | 'view_wellness'
  | 'view_safeguarding'
  | 'view_finance'
  | 'view_payroll';

export interface RoleDefinition {
  id: UserRoleId;
  label: string;
  shortLabel: string;
  portalRoute: string;
  description: string;
  branchScope: 'all' | 'assigned';
  classroomScope: 'all' | 'assigned' | 'linked';
  childScope: 'all' | 'classroom' | 'linked' | 'pickup_only';
  permissions: PermissionKey[];
  allowedSections: string[];
}

const ALL_SECTIONS = [
  'overview',
  'admissions',
  'children',
  'attendance',
  'classrooms',
  'daily_care',
  'learning',
  'development',
  'wellness',
  'communication',
  'finance',
  'daycare',
  'staff',
  'meals',
  'transport',
  'events',
  'operations',
  'reports',
  'settings',
  'portals',
];

const ALL_PERMS: PermissionKey[] = [
  'view',
  'create',
  'edit',
  'review',
  'approve',
  'publish',
  'check_in',
  'check_out',
  'confirm_handover',
  'export',
  'print',
  'manage_settings',
  'view_wellness',
  'view_safeguarding',
  'view_finance',
  'view_payroll',
];

export const ROLE_DEFINITIONS: Record<UserRoleId, RoleDefinition> = {
  super_admin: {
    id: 'super_admin',
    label: 'Super Administrator',
    shortLabel: 'Super Admin',
    portalRoute: '/dashboard',
    description: 'Full demonstration access across all branches, modules, and settings.',
    branchScope: 'all',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ALL_PERMS,
    allowedSections: ALL_SECTIONS,
  },
  owner: {
    id: 'owner',
    label: 'Preschool Owner',
    shortLabel: 'Owner',
    portalRoute: '/dashboard',
    description: 'Executive oversight across branches, finance, enrollment, and operations.',
    branchScope: 'all',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ALL_PERMS,
    allowedSections: ALL_SECTIONS,
  },
  centre_director: {
    id: 'centre_director',
    label: 'Centre Director',
    shortLabel: 'Director',
    portalRoute: '/portal/director',
    description: 'Operational leadership, staffing coverage, approvals, and quality reviews.',
    branchScope: 'assigned',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ALL_PERMS.filter((p) => p !== 'manage_settings'),
    allowedSections: ALL_SECTIONS,
  },
  branch_manager: {
    id: 'branch_manager',
    label: 'Branch Manager',
    shortLabel: 'Branch Mgr',
    portalRoute: '/dashboard',
    description: 'Manages branch operations, admissions, staff shifts, and collections.',
    branchScope: 'assigned',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ALL_PERMS.filter((p) => p !== 'view_safeguarding' && p !== 'manage_settings'),
    allowedSections: ALL_SECTIONS,
  },
  principal: {
    id: 'principal',
    label: 'Preschool Principal',
    shortLabel: 'Principal',
    portalRoute: '/portal/director',
    description: 'Academic and childcare supervision, daily reports, and parent meetings.',
    branchScope: 'assigned',
    classroomScope: 'all',
    childScope: 'all',
    permissions: [
      'view', 'create', 'edit', 'review', 'approve', 'publish',
      'check_in', 'check_out', 'confirm_handover', 'export', 'print',
      'view_wellness', 'view_safeguarding',
    ],
    allowedSections: ALL_SECTIONS.filter((s) => s !== 'settings'),
  },
  academic_coordinator: {
    id: 'academic_coordinator',
    label: 'Academic Coordinator',
    shortLabel: 'Academic',
    portalRoute: '/learning/curriculum',
    description: 'Curriculum themes, activity plans, learning resources, and progress reports.',
    branchScope: 'all',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ['view', 'create', 'edit', 'review', 'publish', 'export', 'print'],
    allowedSections: ['overview', 'classrooms', 'learning', 'development', 'daily_care', 'events', 'reports'],
  },
  admission_coordinator: {
    id: 'admission_coordinator',
    label: 'Admission Coordinator',
    shortLabel: 'Admissions',
    portalRoute: '/admissions/enquiries',
    description: 'Enquiries, centre visits, applications, waitlist, and onboarding.',
    branchScope: 'assigned',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ['view', 'create', 'edit', 'review', 'export', 'print'],
    allowedSections: ['overview', 'admissions', 'children', 'classrooms', 'communication', 'reports'],
  },
  receptionist: {
    id: 'receptionist',
    label: 'Receptionist',
    shortLabel: 'Reception',
    portalRoute: '/portal/reception',
    description: 'Arrivals, check-in/out, pickup reviews, visitors, and enquiries.',
    branchScope: 'assigned',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ['view', 'create', 'edit', 'check_in', 'check_out', 'confirm_handover', 'print'],
    allowedSections: ['overview', 'admissions', 'children', 'attendance', 'operations', 'communication', 'portals'],
  },
  lead_teacher: {
    id: 'lead_teacher',
    label: 'Lead Teacher',
    shortLabel: 'Lead Teacher',
    portalRoute: '/portal/teacher',
    description: 'Leads assigned classroom care, daily reports, observations, and parent updates.',
    branchScope: 'assigned',
    classroomScope: 'assigned',
    childScope: 'classroom',
    permissions: ['view', 'create', 'edit', 'review', 'publish', 'check_in', 'check_out', 'confirm_handover', 'view_wellness'],
    allowedSections: ['overview', 'children', 'attendance', 'classrooms', 'daily_care', 'learning', 'development', 'communication', 'events', 'portals'],
  },
  classroom_teacher: {
    id: 'classroom_teacher',
    label: 'Classroom Teacher',
    shortLabel: 'Teacher',
    portalRoute: '/portal/teacher',
    description: 'Daily activities, meals, naps, hygiene logs, and observations for assigned class.',
    branchScope: 'assigned',
    classroomScope: 'assigned',
    childScope: 'classroom',
    permissions: ['view', 'create', 'edit', 'check_in', 'check_out', 'view_wellness'],
    allowedSections: ['overview', 'children', 'attendance', 'classrooms', 'daily_care', 'learning', 'development', 'communication', 'portals'],
  },
  teaching_assistant: {
    id: 'teaching_assistant',
    label: 'Teaching Assistant',
    shortLabel: 'Assistant',
    portalRoute: '/portal/teacher',
    description: 'Assists with daily care logging, routines, and classroom activities.',
    branchScope: 'assigned',
    classroomScope: 'assigned',
    childScope: 'classroom',
    permissions: ['view', 'create', 'check_in'],
    allowedSections: ['overview', 'attendance', 'daily_care', 'learning', 'portals'],
  },
  daycare_caregiver: {
    id: 'daycare_caregiver',
    label: 'Daycare Caregiver',
    shortLabel: 'Caregiver',
    portalRoute: '/portal/teacher',
    description: 'Extended care logs, meals, water intake, rest/nap, and hygiene care.',
    branchScope: 'assigned',
    classroomScope: 'assigned',
    childScope: 'classroom',
    permissions: ['view', 'create', 'edit', 'check_in', 'check_out', 'view_wellness'],
    allowedSections: ['overview', 'attendance', 'daily_care', 'daycare', 'meals', 'portals'],
  },
  childcare_supervisor: {
    id: 'childcare_supervisor',
    label: 'Childcare Supervisor',
    shortLabel: 'Supervisor',
    portalRoute: '/daily-care',
    description: 'Reviews daily care reports, coverage ratios, and handover procedures.',
    branchScope: 'assigned',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ['view', 'create', 'edit', 'review', 'approve', 'publish', 'check_in', 'check_out', 'confirm_handover', 'view_wellness'],
    allowedSections: ['overview', 'children', 'attendance', 'classrooms', 'daily_care', 'wellness', 'daycare', 'staff', 'reports'],
  },
  safeguarding_staff: {
    id: 'safeguarding_staff',
    label: 'Designated Safeguarding Staff',
    shortLabel: 'Safeguarding',
    portalRoute: '/safeguarding',
    description: 'Restricted access to safeguarding concerns, incidents, and handover reviews.',
    branchScope: 'all',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ['view', 'create', 'edit', 'review', 'approve', 'view_wellness', 'view_safeguarding', 'export', 'print'],
    allowedSections: ['overview', 'children', 'attendance', 'wellness', 'reports'],
  },
  wellness_staff: {
    id: 'wellness_staff',
    label: 'Authorized Wellness Staff',
    shortLabel: 'Wellness',
    portalRoute: '/wellness',
    description: 'Allergy alerts, parent-provided care instructions, wellness, and first aid logs.',
    branchScope: 'assigned',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ['view', 'create', 'edit', 'review', 'view_wellness', 'print'],
    allowedSections: ['overview', 'children', 'wellness', 'meals', 'reports'],
  },
  accountant: {
    id: 'accountant',
    label: 'Accountant',
    shortLabel: 'Accountant',
    portalRoute: '/finance',
    description: 'Fee structures, collections, receipts, refunds, daycare billing, and payroll.',
    branchScope: 'all',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ['view', 'create', 'edit', 'review', 'approve', 'export', 'print', 'view_finance', 'view_payroll'],
    allowedSections: ['overview', 'finance', 'daycare', 'staff', 'reports'],
  },
  transport_coordinator: {
    id: 'transport_coordinator',
    label: 'Transport Coordinator',
    shortLabel: 'Transport',
    portalRoute: '/transport',
    description: 'Vehicles, drivers, routes, boarding points, and handover records.',
    branchScope: 'assigned',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ['view', 'create', 'edit', 'review', 'export', 'print'],
    allowedSections: ['overview', 'transport', 'children', 'reports'],
  },
  kitchen_coordinator: {
    id: 'kitchen_coordinator',
    label: 'Kitchen / Meal Coordinator',
    shortLabel: 'Kitchen',
    portalRoute: '/meals/menu',
    description: 'Weekly menus, dietary references, food service counts, and kitchen stock.',
    branchScope: 'assigned',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ['view', 'create', 'edit', 'view_wellness'],
    allowedSections: ['overview', 'meals', 'operations', 'reports'],
  },
  inventory_manager: {
    id: 'inventory_manager',
    label: 'Inventory Manager',
    shortLabel: 'Inventory',
    portalRoute: '/inventory',
    description: 'Toys, learning resources, supplies, cleaning checklists, and maintenance.',
    branchScope: 'assigned',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ['view', 'create', 'edit', 'export'],
    allowedSections: ['overview', 'operations', 'reports'],
  },
  parent_comm_coordinator: {
    id: 'parent_comm_coordinator',
    label: 'Parent Communication Coordinator',
    shortLabel: 'Parent Comm',
    portalRoute: '/communications/messages',
    description: 'Announcements, parent requests, media approval reviews, and messages.',
    branchScope: 'assigned',
    classroomScope: 'all',
    childScope: 'all',
    permissions: ['view', 'create', 'edit', 'review', 'publish', 'export'],
    allowedSections: ['overview', 'communication', 'events', 'reports'],
  },
  parent: {
    id: 'parent',
    label: 'Parent',
    shortLabel: 'Parent',
    portalRoute: '/portal/parent',
    description: 'Linked child daily timeline, attendance, reports, messages, fees, and requests.',
    branchScope: 'assigned',
    classroomScope: 'linked',
    childScope: 'linked',
    permissions: ['view', 'create', 'print'],
    allowedSections: ['portals', 'communication'],
  },
  authorized_guardian: {
    id: 'authorized_guardian',
    label: 'Authorized Guardian',
    shortLabel: 'Guardian',
    portalRoute: '/portal/parent',
    description: 'Limited linked-child view based on explicit guardian communication permissions.',
    branchScope: 'assigned',
    classroomScope: 'linked',
    childScope: 'linked',
    permissions: ['view', 'create'],
    allowedSections: ['portals'],
  },
  authorized_pickup: {
    id: 'authorized_pickup',
    label: 'Authorized Pickup Person',
    shortLabel: 'Pickup Demo',
    portalRoute: '/portal/parent',
    description: 'Minimal demonstration view showing pickup authorization status reminder only.',
    branchScope: 'assigned',
    classroomScope: 'linked',
    childScope: 'pickup_only',
    permissions: ['view'],
    allowedSections: ['portals'],
  },
};

export const ROLE_LIST = Object.values(ROLE_DEFINITIONS);

export function hasPermission(roleId: UserRoleId, perm: PermissionKey): boolean {
  return ROLE_DEFINITIONS[roleId]?.permissions.includes(perm) ?? false;
}
