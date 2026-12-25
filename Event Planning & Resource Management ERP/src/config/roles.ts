export type DemoRoleId =
  | 'super_admin'
  | 'business_owner'
  | 'event_manager'
  | 'sales_executive'
  | 'production_manager'
  | 'resource_manager'
  | 'accountant'
  | 'event_coordinator'
  | 'crew_member';

export type NavModuleKey =
  | 'overview'
  | 'calendar'
  | 'workspace'
  | 'notifications'
  | 'leads'
  | 'pipeline'
  | 'clients'
  | 'quotations'
  | 'contracts'
  | 'events'
  | 'templates'
  | 'planner'
  | 'timeline'
  | 'tasks'
  | 'run_of_show'
  | 'live_event'
  | 'post_event'
  | 'venues'
  | 'venue_reservations'
  | 'floor_plans'
  | 'guests'
  | 'registration'
  | 'seating'
  | 'resource_planner'
  | 'inventory'
  | 'reservations'
  | 'dispatch'
  | 'transportation'
  | 'maintenance'
  | 'vendors'
  | 'vendor_quotes'
  | 'vendor_bookings'
  | 'purchase_orders'
  | 'receipts'
  | 'employees'
  | 'freelancers'
  | 'crew_schedule'
  | 'attendance'
  | 'timesheets'
  | 'staff_payments'
  | 'budgets'
  | 'invoices'
  | 'client_payments'
  | 'expenses'
  | 'vendor_bills'
  | 'vendor_payments'
  | 'finance_overview'
  | 'reports'
  | 'activity'
  | 'documents'
  | 'settings'
  | 'about';

export interface RoleDefinition {
  id: DemoRoleId;
  label: string;
  description: string;
  allowedModules: NavModuleKey[] | 'ALL';
  canApproveFinance: boolean;
  canManageSettings: boolean;
  canDeleteOrArchive: boolean;
  canOverrideReadiness: boolean;
  canExportData: boolean;
}

