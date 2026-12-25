export type UserRole =
  | 'admin'
  | 'owner'
  | 'sales'
  | 'coordinator'
  | 'technician'
  | 'inventory'
  | 'purchase'
  | 'accountant';

export interface RoleDefinition {
  id: UserRole;
  label: string;
  description: string;
  allowedModules: string[]; // '*' means all
  canEdit: boolean;
  canApprove: boolean;
  canManageSettings: boolean;
}

export const ROLES: Record<UserRole, RoleDefinition> = {
  admin: {
    id: 'admin',
    label: 'Administrator',
    description: 'Full access to all modules, settings, data management, and reports (simulated).',
    allowedModules: ['*'],
    canEdit: true,
    canApprove: true,
    canManageSettings: true,
  },
  owner: {
    id: 'owner',
    label: 'Business Owner',
    description: 'Business dashboard, sales, AMC revenue, profitability, and reporting.',
    allowedModules: ['*'],
    canEdit: true,
    canApprove: true,
    canManageSettings: false,
  },
  sales: {
    id: 'sales',
    label: 'Sales Executive',
    description: 'Leads, customers, locations, quotations, sales orders, and installation requests.',
    allowedModules: [
      'dashboard', 'leads', 'customers', 'locations', 'quotations', 'sales-orders',
      'installations', 'installation-calendar', 'installed-purifiers', 'products',
      'amc-contracts', 'amc-renewals', 'notifications', 'documents', 'about',
    ],
    canEdit: true,
    canApprove: false,
    canManageSettings: false,
  },
  coordinator: {
    id: 'coordinator',
    label: 'Service Coordinator',
    description: 'Service requests, work orders, dispatch, maintenance, filter replacements, and AMC renewals.',
    allowedModules: [
      'dashboard', 'customers', 'locations', 'installations', 'installation-calendar',
      'installed-purifiers', 'serial-registry', 'purifier-history', 'service-observations',
      'service-requests', 'work-orders', 'dispatch', 'service-calendar', 'filter-replacements',
      'maintenance', 'service-packages', 'amc-contracts', 'amc-renewals', 'subscriptions',
      'warranties', 'rma', 'technicians', 'attendance', 'technician-performance',
      'notifications', 'documents', 'reports', 'about',
    ],
    canEdit: true,
    canApprove: true,
    canManageSettings: false,
  },
  technician: {
    id: 'technician',
    label: 'Field Technician',
    description: 'Assigned jobs, service observations, filter replacement, technician stock, and completions.',
    allowedModules: [
      'dashboard', 'installed-purifiers', 'purifier-history', 'service-observations',
      'service-requests', 'work-orders', 'service-calendar', 'filter-replacements',
      'maintenance', 'technician-stock', 'material-issues', 'attendance', 'notifications', 'about',
    ],
    canEdit: true,
    canApprove: false,
    canManageSettings: false,
  },
  inventory: {
    id: 'inventory',
    label: 'Inventory Manager',
    description: 'Products, spare parts, warehouses, technician stock, transfers, and adjustments.',
    allowedModules: [
      'dashboard', 'products', 'inventory', 'warehouses', 'technician-stock',
      'material-issues', 'stock-transfers', 'stock-adjustments', 'serial-registry',
      'goods-receipts', 'purchase-orders', 'reports', 'notifications', 'about',
    ],
    canEdit: true,
    canApprove: true,
    canManageSettings: false,
  },
  purchase: {
    id: 'purchase',
    label: 'Purchase Manager',
    description: 'Suppliers, purchase orders, goods receipts, purchase returns, and supplier payments.',
    allowedModules: [
      'dashboard', 'products', 'inventory', 'warehouses', 'suppliers', 'purchase-orders',
      'goods-receipts', 'purchase-returns', 'supplier-payments', 'reports', 'notifications', 'about',
    ],
    canEdit: true,
    canApprove: true,
    canManageSettings: false,
  },
  accountant: {
    id: 'accountant',
    label: 'Accountant',
    description: 'Invoices, customer payments, collections, expenses, supplier payments, and profitability.',
    allowedModules: [
      'dashboard', 'customers', 'sales-orders', 'amc-contracts', 'subscriptions',
      'suppliers', 'supplier-payments', 'invoices', 'payments', 'collections',
      'expenses', 'profitability', 'reports', 'documents', 'activity', 'about',
    ],
    canEdit: true,
    canApprove: true,
    canManageSettings: false,
  },
};

export const ROLE_LIST = Object.values(ROLES);

export function canAccessModule(role: UserRole, moduleId: string): boolean {
  const def = ROLES[role];
  if (!def) return false;
  if (def.allowedModules.includes('*')) return true;
  return def.allowedModules.includes(moduleId);
}
