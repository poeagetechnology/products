export type RoleId =
  | 'admin'
  | 'owner'
  | 'manager'
  | 'billing'
  | 'inventory'
  | 'purchase'
  | 'workshop'
  | 'accountant';

export type PermissionKey =
  | 'view_dashboard'
  | 'create_sales'
  | 'finalise_sales'
  | 'process_returns'
  | 'update_metal_rates'
  | 'approve_discounts'
  | 'manage_inventory'
  | 'adjust_stock'
  | 'create_purchases'
  | 'approve_purchases'
  | 'manage_suppliers'
  | 'process_gold_exchanges'
  | 'manage_custom_orders'
  | 'manage_workshop_metal'
  | 'access_financial_reports'
  | 'view_acquisition_costs'
  | 'manage_settings'
  | 'manage_backups';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  shortName: string;
  description: string;
  defaultPermissions: PermissionKey[];
}

export const ALL_PERMISSIONS: { key: PermissionKey; label: string; group: string }[] = [
  { key: 'view_dashboard', label: 'View Dashboard', group: 'Overview' },
  { key: 'update_metal_rates', label: 'Update Metal Rates', group: 'Overview' },
  { key: 'create_sales', label: 'Create Sales & Estimates', group: 'Sales' },
  { key: 'finalise_sales', label: 'Finalise Sales Invoices', group: 'Sales' },
  { key: 'process_returns', label: 'Process Sales Returns', group: 'Sales' },
  { key: 'approve_discounts', label: 'Approve Discounts & Overrides', group: 'Sales' },
  { key: 'process_gold_exchanges', label: 'Process Old Gold Exchange', group: 'Sales' },
  { key: 'manage_inventory', label: 'Manage Inventory & Barcodes', group: 'Inventory' },
  { key: 'adjust_stock', label: 'Approve Stock Adjustments', group: 'Inventory' },
  { key: 'view_acquisition_costs', label: 'View Acquisition Costs & Margins', group: 'Inventory' },
  { key: 'manage_suppliers', label: 'Manage Suppliers', group: 'Purchases' },
  { key: 'create_purchases', label: 'Create POs & Receipts', group: 'Purchases' },
  { key: 'approve_purchases', label: 'Approve Purchase Orders', group: 'Purchases' },
  { key: 'manage_custom_orders', label: 'Manage Custom Orders & Repairs', group: 'Workshop' },
  { key: 'manage_workshop_metal', label: 'Manage Workshop Metal Ledger', group: 'Workshop' },
  { key: 'access_financial_reports', label: 'Access Financial Reports', group: 'Finance' },
  { key: 'manage_settings', label: 'Manage System Settings', group: 'Admin' },
  { key: 'manage_backups', label: 'Manage Data Import & Backups', group: 'Admin' },
];

const EVERY_PERMISSION: PermissionKey[] = ALL_PERMISSIONS.map((p) => p.key);

export const ROLES: RoleDefinition[] = [
  {
    id: 'admin',
    name: 'System Administrator',
    shortName: 'Admin',
    description: 'Full demonstration access across all modules, settings, backups, and roles.',
    defaultPermissions: EVERY_PERMISSION,
  },
  {
    id: 'owner',
    name: 'Business Owner',
    shortName: 'Owner',
    description: 'Executive monitoring, margins, branch comparisons, and high-value approvals.',
    defaultPermissions: [
      'view_dashboard',
      'update_metal_rates',
      'approve_discounts',
      'approve_purchases',
      'adjust_stock',
      'view_acquisition_costs',
      'access_financial_reports',
      'process_returns',
      'process_gold_exchanges',
    ],
  },
  {
    id: 'manager',
    name: 'Showroom Manager',
    shortName: 'Manager',
    description: 'Daily operations, pricing/discount approvals, transfers, orders, and audits.',
    defaultPermissions: [
      'view_dashboard',
      'update_metal_rates',
      'create_sales',
      'finalise_sales',
      'process_returns',
      'approve_discounts',
      'manage_inventory',
      'adjust_stock',
      'process_gold_exchanges',
      'manage_custom_orders',
      'view_acquisition_costs',
      'access_financial_reports',
    ],
  },
  {
    id: 'billing',
    name: 'Billing Executive',
    shortName: 'Billing',
    description: 'Customer selection, estimates, POS billing, payments, exchanges, and returns.',
    defaultPermissions: [
      'view_dashboard',
      'create_sales',
      'finalise_sales',
      'process_returns',
      'process_gold_exchanges',
      'manage_custom_orders',
    ],
  },
  {
    id: 'inventory',
    name: 'Inventory Manager',
    shortName: 'Inventory',
    description: 'Item registration, weight & purity management, barcodes, audits, and transfers.',
    defaultPermissions: [
      'view_dashboard',
      'manage_inventory',
      'adjust_stock',
      'view_acquisition_costs',
    ],
  },
  {
    id: 'purchase',
    name: 'Purchase Manager',
    shortName: 'Purchase',
    description: 'Supplier management, purchase orders, goods receipts, and supplier payments.',
    defaultPermissions: [
      'view_dashboard',
      'manage_suppliers',
      'create_purchases',
      'approve_purchases',
      'manage_inventory',
      'view_acquisition_costs',
    ],
  },
  {
    id: 'workshop',
    name: 'Goldsmith / Workshop Coordinator',
    shortName: 'Workshop',
    description: 'Custom jewellery orders, repairs, metal issue/receipt, and WIP tracking.',
    defaultPermissions: [
      'view_dashboard',
      'manage_custom_orders',
      'manage_workshop_metal',
    ],
  },
  {
    id: 'accountant',
    name: 'Accountant',
    shortName: 'Accountant',
    description: 'Sales/purchase summaries, receivables, payables, cash counter, and reports.',
    defaultPermissions: [
      'view_dashboard',
      'access_financial_reports',
      'view_acquisition_costs',
      'manage_backups',
    ],
  },
];

export function hasPermission(
  roleId: RoleId,
  permission: PermissionKey,
  customRolePermissions?: Partial<Record<RoleId, PermissionKey[]>>
): boolean {
  const list =
    customRolePermissions?.[roleId] ??
    ROLES.find((r) => r.id === roleId)?.defaultPermissions ??
    [];
  return list.includes(permission);
}
