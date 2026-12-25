export type RoleId =
  | 'admin'
  | 'owner'
  | 'gm'
  | 'sales_manager'
  | 'sales_consultant'
  | 'inventory_manager'
  | 'fi_executive'
  | 'delivery_coordinator'
  | 'after_sales'
  | 'accountant';

export type Permission =
  | 'dashboard.view'
  | 'crm.view'
  | 'crm.manage'
  | 'leads.assign'
  | 'quotations.create'
  | 'discounts.approve'
  | 'bookings.manage'
  | 'bookings.cancel'
  | 'inventory.view'
  | 'inventory.manage'
  | 'allocations.manage'
  | 'inventory.adjust'
  | 'procurement.manage'
  | 'procurement.approve'
  | 'finance_coord.manage'
  | 'exchange.manage'
  | 'exchange.approve'
  | 'delivery.manage'
  | 'pdi.manage'
  | 'delivery.complete'
  | 'after_sales.manage'
  | 'accounting.view'
  | 'accounting.manage'
  | 'reports.view'
  | 'reports.financial'
  | 'admin.manage'
  | 'settings.manage'
  | 'backup.manage';

export interface RoleDefinition {
  id: RoleId;
  label: string;
  shortLabel: string;
  description: string;
  permissions: Permission[];
}

const ALL_PERMISSIONS: Permission[] = [
  'dashboard.view',
  'crm.view',
  'crm.manage',
  'leads.assign',
  'quotations.create',
  'discounts.approve',
  'bookings.manage',
  'bookings.cancel',
  'inventory.view',
  'inventory.manage',
  'allocations.manage',
  'inventory.adjust',
  'procurement.manage',
  'procurement.approve',
  'finance_coord.manage',
  'exchange.manage',
  'exchange.approve',
  'delivery.manage',
  'pdi.manage',
  'delivery.complete',
  'after_sales.manage',
  'accounting.view',
  'accounting.manage',
  'reports.view',
  'reports.financial',
  'admin.manage',
  'settings.manage',
  'backup.manage',
];

export const ROLES: Record<RoleId, RoleDefinition> = {
  admin: {
    id: 'admin',
    label: 'Administrator',
    shortLabel: 'Admin',
    description: 'Full simulated system access, configuration, data management, and backup/restore.',
    permissions: ALL_PERMISSIONS,
  },
  owner: {
    id: 'owner',
    label: 'Dealership Owner',
    shortLabel: 'Owner',
    description: 'Business performance, profitability, multi-branch comparison, and targets.',
    permissions: ALL_PERMISSIONS.filter((p) => p !== 'backup.manage'),
  },
  gm: {
    id: 'gm',
    label: 'General Manager',
    shortLabel: 'GM',
    description: 'Showroom operations, staff assignments, discount approvals, and operational coordination.',
    permissions: ALL_PERMISSIONS.filter((p) => !['settings.manage', 'backup.manage'].includes(p)),
  },
  sales_manager: {
    id: 'sales_manager',
    label: 'Sales Manager',
    shortLabel: 'Sales Mgr',
    description: 'Lead distribution, pipeline monitoring, consultant performance, and booking approvals.',
    permissions: [
      'dashboard.view', 'crm.view', 'crm.manage', 'leads.assign', 'quotations.create',
      'discounts.approve', 'bookings.manage', 'bookings.cancel', 'inventory.view',
      'allocations.manage', 'exchange.manage', 'exchange.approve', 'delivery.manage',
      'reports.view',
    ],
  },
  sales_consultant: {
    id: 'sales_consultant',
    label: 'Sales Consultant',
    shortLabel: 'Consultant',
    description: 'Enquiries, follow-ups, test drives, quotations, and customer bookings.',
    permissions: [
      'dashboard.view', 'crm.view', 'crm.manage', 'quotations.create',
      'bookings.manage', 'inventory.view', 'exchange.manage',
    ],
  },
  inventory_manager: {
    id: 'inventory_manager',
    label: 'Inventory Manager',
    shortLabel: 'Inventory Mgr',
    description: 'Vehicle registration, VIN registry, allocations, transfers, and stock audits.',
    permissions: [
      'dashboard.view', 'inventory.view', 'inventory.manage', 'allocations.manage',
      'inventory.adjust', 'procurement.manage', 'procurement.approve', 'delivery.manage',
      'reports.view',
    ],
  },
  fi_executive: {
    id: 'fi_executive',
    label: 'Finance & Insurance Executive',
    shortLabel: 'F&I Exec',
    description: 'Demonstration finance coordination, insurance quotations, and registration checklists.',
    permissions: [
      'dashboard.view', 'crm.view', 'inventory.view', 'finance_coord.manage',
      'bookings.manage', 'reports.view',
    ],
  },
  delivery_coordinator: {
    id: 'delivery_coordinator',
    label: 'Delivery Coordinator',
    shortLabel: 'Delivery Coord',
    description: 'PDI, vehicle preparation, registration status, delivery scheduling, and handover.',
    permissions: [
      'dashboard.view', 'crm.view', 'inventory.view', 'delivery.manage',
      'pdi.manage', 'delivery.complete', 'reports.view',
    ],
  },
  after_sales: {
    id: 'after_sales',
    label: 'After-Sales Executive',
    shortLabel: 'After-Sales',
    description: 'Warranties, service appointments, reminders, complaints, and customer retention.',
    permissions: [
      'dashboard.view', 'crm.view', 'inventory.view', 'after_sales.manage', 'reports.view',
    ],
  },
  accountant: {
    id: 'accountant',
    label: 'Accountant',
    shortLabel: 'Accountant',
    description: 'Customer payments, invoices, supplier payments, expenses, and financial reporting.',
    permissions: [
      'dashboard.view', 'crm.view', 'inventory.view', 'accounting.view',
      'accounting.manage', 'procurement.manage', 'reports.view', 'reports.financial',
    ],
  },
};

export const ROLE_LIST = Object.values(ROLES);

export function hasPermission(roleId: RoleId, permission: Permission): boolean {
  return ROLES[roleId]?.permissions.includes(permission) ?? false;
}
