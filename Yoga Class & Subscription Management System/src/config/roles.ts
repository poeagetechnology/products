export type RoleKey =
  | 'super_admin'
  | 'owner'
  | 'studio_manager'
  | 'receptionist'
  | 'instructor'
  | 'program_coordinator'
  | 'membership_executive'
  | 'accountant'
  | 'studio_assistant'
  | 'demo_student'

export interface RoleDefinition {
  key: RoleKey
  label: string
  shortLabel: string
  description: string
  allowedSections: string[]
  canWrite: boolean
  canManageSettings: boolean
  canManageFinance: boolean
  canManageBackup: boolean
  isStudentView?: boolean
}

export const ROLE_DEFINITIONS: Record<RoleKey, RoleDefinition> = {
  super_admin: {
    key: 'super_admin',
    label: 'Super Administrator',
    shortLabel: 'Super Admin',
    description: 'Complete application access across all branches, settings, roles, and local backups.',
    allowedSections: ['overview', 'students', 'subscriptions', 'classes', 'programs', 'instructors', 'operations', 'billing', 'inventory', 'intelligence', 'admin'],
    canWrite: true,
    canManageSettings: true,
    canManageFinance: true,
    canManageBackup: true,
  },
  owner: {
    key: 'owner',
    label: 'Yoga Centre Owner',
    shortLabel: 'Owner',
    description: 'Subscription performance, financial analytics, instructor productivity, and branch comparisons.',
    allowedSections: ['overview', 'students', 'subscriptions', 'classes', 'programs', 'instructors', 'operations', 'billing', 'inventory', 'intelligence', 'admin'],
    canWrite: true,
    canManageSettings: true,
    canManageFinance: true,
    canManageBackup: true,
  },
  studio_manager: {
    key: 'studio_manager',
    label: 'Studio Manager',
    shortLabel: 'Manager',
    description: 'Class schedules, student enrollments, subscription management, and studio availability.',
    allowedSections: ['overview', 'students', 'subscriptions', 'classes', 'programs', 'instructors', 'operations', 'intelligence', 'admin'],
    canWrite: true,
    canManageSettings: false,
    canManageFinance: false,
    canManageBackup: false,
  },
  receptionist: {
    key: 'receptionist',
    label: 'Receptionist',
    shortLabel: 'Reception',
    description: 'Student registration, trial classes, reservations, attendance, and billing assistance.',
    allowedSections: ['overview', 'students', 'subscriptions', 'classes', 'programs', 'operations', 'billing', 'admin'],
    canWrite: true,
    canManageSettings: false,
    canManageFinance: false,
    canManageBackup: false,
  },
  instructor: {
    key: 'instructor',
    label: 'Yoga Instructor',
    shortLabel: 'Instructor',
    description: 'Assigned batches, classes, student attendance, private sessions, and teaching schedule.',
    allowedSections: ['overview', 'classes', 'programs', 'instructors', 'admin'],
    canWrite: true,
    canManageSettings: false,
    canManageFinance: false,
    canManageBackup: false,
  },
  program_coordinator: {
    key: 'program_coordinator',
    label: 'Program Coordinator',
    shortLabel: 'Programs',
    description: 'Workshops, corporate programs, meditation sessions, and retreat demonstration programs.',
    allowedSections: ['overview', 'students', 'classes', 'programs', 'instructors', 'intelligence', 'admin'],
    canWrite: true,
    canManageSettings: false,
    canManageFinance: false,
    canManageBackup: false,
  },
  membership_executive: {
    key: 'membership_executive',
    label: 'Membership Executive',
    shortLabel: 'Membership',
    description: 'New subscriptions, renewals, student follow-ups, referrals, and subscription upgrades.',
    allowedSections: ['overview', 'students', 'subscriptions', 'classes', 'intelligence', 'admin'],
    canWrite: true,
    canManageSettings: false,
    canManageFinance: false,
    canManageBackup: false,
  },
  accountant: {
    key: 'accountant',
    label: 'Accountant',
    shortLabel: 'Accountant',
    description: 'Invoices, payments, expenses, refunds, instructor compensation, and financial reports.',
    allowedSections: ['overview', 'subscriptions', 'instructors', 'billing', 'inventory', 'intelligence', 'admin'],
    canWrite: true,
    canManageSettings: false,
    canManageFinance: true,
    canManageBackup: false,
  },
  studio_assistant: {
    key: 'studio_assistant',
    label: 'Studio Assistant',
    shortLabel: 'Assistant',
    description: 'Studio preparation, yoga mat allocation, equipment, cleaning tasks, and checklists.',
    allowedSections: ['overview', 'classes', 'operations', 'inventory', 'admin'],
    canWrite: true,
    canManageSettings: false,
    canManageFinance: false,
    canManageBackup: false,
  },
  demo_student: {
    key: 'demo_student',
    label: 'Demo Student',
    shortLabel: 'Student',
    description: 'Restricted student workspace showing own fictional subscription, credits, and bookings.',
    allowedSections: ['overview', 'admin'],
    canWrite: false,
    canManageSettings: false,
    canManageFinance: false,
    canManageBackup: false,
    isStudentView: true,
  },
}

export const ROLE_LIST = Object.values(ROLE_DEFINITIONS)
