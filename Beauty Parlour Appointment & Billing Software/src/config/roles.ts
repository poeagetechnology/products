export type DemoRoleId =
  | 'super_admin'
  | 'business_owner'
  | 'branch_manager'
  | 'receptionist'
  | 'beautician'
  | 'bridal_artist'
  | 'cashier'
  | 'inventory_manager'
  | 'accountant';

export interface RoleDefinition {
  id: DemoRoleId;
  name: string;
  shortName: string;
  description: string;
  allowedModules: string[]; // '*' means all
  canApproveDiscounts: boolean;
  canApproveRefunds: boolean;
  canManageSettings: boolean;
  canManageStaff: boolean;
  canManageInventory: boolean;
  canViewAllBranches: boolean;
  canCreateInvoices: boolean;
  canRecordPayments: boolean;
  canApproveAdjustments: boolean;
  canManageBackup: boolean;
}

export const ROLES: Record<DemoRoleId, RoleDefinition> = {
  super_admin: {
    id: 'super_admin',
    name: 'Super Administrator',
    shortName: 'Super Admin',
    description: 'Full access to all modules, branches, settings, permissions, and backup/restore (demo).',
    allowedModules: ['*'],
    canApproveDiscounts: true,
    canApproveRefunds: true,
    canManageSettings: true,
    canManageStaff: true,
    canManageInventory: true,
    canViewAllBranches: true,
    canCreateInvoices: true,
    canRecordPayments: true,
    canApproveAdjustments: true,
    canManageBackup: true,
  },
  business_owner: {
    id: 'business_owner',
    name: 'Business Owner',
    shortName: 'Owner',
    description: 'Analytics, revenue, expenses, staff performance, inventory, and approval workflows (demo).',
    allowedModules: ['overview', 'appointments', 'customers', 'services', 'staff', 'inventory', 'procurement', 'billing', 'finance', 'retention', 'reports', 'admin'],
    canApproveDiscounts: true,
    canApproveRefunds: true,
    canManageSettings: true,
    canManageStaff: true,
    canManageInventory: true,
    canViewAllBranches: true,
    canCreateInvoices: true,
    canRecordPayments: true,
    canApproveAdjustments: true,
    canManageBackup: true,
  },
  branch_manager: {
    id: 'branch_manager',
    name: 'Branch Manager',
    shortName: 'Manager',
    description: 'Branch operations, scheduling, staff, inventory oversight, and discount approvals (demo).',
    allowedModules: ['overview', 'appointments', 'customers', 'services', 'staff', 'inventory', 'procurement', 'billing', 'finance', 'retention', 'reports', 'admin'],
    canApproveDiscounts: true,
    canApproveRefunds: true,
    canManageSettings: false,
    canManageStaff: true,
    canManageInventory: true,
    canViewAllBranches: false,
    canCreateInvoices: true,
    canRecordPayments: true,
    canApproveAdjustments: true,
    canManageBackup: false,
  },
  receptionist: {
    id: 'receptionist',
    name: 'Receptionist',
    shortName: 'Reception',
    description: 'Appointments, customers, walk-in queue, availability, rescheduling, and billing (demo).',
    allowedModules: ['overview', 'appointments', 'customers', 'services', 'billing', 'retention'],
    canApproveDiscounts: false,
    canApproveRefunds: false,
    canManageSettings: false,
    canManageStaff: false,
    canManageInventory: false,
    canViewAllBranches: false,
    canCreateInvoices: true,
    canRecordPayments: true,
    canApproveAdjustments: false,
    canManageBackup: false,
  },
  beautician: {
    id: 'beautician',
    name: 'Beautician',
    shortName: 'Beautician',
    description: 'Personal appointments, assigned services, completion, product usage, and notes (demo).',
    allowedModules: ['overview', 'appointments', 'customers', 'services', 'inventory'],
    canApproveDiscounts: false,
    canApproveRefunds: false,
    canManageSettings: false,
    canManageStaff: false,
    canManageInventory: false,
    canViewAllBranches: false,
    canCreateInvoices: false,
    canRecordPayments: false,
    canApproveAdjustments: false,
    canManageBackup: false,
  },
  bridal_artist: {
    id: 'bridal_artist',
    name: 'Bridal Makeup Artist',
    shortName: 'Bridal Artist',
    description: 'Bridal appointments, trial scheduling, booking requirements, assistants, and kits (demo).',
    allowedModules: ['overview', 'appointments', 'customers', 'services', 'inventory'],
    canApproveDiscounts: false,
    canApproveRefunds: false,
    canManageSettings: false,
    canManageStaff: false,
    canManageInventory: false,
    canViewAllBranches: false,
    canCreateInvoices: false,
    canRecordPayments: false,
    canApproveAdjustments: false,
    canManageBackup: false,
  },
  cashier: {
    id: 'cashier',
    name: 'Cashier',
    shortName: 'Cashier',
    description: 'POS billing, invoices, recorded customer payments, receipts, and daily closing (demo).',
    allowedModules: ['overview', 'appointments', 'customers', 'billing', 'finance'],
    canApproveDiscounts: false,
    canApproveRefunds: false,
    canManageSettings: false,
    canManageStaff: false,
    canManageInventory: false,
    canViewAllBranches: false,
    canCreateInvoices: true,
    canRecordPayments: true,
    canApproveAdjustments: false,
    canManageBackup: false,
  },
  inventory_manager: {
    id: 'inventory_manager',
    name: 'Inventory Manager',
    shortName: 'Inventory',
    description: 'Product catalogue, receipts, consumption, transfers, suppliers, and expiry tracking (demo).',
    allowedModules: ['overview', 'inventory', 'procurement', 'reports'],
    canApproveDiscounts: false,
    canApproveRefunds: false,
    canManageSettings: false,
    canManageStaff: false,
    canManageInventory: true,
    canViewAllBranches: true,
    canCreateInvoices: false,
    canRecordPayments: false,
    canApproveAdjustments: true,
    canManageBackup: false,
  },
  accountant: {
    id: 'accountant',
    name: 'Accountant',
    shortName: 'Accountant',
    description: 'Financial records, expenses, supplier bills, recorded payments, refunds, and reports (demo).',
    allowedModules: ['overview', 'billing', 'finance', 'procurement', 'reports', 'admin'],
    canApproveDiscounts: false,
    canApproveRefunds: true,
    canManageSettings: false,
    canManageStaff: false,
    canManageInventory: false,
    canViewAllBranches: true,
    canCreateInvoices: true,
    canRecordPayments: true,
    canApproveAdjustments: false,
    canManageBackup: false,
  },
};

export const ROLE_LIST = Object.values(ROLES);

export function canAccessModule(roleId: DemoRoleId, moduleKey: string): boolean {
  const role = ROLES[roleId];
  if (!role) return false;
  if (role.allowedModules.includes('*')) return true;
  return role.allowedModules.includes(moduleKey);
}
