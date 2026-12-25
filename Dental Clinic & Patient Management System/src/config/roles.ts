export type UserRoleId =
  | 'super_admin'
  | 'clinic_owner'
  | 'clinic_manager'
  | 'receptionist'
  | 'dentist'
  | 'orthodontist'
  | 'dental_assistant'
  | 'lab_coordinator'
  | 'accountant'
  | 'inventory_manager'
  | 'hr_admin';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'restore'
  | 'approve'
  | 'export'
  | 'manage_settings';

export type ModuleKey =
  | 'dashboard'
  | 'today'
  | 'appointments'
  | 'patients'
  | 'dental_chart'
  | 'consultations'
  | 'treatment_plans'
  | 'treatment_sessions'
  | 'orthodontics'
  | 'implants'
  | 'imaging'
  | 'prescriptions'
  | 'dentists'
  | 'chairs'
  | 'procedures'
  | 'dental_lab'
  | 'sterilization'
  | 'equipment'
  | 'follow_ups'
  | 'inventory'
  | 'medicines'
  | 'suppliers'
  | 'procurement'
  | 'estimates'
  | 'billing'
  | 'payments'
  | 'insurance'
  | 'expenses'
  | 'employees'
  | 'attendance'
  | 'leave'
  | 'payroll'
  | 'feedback'
  | 'reports'
  | 'notifications'
  | 'activity'
  | 'settings'
  | 'help';

export interface RoleDefinition {
  id: UserRoleId;
  name: string;
  shortName: string;
  description: string;
  demoUserName: string;
  demoEmail: string;
  permissions: Record<ModuleKey, PermissionAction[]>;
}

const ALL_ACTIONS: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'archive',
  'restore',
  'approve',
  'export',
  'manage_settings',
];

const ALL_MODULES: ModuleKey[] = [
  'dashboard',
  'today',
  'appointments',
  'patients',
  'dental_chart',
  'consultations',
  'treatment_plans',
  'treatment_sessions',
  'orthodontics',
  'implants',
  'imaging',
  'prescriptions',
  'dentists',
  'chairs',
  'procedures',
  'dental_lab',
  'sterilization',
  'equipment',
  'follow_ups',
  'inventory',
  'medicines',
  'suppliers',
  'procurement',
  'estimates',
  'billing',
  'payments',
  'insurance',
  'expenses',
  'employees',
  'attendance',
  'leave',
  'payroll',
  'feedback',
  'reports',
  'notifications',
  'activity',
  'settings',
  'help',
];

function fullAccess(): Record<ModuleKey, PermissionAction[]> {
  return ALL_MODULES.reduce((acc, mod) => {
    acc[mod] = [...ALL_ACTIONS];
    return acc;
  }, {} as Record<ModuleKey, PermissionAction[]>);
}

function buildMatrix(
  overrides: Partial<Record<ModuleKey, PermissionAction[]>>,
  fallback: PermissionAction[] = []
): Record<ModuleKey, PermissionAction[]> {
  return ALL_MODULES.reduce((acc, mod) => {
    acc[mod] = overrides[mod] ? [...overrides[mod]!] : [...fallback];
    return acc;
  }, {} as Record<ModuleKey, PermissionAction[]>);
}

