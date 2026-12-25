export type DemoRoleId =
  | 'super_admin'
  | 'salon_owner'
  | 'regional_manager'
  | 'branch_manager'
  | 'membership_exec'
  | 'receptionist'
  | 'stylist'
  | 'hr_coordinator'
  | 'cashier'
  | 'inventory_manager'
  | 'accountant';

export interface RoleDefinition {
  id: DemoRoleId;
  name: string;
  description: string;
  allowedModules: string[]; // '*' means all
  canApprove: boolean;
  canDeleteOrArchive: boolean;
  canManageSettings: boolean;
  canExport: boolean;
  defaultRoute: string;
}

export const DEMO_ROLES: RoleDefinition[] = [
  {
    id: 'super_admin',
    name: 'Super Administrator',
    description: 'Complete software access across all branches, settings, and backup controls.',
    allowedModules: ['*'],
    canApprove: true,
    canDeleteOrArchive: true,
    canManageSettings: true,
    canExport: true,
    defaultRoute: '/dashboard',
  },
  {
    id: 'salon_owner',
    name: 'Salon Owner',
    description: 'Membership performance, revenue, workforce productivity, and branch comparison.',
    allowedModules: ['*'],
    canApprove: true,
    canDeleteOrArchive: false,
    canManageSettings: true,
    canExport: true,
    defaultRoute: '/dashboard',
  },
  {
    id: 'regional_manager',
    name: 'Regional Manager',
    description: 'Assigned branches, membership trends, staff assignments, and operational reports.',
    allowedModules: ['overview', 'members', 'crm', 'services', 'workforce', 'branches', 'finance', 'admin'],
    canApprove: true,
    canDeleteOrArchive: false,
    canManageSettings: false,
    canExport: true,
    defaultRoute: '/dashboard',
  },
  {
    id: 'branch_manager',
    name: 'Branch Manager',
    description: 'Local memberships, staff scheduling, attendance, appointments, and inventory.',
    allowedModules: ['overview', 'members', 'crm', 'services', 'workforce', 'billing', 'inventory', 'branches', 'admin'],
    canApprove: true,
    canDeleteOrArchive: false,
    canManageSettings: false,
    canExport: true,
    defaultRoute: '/operations',
  },
  {
    id: 'membership_exec',
    name: 'Membership Executive',
    description: 'Member enrollment, plan selection, renewals, upgrades, and retention follow-ups.',
    allowedModules: ['overview', 'members', 'crm', 'services', 'billing', 'admin'],
    canApprove: false,
    canDeleteOrArchive: false,
    canManageSettings: false,
    canExport: true,
    defaultRoute: '/workspace',
  },
  {
    id: 'receptionist',
    name: 'Receptionist',
    description: 'Member lookup, check-in, appointments, walk-ins, and customer registration.',
    allowedModules: ['overview', 'members', 'crm', 'services', 'admin'],
    canApprove: false,
    canDeleteOrArchive: false,
    canManageSettings: false,
    canExport: false,
    defaultRoute: '/members/check-in',
  },
  {
    id: 'stylist',
    name: 'Stylist / Therapist',
    description: 'Personal schedule, assigned services, customer preferences, and performance.',
    allowedModules: ['overview', 'services', 'workforce', 'admin'],
    canApprove: false,
    canDeleteOrArchive: false,
    canManageSettings: false,
    canExport: false,
    defaultRoute: '/workspace',
  },
  {
    id: 'hr_coordinator',
    name: 'HR & Workforce Coordinator',
    description: 'Employees, shifts, attendance, leave, training, and commission review.',
    allowedModules: ['overview', 'workforce', 'admin'],
    canApprove: true,
    canDeleteOrArchive: false,
    canManageSettings: false,
    canExport: true,
    defaultRoute: '/staff',
  },
  {
    id: 'cashier',
    name: 'Cashier',
    description: 'POS, billing, customer payments, authorized discounts, receipts, and cash closing.',
    allowedModules: ['overview', 'members', 'crm', 'billing', 'admin'],
    canApprove: false,
    canDeleteOrArchive: false,
    canManageSettings: false,
    canExport: true,
    defaultRoute: '/billing/pos',
  },
  {
    id: 'inventory_manager',
    name: 'Inventory Manager',
    description: 'Inventory, suppliers, purchase orders, goods receipts, and consumption.',
    allowedModules: ['overview', 'inventory', 'branches', 'admin'],
    canApprove: true,
    canDeleteOrArchive: false,
    canManageSettings: false,
    canExport: true,
    defaultRoute: '/inventory/products',
  },
  {
    id: 'accountant',
    name: 'Accountant',
    description: 'Invoices, expenses, supplier bills, staff payments, and financial reports.',
    allowedModules: ['overview', 'billing', 'finance', 'workforce', 'admin'],
    canApprove: true,
    canDeleteOrArchive: false,
    canManageSettings: false,
    canExport: true,
    defaultRoute: '/finance/overview',
  },
];

export function getRoleById(id: DemoRoleId): RoleDefinition {
  return DEMO_ROLES.find((r) => r.id === id) || DEMO_ROLES[0];
}

export function canAccessModule(roleId: DemoRoleId, moduleKey: string): boolean {
  const role = getRoleById(roleId);
  if (role.allowedModules.includes('*')) return true;
  return role.allowedModules.includes(moduleKey);
}
