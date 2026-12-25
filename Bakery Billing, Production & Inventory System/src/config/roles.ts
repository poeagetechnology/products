export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'restore'
  | 'approve'
  | 'export'
  | 'manageSettings';

export type ModuleKey =
  | 'dashboard'
  | 'pos'
  | 'sales'
  | 'products'
  | 'barcodes'
  | 'ingredients'
  | 'recipes'
  | 'production'
  | 'quality'
  | 'inventory'
  | 'wastage'
  | 'procurement'
  | 'customCakes'
  | 'orders'
  | 'wholesale'
  | 'delivery'
  | 'customers'
  | 'finance'
  | 'cashCounter'
  | 'expenses'
  | 'profitability'
  | 'hr'
  | 'equipment'
  | 'reports'
  | 'settings';

export type RoleCode =
  | 'super_admin'
  | 'bakery_owner'
  | 'branch_manager'
  | 'cashier'
  | 'sales_executive'
  | 'production_manager'
  | 'baker'
  | 'cake_decorator'
  | 'inventory_manager'
  | 'purchase_manager'
  | 'delivery_coordinator'
  | 'accountant'
  | 'hr_admin';

export interface RoleDefinition {
  code: RoleCode;
  name: string;
  description: string;
  defaultUser: string;
  permissions: Record<PermissionAction, boolean>;
  allowedModules: ModuleKey[] | 'all';
}

const ALL_TRUE: Record<PermissionAction, boolean> = {
  view: true,
  create: true,
  edit: true,
  archive: true,
  restore: true,
  approve: true,
  export: true,
  manageSettings: true,
};