export const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    id: 'super_admin',
    name: 'Super Administrator',
    shortName: 'Super Admin',
    description: 'Full demonstration access across all modules, settings, and exports.',
    demoUserName: 'Dr. Karthikeyan Sundaram',
    demoEmail: 'admin.demo@poeagedental.example.com',
    permissions: fullAccess(),
  },
  {
    id: 'clinic_owner',
    name: 'Clinic Owner',
    shortName: 'Owner',
    description: 'Business overview, revenue, expenses, operational performance, settings, and reports.',
    demoUserName: 'Dr. Meenakshi Narayanan',
    demoEmail: 'owner.demo@poeagedental.example.com',
    permissions: fullAccess(),
  },
  {
    id: 'clinic_manager',
    name: 'Clinic Manager',
    shortName: 'Manager',
    description: 'Daily operations, chair scheduling, staff coordination, approvals, and reports.',
    demoUserName: 'Senthil Kumar R.',
    demoEmail: 'manager.demo@poeagedental.example.com',
    permissions: buildMatrix(
      { settings: ['view', 'edit'], payroll: ['view', 'export'] },
      ['view', 'create', 'edit', 'archive', 'restore', 'approve', 'export']
    ),
  },
  {
    id: 'receptionist',
    name: 'Receptionist',
    shortName: 'Reception',
    description: 'Patient registration, appointments, check-in, queue management, estimates, and billing desk.',
    demoUserName: 'Priya Dharshini V.',
    demoEmail: 'reception.demo@poeagedental.example.com',
    permissions: buildMatrix({
      dashboard: ['view'],
      today: ['view', 'create', 'edit'],
      appointments: ['view', 'create', 'edit', 'export'],
      patients: ['view', 'create', 'edit', 'export'],
      dental_chart: ['view'],
      consultations: ['view'],
      treatment_plans: ['view'],
      treatment_sessions: ['view'],
      orthodontics: ['view'],
      implants: ['view'],
      imaging: ['view', 'create'],
      dentists: ['view'],
      chairs: ['view', 'edit'],
      procedures: ['view'],
      follow_ups: ['view', 'create', 'edit'],
      estimates: ['view', 'create', 'edit', 'export'],
      billing: ['view', 'create', 'export'],
      payments: ['view', 'create', 'export'],
      insurance: ['view', 'create'],
      feedback: ['view', 'create', 'edit'],
      notifications: ['view'],
      help: ['view'],
    }),
  },
  {
    id: 'dentist',
    name: 'Dentist',
    shortName: 'Dentist',
    description: 'Assigned patients, consultations, dental charting, treatment plans, sessions, and demo prescriptions.',
    demoUserName: 'Dr. Vigneshwaran M.',
    demoEmail: 'vignesh.demo@poeagedental.example.com',
    permissions: buildMatrix({
      dashboard: ['view'],
      today: ['view', 'edit'],
      appointments: ['view', 'create', 'edit'],
      patients: ['view', 'create', 'edit'],
      dental_chart: ['view', 'create', 'edit', 'export'],
      consultations: ['view', 'create', 'edit', 'export'],
      treatment_plans: ['view', 'create', 'edit', 'export'],
      treatment_sessions: ['view', 'create', 'edit', 'export'],
      orthodontics: ['view'],
      implants: ['view', 'create', 'edit'],
      imaging: ['view', 'create', 'edit'],
      prescriptions: ['view', 'create', 'edit', 'export'],
      dentists: ['view'],
      chairs: ['view'],
      procedures: ['view'],
      dental_lab: ['view', 'create', 'edit'],
      sterilization: ['view'],
      follow_ups: ['view', 'create', 'edit'],
      estimates: ['view', 'create'],
      billing: ['view'],
      inventory: ['view'],
      medicines: ['view'],
      notifications: ['view'],
      help: ['view'],
    }),
  },
  {
    id: 'orthodontist',
    name: 'Orthodontist',
    shortName: 'Orthodontist',
    description: 'Assigned orthodontic cases, milestones, dental charting, and follow-up scheduling.',
    demoUserName: 'Dr. Ananya Subramanian',
    demoEmail: 'ananya.demo@poeagedental.example.com',
    permissions: buildMatrix({
      dashboard: ['view'],
      today: ['view', 'edit'],
      appointments: ['view', 'create', 'edit'],
      patients: ['view', 'edit'],
      dental_chart: ['view', 'create', 'edit', 'export'],
      consultations: ['view', 'create', 'edit'],
      treatment_plans: ['view', 'create', 'edit'],
      treatment_sessions: ['view', 'create', 'edit'],
      orthodontics: ['view', 'create', 'edit', 'export'],
      imaging: ['view', 'create'],
      prescriptions: ['view', 'create', 'edit'],
      dentists: ['view'],
      chairs: ['view'],
      procedures: ['view'],
      dental_lab: ['view', 'create', 'edit'],
      follow_ups: ['view', 'create', 'edit'],
      estimates: ['view', 'create'],
      notifications: ['view'],
      help: ['view'],
    }),
  },
  {
    id: 'dental_assistant',
    name: 'Dental Assistant',
    shortName: 'Assistant',
    description: 'Chair coordination, turnover tasks, sterilization documentation, and material usage logs.',
    demoUserName: 'Kavitha Balasubramanian',
    demoEmail: 'assistant.demo@poeagedental.example.com',
    permissions: buildMatrix({
      dashboard: ['view'],
      today: ['view', 'edit'],
      appointments: ['view', 'edit'],
      patients: ['view'],
      dental_chart: ['view'],
      treatment_sessions: ['view', 'edit'],
      chairs: ['view', 'edit'],
      sterilization: ['view', 'create', 'edit'],
      equipment: ['view', 'edit'],
      inventory: ['view', 'create', 'edit'],
      medicines: ['view'],
      dental_lab: ['view'],
      follow_ups: ['view'],
      notifications: ['view'],
      help: ['view'],
    }),
  },
  {
    id: 'lab_coordinator',
    name: 'Dental Laboratory Coordinator',
    shortName: 'Lab Coord.',
    description: 'External laboratory partners, case tracking, delivery status, and lab cost documentation.',
    demoUserName: 'Aravind Natarajan',
    demoEmail: 'lab.demo@poeagedental.example.com',
    permissions: buildMatrix({
      dashboard: ['view'],
      patients: ['view'],
      dental_lab: ['view', 'create', 'edit', 'export'],
      appointments: ['view'],
      dentists: ['view'],
      treatment_plans: ['view'],
      implants: ['view'],
      orthodontics: ['view'],
      suppliers: ['view'],
      notifications: ['view'],
      help: ['view'],
    }),
  },
  {
    id: 'accountant',
    name: 'Accountant',
    shortName: 'Accountant',
    description: 'Billing, payment recording, credit notes, expenses, patient statements, and financial reports.',
    demoUserName: 'Rajeshwari Venkat',
    demoEmail: 'accounts.demo@poeagedental.example.com',
    permissions: buildMatrix({
      dashboard: ['view'],
      patients: ['view'],
      estimates: ['view', 'create', 'edit', 'export'],
      billing: ['view', 'create', 'edit', 'approve', 'export'],
      payments: ['view', 'create', 'edit', 'approve', 'export'],
      insurance: ['view', 'create', 'edit', 'export'],
      expenses: ['view', 'create', 'edit', 'approve', 'export'],
      suppliers: ['view'],
      procurement: ['view', 'approve'],
      payroll: ['view', 'approve', 'export'],
      reports: ['view', 'export'],
      activity: ['view', 'export'],
      notifications: ['view'],
      help: ['view'],
    }),
  },
  {
    id: 'inventory_manager',
    name: 'Inventory Manager',
    shortName: 'Inventory',
    description: 'Dental materials, medicine inventory, batches, stock movements, suppliers, and purchase orders.',
    demoUserName: 'Prakash Murugesan',
    demoEmail: 'inventory.demo@poeagedental.example.com',
    permissions: buildMatrix({
      dashboard: ['view'],
      inventory: ['view', 'create', 'edit', 'archive', 'restore', 'export'],
      medicines: ['view', 'create', 'edit', 'archive', 'restore', 'export'],
      suppliers: ['view', 'create', 'edit', 'export'],
      procurement: ['view', 'create', 'edit', 'approve', 'export'],
      equipment: ['view', 'edit'],
      sterilization: ['view'],
      reports: ['view', 'export'],
      notifications: ['view'],
      help: ['view'],
    }),
  },
  {
    id: 'hr_admin',
    name: 'HR Administrator',
    shortName: 'HR Admin',
    description: 'Employee directory, shifts, attendance, leave management, and demonstration payroll.',
    demoUserName: 'Divya Krishnan',
    demoEmail: 'hr.demo@poeagedental.example.com',
    permissions: buildMatrix({
      dashboard: ['view'],
      dentists: ['view', 'edit'],
      employees: ['view', 'create', 'edit', 'archive', 'restore', 'export'],
      attendance: ['view', 'create', 'edit', 'export'],
      leave: ['view', 'create', 'edit', 'approve', 'export'],
      payroll: ['view', 'create', 'edit', 'approve', 'export'],
      feedback: ['view'],
      reports: ['view', 'export'],
      notifications: ['view'],
      help: ['view'],
    }),
  },
];

export const ROLE_MAP: Record<UserRoleId, RoleDefinition> = ROLE_DEFINITIONS.reduce((acc, r) => {
  acc[r.id] = r;
  return acc;
}, {} as Record<UserRoleId, RoleDefinition>);

export function hasPermission(
  roleId: UserRoleId,
  module: ModuleKey,
  action: PermissionAction = 'view',
  customOverrides?: Partial<Record<UserRoleId, Partial<Record<ModuleKey, PermissionAction[]>>>>
): boolean {
  const custom = customOverrides?.[roleId]?.[module];
  if (custom) return custom.includes(action);
  const role = ROLE_MAP[roleId];
  if (!role) return false;
  return role.permissions[module]?.includes(action) ?? false;
}
