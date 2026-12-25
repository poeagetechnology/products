export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'restore'
  | 'assign'
  | 'approve'
  | 'export'
  | 'manage_settings';

export type RoleId =
  | 'super_admin'
  | 'company_owner'
  | 'operations_manager'
  | 'branch_manager'
  | 'booking_executive'
  | 'dispatcher'
  | 'fleet_manager'
  | 'driver_coordinator'
  | 'driver'
  | 'vendor_manager'
  | 'vendor_partner'
  | 'accountant'
  | 'support_executive'
  | 'hr_manager';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  description: string;
  permissions: PermissionAction[];
  defaultRoute: string;
  allowedModules: string[] | ['*'];
}

const ALL_PERMS: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'archive',
  'restore',
  'assign',
  'approve',
  'export',
  'manage_settings',
];

export const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    id: 'super_admin',
    name: 'Super Administrator',
    description: 'Full demonstration access across every module, branch, and configuration.',
    permissions: ALL_PERMS,
    defaultRoute: '/dashboard',
    allowedModules: ['*'],
  },
  {
    id: 'company_owner',
    name: 'Company Owner',
    description: 'Complete business performance, fleet utilization, revenue, profitability, and settings.',
    permissions: ALL_PERMS,
    defaultRoute: '/dashboard',
    allowedModules: ['*'],
  },
  {
    id: 'operations_manager',
    name: 'Operations Manager',
    description: 'End-to-end daily dispatch, bookings, trips, fleet, and driver coordination.',
    permissions: ['view', 'create', 'edit', 'archive', 'restore', 'assign', 'approve', 'export'],
    defaultRoute: '/dashboard',
    allowedModules: [
      'command',
      'bookings',
      'customers',
      'drivers',
      'fleet',
      'vendors',
      'pricing',
      'trips',
      'finance',
      'bi',
      'system',
    ],
  },
  {
    id: 'branch_manager',
    name: 'Branch Manager',
    description: 'Branch-level booking, dispatch, fleet, drivers, and operational oversight.',
    permissions: ['view', 'create', 'edit', 'assign', 'approve', 'export'],
    defaultRoute: '/dashboard',
    allowedModules: [
      'command',
      'bookings',
      'customers',
      'drivers',
      'fleet',
      'vendors',
      'pricing',
      'trips',
      'finance',
      'admin',
      'bi',
      'system',
    ],
  },
  {
    id: 'booking_executive',
    name: 'Booking Executive',
    description: 'Customer registration, fare estimates, new bookings, modifications, and follow-ups.',
    permissions: ['view', 'create', 'edit', 'export'],
    defaultRoute: '/bookings',
    allowedModules: ['command', 'bookings', 'customers', 'pricing', 'trips', 'bi', 'system'],
  },
  {
    id: 'dispatcher',
    name: 'Dispatcher',
    description: 'Driver and vehicle availability, assignment scheduling, and active trip coordination.',
    permissions: ['view', 'create', 'edit', 'assign', 'export'],
    defaultRoute: '/dispatch',
    allowedModules: ['command', 'bookings', 'drivers', 'fleet', 'vendors', 'trips', 'bi', 'system'],
  },
  {
    id: 'fleet_manager',
    name: 'Fleet Manager',
    description: 'Vehicles, maintenance, fuel records, vehicle documents, utilization, and operating costs.',
    permissions: ['view', 'create', 'edit', 'archive', 'restore', 'approve', 'export'],
    defaultRoute: '/fleet',
    allowedModules: ['command', 'fleet', 'vendors', 'trips', 'bi', 'system'],
  },
  {
    id: 'driver_coordinator',
    name: 'Driver Coordinator',
    description: 'Driver schedules, availability, assignments, attendance, and documentation.',
    permissions: ['view', 'create', 'edit', 'assign', 'export'],
    defaultRoute: '/driver-availability',
    allowedModules: ['command', 'drivers', 'trips', 'admin', 'bi', 'system'],
  },
  {
    id: 'driver',
    name: 'Driver',
    description: 'Assigned fictional trips, administrative status updates, odometer records, and earnings.',
    permissions: ['view', 'create', 'edit'],
    defaultRoute: '/trip-progress',
    allowedModules: ['command', 'drivers', 'trips', 'system'],
  },
  {
    id: 'vendor_manager',
    name: 'Vendor Manager',
    description: 'Vendor directory, fleet partner vehicles, drivers, assignments, and payables.',
    permissions: ['view', 'create', 'edit', 'assign', 'approve', 'export'],
    defaultRoute: '/vendors',
    allowedModules: ['command', 'vendors', 'fleet', 'drivers', 'finance', 'bi', 'system'],
  },
  {
    id: 'vendor_partner',
    name: 'Vendor Partner',
    description: 'Assigned partner trips, associated vehicles, drivers, and settlement statements.',
    permissions: ['view', 'export'],
    defaultRoute: '/vendor-assignments',
    allowedModules: ['command', 'vendors', 'trips', 'system'],
  },
  {
    id: 'accountant',
    name: 'Accountant',
    description: 'Invoices, collections, driver payouts, vendor settlements, expenses, refunds, and reports.',
    permissions: ['view', 'create', 'edit', 'approve', 'export'],
    defaultRoute: '/invoices',
    allowedModules: ['command', 'bookings', 'customers', 'drivers', 'vendors', 'finance', 'bi', 'system'],
  },
  {
    id: 'support_executive',
    name: 'Customer Support Executive',
    description: 'Help desk tickets, trip exceptions, complaints, feedback, and booking coordination.',
    permissions: ['view', 'create', 'edit', 'export'],
    defaultRoute: '/help-desk',
    allowedModules: ['command', 'bookings', 'customers', 'trips', 'bi', 'system'],
  },
  {
    id: 'hr_manager',
    name: 'HR Manager',
    description: 'Employees, departments, attendance, leave management, and demonstration payroll.',
    permissions: ['view', 'create', 'edit', 'archive', 'approve', 'export'],
    defaultRoute: '/employees',
    allowedModules: ['command', 'drivers', 'admin', 'bi', 'system'],
  },
];

export const ROLE_MAP: Record<RoleId, RoleDefinition> = ROLE_DEFINITIONS.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<RoleId, RoleDefinition>
);

export function hasPermission(roleId: RoleId, action: PermissionAction, customMatrix?: Record<RoleId, PermissionAction[]>): boolean {
  const perms = customMatrix?.[roleId] ?? ROLE_MAP[roleId]?.permissions ?? [];
  return perms.includes(action);
}