export const ROLES: RoleDefinition[] = [
  {
    code: 'super_admin',
    name: 'Super Administrator',
    description: 'Full demonstration access across all bakery operations and configuration.',
    defaultUser: 'Karthik Subramanian',
    permissions: { ...ALL_TRUE },
    allowedModules: 'all',
  },
  {
    code: 'bakery_owner',
    name: 'Bakery Owner',
    description: 'Executive visibility into profitability, production, sales, and branch operations.',
    defaultUser: 'Meenakshi Sundaram',
    permissions: { ...ALL_TRUE },
    allowedModules: 'all',
  },
  {
    code: 'branch_manager',
    name: 'Branch Manager',
    description: 'Daily branch sales, stock transfers, shift closures, and staff supervision.',
    defaultUser: 'Senthil Nathan',
    permissions: {
      view: true,
      create: true,
      edit: true,
      archive: true,
      restore: false,
      approve: true,
      export: true,
      manageSettings: false,
    },
    allowedModules: [
      'dashboard', 'pos', 'sales', 'products', 'inventory', 'wastage', 'customCakes',
      'orders', 'wholesale', 'delivery', 'customers', 'cashCounter', 'expenses',
      'profitability', 'hr', 'equipment', 'reports',
    ],
  },
  {
    code: 'cashier',
    name: 'Cashier',
    description: 'High-speed POS billing, discounts within limit, receipts, and cash reconciliation.',
    defaultUser: 'Divya Krishnan',
    permissions: {
      view: true,
      create: true,
      edit: false,
      archive: false,
      restore: false,
      approve: false,
      export: false,
      manageSettings: false,
    },
    allowedModules: ['dashboard', 'pos', 'sales', 'customers', 'cashCounter', 'customCakes', 'orders'],
  },
  {
    code: 'sales_executive',
    name: 'Sales Executive',
    description: 'Customer orders, wholesale accounts, custom cake enquiries, and customer directory.',
    defaultUser: 'Aravind Raj',
    permissions: {
      view: true,
      create: true,
      edit: true,
      archive: false,
      restore: false,
      approve: false,
      export: true,
      manageSettings: false,
    },
    allowedModules: ['dashboard', 'pos', 'sales', 'products', 'customCakes', 'orders', 'wholesale', 'delivery', 'customers', 'reports'],
  },
  {
    code: 'production_manager',
    name: 'Production Manager',
    description: 'Recipes, costing, production planning, batch tracking, and wastage control.',
    defaultUser: 'Prabhu Deva',
    permissions: {
      view: true,
      create: true,
      edit: true,
      archive: true,
      restore: true,
      approve: true,
      export: true,
      manageSettings: false,
    },
    allowedModules: ['dashboard', 'products', 'ingredients', 'recipes', 'production', 'quality', 'inventory', 'wastage', 'equipment', 'customCakes', 'reports'],
  },
  {
    code: 'baker',
    name: 'Baker',
    description: 'Assigned production batches, ingredient usage logging, and output recording.',
    defaultUser: 'Murugan Vel',
    permissions: {
      view: true,
      create: true,
      edit: true,
      archive: false,
      restore: false,
      approve: false,
      export: false,
      manageSettings: false,
    },
    allowedModules: ['dashboard', 'recipes', 'production', 'quality', 'inventory', 'wastage'],
  },
  {
    code: 'cake_decorator',
    name: 'Cake Decorator',
    description: 'Custom cake queue, design references, preparation milestones, and decoration schedule.',
    defaultUser: 'Ananya Balasubramanian',
    permissions: {
      view: true,
      create: false,
      edit: true,
      archive: false,
      restore: false,
      approve: false,
      export: false,
      manageSettings: false,
    },
    allowedModules: ['dashboard', 'customCakes', 'orders', 'production', 'products'],
  },
  {
    code: 'inventory_manager',
    name: 'Inventory Manager',
    description: 'Raw materials, packaging, finished goods, batch expiry, adjustments, and transfers.',
    defaultUser: 'Ramesh Babu',
    permissions: {
      view: true,
      create: true,
      edit: true,
      archive: true,
      restore: true,
      approve: true,
      export: true,
      manageSettings: false,
    },
    allowedModules: ['dashboard', 'products', 'ingredients', 'inventory', 'wastage', 'procurement', 'barcodes', 'reports'],
  },
  {
    code: 'purchase_manager',
    name: 'Purchase Manager',
    description: 'Suppliers, purchase requests, purchase orders, goods receipt, and payables.',
    defaultUser: 'Lakshmi Narayanan',
    permissions: {
      view: true,
      create: true,
      edit: true,
      archive: false,
      restore: false,
      approve: true,
      export: true,
      manageSettings: false,
    },
    allowedModules: ['dashboard', 'ingredients', 'inventory', 'procurement', 'finance', 'reports'],
  },
  {
    code: 'delivery_coordinator',
    name: 'Delivery Coordinator',
    description: 'Delivery schedules, pickup readiness, driver assignments, and order fulfillment notes.',
    defaultUser: 'Vignesh Kumar',
    permissions: {
      view: true,
      create: true,
      edit: true,
      archive: false,
      restore: false,
      approve: false,
      export: false,
      manageSettings: false,
    },
    allowedModules: ['dashboard', 'customCakes', 'orders', 'wholesale', 'delivery'],
  },
  {
    code: 'accountant',
    name: 'Accountant',
    description: 'Invoices, payments, refunds, expenses, cash reconciliation, and profitability reports.',
    defaultUser: 'Sridevi Iyer',
    permissions: {
      view: true,
      create: true,
      edit: true,
      archive: false,
      restore: false,
      approve: true,
      export: true,
      manageSettings: false,
    },
    allowedModules: ['dashboard', 'sales', 'finance', 'cashCounter', 'expenses', 'profitability', 'procurement', 'reports'],
  },
  {
    code: 'hr_admin',
    name: 'HR Administrator',
    description: 'Employee directory, shifts, attendance, leave approvals, and demonstration payroll.',
    defaultUser: 'Kavitha Selvam',
    permissions: {
      view: true,
      create: true,
      edit: true,
      archive: true,
      restore: true,
      approve: true,
      export: true,
      manageSettings: false,
    },
    allowedModules: ['dashboard', 'hr', 'reports'],
  },
];

export function getRole(code: RoleCode): RoleDefinition {
  return ROLES.find((r) => r.code === code) ?? ROLES[0];
}

export function canPerform(roleCode: RoleCode, action: PermissionAction): boolean {
  return getRole(roleCode).permissions[action];
}

export function canAccessModule(roleCode: RoleCode, module: ModuleKey): boolean {
  const role = getRole(roleCode);
  return role.allowedModules === 'all' || role.allowedModules.includes(module);
}
