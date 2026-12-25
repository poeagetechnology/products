export type DemoRoleId =
  | 'administrator'
  | 'dealership_owner'
  | 'sales_executive'
  | 'stock_manager'
  | 'delivery_coordinator'
  | 'workshop_manager'
  | 'field_technician'
  | 'purchase_manager'
  | 'accountant';

export interface RoleDefinition {
  id: DemoRoleId;
  label: string;
  shortLabel: string;
  description: string;
  allowedModules: string[]; // '*' means all
  canApprove: boolean;
  canEditFinance: boolean;
  canManageSettings: boolean;
  canManageStock: boolean;
  canEditSales: boolean;
  canEditWorkshop: boolean;
  canManageProcurement: boolean;
}

export const ROLES: Record<DemoRoleId, RoleDefinition> = {
  administrator: {
    id: 'administrator',
    label: 'Administrator',
    shortLabel: 'Admin',
    description: 'Full access to all dealership modules, settings, approvals, backup & restore.',
    allowedModules: ['*'],
    canApprove: true,
    canEditFinance: true,
    canManageSettings: true,
    canManageStock: true,
    canEditSales: true,
    canEditWorkshop: true,
    canManageProcurement: true,
  },
  dealership_owner: {
    id: 'dealership_owner',
    label: 'Dealership Owner',
    shortLabel: 'Owner',
    description: 'Business performance, machinery sales, inventory valuation, seasonal demand & profitability.',
    allowedModules: [
      'dashboard', 'leads', 'customers', 'farms', 'quotations', 'sales-orders',
      'machinery', 'machinery-stock', 'serial-registry', 'deliveries', 'customer-equipment',
      'service-requests', 'workshop-jobs', 'workshop-board', 'amc-contracts', 'warranty-claims',
      'inventory', 'suppliers', 'purchase-orders', 'invoices', 'payments', 'collections',
      'expenses', 'profitability', 'employee-performance', 'seasonal-planner', 'reports',
      'notifications', 'documents', 'activity', 'about',
    ],
    canApprove: true,
    canEditFinance: false,
    canManageSettings: false,
    canManageStock: false,
    canEditSales: false,
    canEditWorkshop: false,
    canManageProcurement: false,
  },
  sales_executive: {
    id: 'sales_executive',
    label: 'Sales Executive',
    shortLabel: 'Sales',
    description: 'Farmer enquiries, farm profiles, demonstrations, quotations, sales orders & follow-ups.',
    allowedModules: [
      'dashboard', 'leads', 'customers', 'farms', 'demonstrations', 'quotations',
      'sales-orders', 'exchange-enquiries', 'financing-records', 'subsidy-records',
      'machinery', 'machinery-stock', 'implements', 'reservations', 'calendar',
      'seasonal-planner', 'notifications', 'documents', 'about',
    ],
    canApprove: false,
    canEditFinance: false,
    canManageSettings: false,
    canManageStock: false,
    canEditSales: true,
    canEditWorkshop: false,
    canManageProcurement: false,
  },
  stock_manager: {
    id: 'stock_manager',
    label: 'Stock Manager',
    shortLabel: 'Stock',
    description: 'Machinery stock, reservations, engine & chassis registry, spare parts & stock movements.',
    allowedModules: [
      'dashboard', 'machinery', 'machinery-stock', 'serial-registry', 'reservations',
      'implements', 'spare-parts', 'inventory', 'mechanic-stock', 'material-requests',
      'material-issues', 'stock-transfers', 'stock-adjustments', 'goods-receipts',
      'notifications', 'documents', 'reports', 'about',
    ],
    canApprove: true,
    canEditFinance: false,
    canManageSettings: false,
    canManageStock: true,
    canEditSales: false,
    canEditWorkshop: false,
    canManageProcurement: false,
  },
  delivery_coordinator: {
    id: 'delivery_coordinator',
    label: 'Delivery Coordinator',
    shortLabel: 'Delivery',
    description: 'Pre-delivery inspection records, delivery scheduling & customer handover.',
    allowedModules: [
      'dashboard', 'sales-orders', 'machinery-stock', 'serial-registry', 'reservations',
      'inspection-records', 'deliveries', 'customer-equipment', 'calendar',
      'notifications', 'documents', 'about',
    ],
    canApprove: false,
    canEditFinance: false,
    canManageSettings: false,
    canManageStock: true,
    canEditSales: false,
    canEditWorkshop: false,
    canManageProcurement: false,
  },
  workshop_manager: {
    id: 'workshop_manager',
    label: 'Workshop Manager',
    shortLabel: 'Workshop',
    description: 'Job cards, workshop planning, mechanic assignment, service approvals & parts requests.',
    allowedModules: [
      'dashboard', 'customers', 'customer-equipment', 'service-requests', 'workshop-jobs',
      'workshop-board', 'field-service', 'dispatch', 'calendar', 'operating-hours',
      'maintenance', 'service-packages', 'amc-contracts', 'warranty-claims', 'rma',
      'spare-parts', 'inventory', 'mechanic-stock', 'material-requests', 'material-issues',
      'technicians', 'attendance', 'employee-performance', 'notifications', 'documents',
      'reports', 'about',
    ],
    canApprove: true,
    canEditFinance: false,
    canManageSettings: false,
    canManageStock: false,
    canEditSales: false,
    canEditWorkshop: true,
    canManageProcurement: false,
  },
  field_technician: {
    id: 'field_technician',
    label: 'Field Service Technician',
    shortLabel: 'Technician',
    description: 'Assigned requests, field appointments, equipment records, work completion & material usage.',
    allowedModules: [
      'dashboard', 'customer-equipment', 'service-requests', 'workshop-jobs', 'field-service',
      'calendar', 'operating-hours', 'maintenance', 'mechanic-stock', 'material-requests',
      'notifications', 'documents', 'about',
    ],
    canApprove: false,
    canEditFinance: false,
    canManageSettings: false,
    canManageStock: false,
    canEditSales: false,
    canEditWorkshop: true,
    canManageProcurement: false,
  },
  purchase_manager: {
    id: 'purchase_manager',
    label: 'Purchase Manager',
    shortLabel: 'Purchase',
    description: 'Suppliers, purchase orders, goods receipts, purchase returns & stock replenishment.',
    allowedModules: [
      'dashboard', 'machinery', 'implements', 'spare-parts', 'inventory', 'material-requests',
      'suppliers', 'purchase-orders', 'goods-receipts', 'purchase-returns', 'supplier-payments',
      'reports', 'notifications', 'documents', 'about',
    ],
    canApprove: true,
    canEditFinance: false,
    canManageSettings: false,
    canManageStock: false,
    canEditSales: false,
    canEditWorkshop: false,
    canManageProcurement: true,
  },
  accountant: {
    id: 'accountant',
    label: 'Accountant',
    shortLabel: 'Accounts',
    description: 'Invoices, customer payments, expenses, outstanding balances, supplier payments & reports.',
    allowedModules: [
      'dashboard', 'customers', 'sales-orders', 'financing-records', 'subsidy-records',
      'suppliers', 'purchase-orders', 'supplier-payments', 'invoices', 'payments',
      'collections', 'expenses', 'profitability', 'reports', 'notifications', 'documents',
      'activity', 'about',
    ],
    canApprove: true,
    canEditFinance: true,
    canManageSettings: false,
    canManageStock: false,
    canEditSales: false,
    canEditWorkshop: false,
    canManageProcurement: false,
  },
};

export const ROLE_LIST = Object.values(ROLES);

export function canAccessModule(roleId: DemoRoleId, moduleKey: string): boolean {
  const role = ROLES[roleId];
  if (!role) return false;
  if (role.allowedModules.includes('*')) return true;
  return role.allowedModules.includes(moduleKey);
}