export const DEMO_ROLES: Record<DemoRoleId, RoleDefinition> = {
  super_admin: {
    id: 'super_admin',
    label: 'Super Administrator',
    description: 'Full module access, settings, financial records, import/export, backup & restore.',
    allowedModules: 'ALL',
    canApproveFinance: true,
    canManageSettings: true,
    canDeleteOrArchive: true,
    canOverrideReadiness: true,
    canExportData: true,
  },
  business_owner: {
    id: 'business_owner',
    label: 'Business Owner',
    description: 'Business dashboards, financial analytics, approvals, profitability & operational oversight.',
    allowedModules: 'ALL',
    canApproveFinance: true,
    canManageSettings: false,
    canDeleteOrArchive: true,
    canOverrideReadiness: true,
    canExportData: true,
  },
  event_manager: {
    id: 'event_manager',
    label: 'Event Manager',
    description: 'Event planning, resource allocation, vendor coordination, budget monitoring & completion.',
    allowedModules: [
      'overview', 'calendar', 'workspace', 'notifications',
      'clients', 'quotations', 'contracts',
      'events', 'templates', 'planner', 'timeline', 'tasks', 'run_of_show', 'live_event', 'post_event',
      'venues', 'venue_reservations', 'floor_plans', 'guests', 'registration', 'seating',
      'resource_planner', 'inventory', 'reservations', 'dispatch', 'transportation',
      'vendors', 'vendor_quotes', 'vendor_bookings', 'purchase_orders', 'receipts',
      'employees', 'freelancers', 'crew_schedule', 'attendance', 'timesheets',
      'budgets', 'invoices', 'expenses', 'finance_overview',
      'reports', 'activity', 'documents', 'about',
    ],
    canApproveFinance: false,
    canManageSettings: false,
    canDeleteOrArchive: true,
    canOverrideReadiness: true,
    canExportData: true,
  },
  sales_executive: {
    id: 'sales_executive',
    label: 'Sales Executive',
    description: 'Enquiries, clients, sales pipeline, quotations & follow-ups.',
    allowedModules: [
      'overview', 'calendar', 'workspace', 'notifications',
      'leads', 'pipeline', 'clients', 'quotations', 'contracts',
      'events', 'venues', 'venue_reservations', 'reports', 'documents', 'about',
    ],
    canApproveFinance: false,
    canManageSettings: false,
    canDeleteOrArchive: false,
    canOverrideReadiness: false,
    canExportData: true,
  },
  production_manager: {
    id: 'production_manager',
    label: 'Production Manager',
    description: 'Event setup, equipment reservations, technical production, schedules & crew.',
    allowedModules: [
      'overview', 'calendar', 'workspace', 'notifications',
      'events', 'planner', 'timeline', 'tasks', 'run_of_show', 'live_event',
      'venues', 'venue_reservations', 'floor_plans',
      'resource_planner', 'inventory', 'reservations', 'dispatch', 'transportation', 'maintenance',
      'vendors', 'vendor_bookings',
      'employees', 'freelancers', 'crew_schedule', 'attendance', 'timesheets',
      'documents', 'reports', 'about',
    ],
    canApproveFinance: false,
    canManageSettings: false,
    canDeleteOrArchive: false,
    canOverrideReadiness: false,
    canExportData: true,
  },
  resource_manager: {
    id: 'resource_manager',
    label: 'Resource Manager',
    description: 'Inventory, equipment availability, dispatch, returns & maintenance.',
    allowedModules: [
      'overview', 'calendar', 'workspace', 'notifications',
      'events', 'resource_planner', 'inventory', 'reservations', 'dispatch', 'transportation', 'maintenance',
      'vendors', 'purchase_orders', 'receipts', 'reports', 'documents', 'about',
    ],
    canApproveFinance: false,
    canManageSettings: false,
    canDeleteOrArchive: false,
    canOverrideReadiness: false,
    canExportData: true,
  },
  accountant: {
    id: 'accountant',
    label: 'Accountant',
    description: 'Invoices, client payments, expenses, vendor bills & financial reports.',
    allowedModules: [
      'overview', 'workspace', 'notifications',
      'clients', 'quotations', 'contracts', 'events',
      'vendors', 'purchase_orders', 'receipts',
      'staff_payments',
      'budgets', 'invoices', 'client_payments', 'expenses', 'vendor_bills', 'vendor_payments', 'finance_overview',
      'reports', 'activity', 'documents', 'about',
    ],
    canApproveFinance: true,
    canManageSettings: false,
    canDeleteOrArchive: false,
    canOverrideReadiness: false,
    canExportData: true,
  },
  event_coordinator: {
    id: 'event_coordinator',
    label: 'Event Coordinator',
    description: 'Assigned events, tasks, guest management, check-in & event-day updates.',
    allowedModules: [
      'overview', 'calendar', 'workspace', 'notifications',
      'events', 'tasks', 'run_of_show', 'live_event',
      'venues', 'guests', 'registration', 'seating',
      'crew_schedule', 'attendance', 'documents', 'about',
    ],
    canApproveFinance: false,
    canManageSettings: false,
    canDeleteOrArchive: false,
    canOverrideReadiness: false,
    canExportData: false,
  },
  crew_member: {
    id: 'crew_member',
    label: 'Crew Member',
    description: 'Personal work schedule, assigned tasks, attendance & timesheet submission.',
    allowedModules: [
      'workspace', 'calendar', 'notifications', 'tasks', 'crew_schedule', 'attendance', 'timesheets', 'about',
    ],
    canApproveFinance: false,
    canManageSettings: false,
    canDeleteOrArchive: false,
    canOverrideReadiness: false,
    canExportData: false,
  },
};

export function canAccessModule(roleId: DemoRoleId, moduleKey: NavModuleKey): boolean {
  const role = DEMO_ROLES[roleId];
  if (!role) return false;
  if (role.allowedModules === 'ALL') return true;
  return role.allowedModules.includes(moduleKey);
}
