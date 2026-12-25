export type DemoRoleId =
  | 'super_admin'
  | 'hall_owner'
  | 'hall_manager'
  | 'booking_executive'
  | 'receptionist'
  | 'accountant'
  | 'maintenance_supervisor'
  | 'housekeeping_staff'
  | 'operations_coordinator';

export interface DemoRole {
  id: DemoRoleId;
  label: string;
  description: string;
  allowedModules: string[]; // '*' for all
  canManageSettings: boolean;
  canApproveFinance: boolean;
  canConfirmBookings: boolean;
  canRecordPayments: boolean;
  canManageMaintenance: boolean;
}

export const DEMO_ROLES: Record<DemoRoleId, DemoRole> = {
  super_admin: {
    id: 'super_admin',
    label: 'Super Administrator',
    description: 'Complete access to all modules, settings, users, and backup/restore.',
    allowedModules: ['*'],
    canManageSettings: true,
    canApproveFinance: true,
    canConfirmBookings: true,
    canRecordPayments: true,
    canManageMaintenance: true,
  },
  hall_owner: {
    id: 'hall_owner',
    label: 'Hall Owner',
    description: 'Business performance, financial analytics, bookings oversight, and approvals.',
    allowedModules: [
      'overview', 'sales', 'bookings', 'venues', 'operations', 'resources', 'workforce', 'finance', 'reports', 'admin',
    ],
    canManageSettings: false,
    canApproveFinance: true,
    canConfirmBookings: true,
    canRecordPayments: true,
    canManageMaintenance: true,
  },
  hall_manager: {
    id: 'hall_manager',
    label: 'Hall Manager',
    description: 'Booking management, venue scheduling, function planning, guest rooms, vendors.',
    allowedModules: [
      'overview', 'sales', 'bookings', 'venues', 'operations', 'resources', 'workforce', 'reports', 'admin',
    ],
    canManageSettings: false,
    canApproveFinance: false,
    canConfirmBookings: true,
    canRecordPayments: true,
    canManageMaintenance: true,
  },
  booking_executive: {
    id: 'booking_executive',
    label: 'Booking Executive',
    description: 'Enquiries, availability checking, customers, quotations, tentative holds.',
    allowedModules: ['overview', 'sales', 'bookings', 'venues', 'reports'],
    canManageSettings: false,
    canApproveFinance: false,
    canConfirmBookings: false,
    canRecordPayments: false,
    canManageMaintenance: false,
  },
  receptionist: {
    id: 'receptionist',
    label: 'Receptionist',
    description: "Today's functions, customer records, guest rooms, check-in/out.",
    allowedModules: ['overview', 'sales', 'bookings', 'venues', 'operations', 'finance'],
    canManageSettings: false,
    canApproveFinance: false,
    canConfirmBookings: false,
    canRecordPayments: true,
    canManageMaintenance: false,
  },
  accountant: {
    id: 'accountant',
    label: 'Accountant',
    description: 'Invoices, advances, security deposits, expenses, refunds, vendor bills, reports.',
    allowedModules: ['overview', 'bookings', 'finance', 'reports', 'admin'],
    canManageSettings: false,
    canApproveFinance: true,
    canConfirmBookings: false,
    canRecordPayments: true,
    canManageMaintenance: false,
  },
  maintenance_supervisor: {
    id: 'maintenance_supervisor',
    label: 'Maintenance Supervisor',
    description: 'Hall inspections, equipment, utilities, maintenance requests, housekeeping.',
    allowedModules: ['overview', 'venues', 'resources', 'operations'],
    canManageSettings: false,
    canApproveFinance: false,
    canConfirmBookings: false,
    canRecordPayments: false,
    canManageMaintenance: true,
  },
  housekeeping_staff: {
    id: 'housekeeping_staff',
    label: 'Housekeeping Staff',
    description: 'Assigned cleaning tasks, turnover schedules, room cleaning checklists.',
    allowedModules: ['overview', 'resources', 'operations'],
    canManageSettings: false,
    canApproveFinance: false,
    canConfirmBookings: false,
    canRecordPayments: false,
    canManageMaintenance: false,
  },
  operations_coordinator: {
    id: 'operations_coordinator',
    label: 'Operations Coordinator',
    description: 'Function readiness, catering, decoration, equipment allocation, guest services.',
    allowedModules: ['overview', 'bookings', 'operations', 'resources', 'workforce', 'reports'],
    canManageSettings: false,
    canApproveFinance: false,
    canConfirmBookings: false,
    canRecordPayments: false,
    canManageMaintenance: false,
  },
};

export const DEMO_ROLE_LIST = Object.values(DEMO_ROLES);

export function canAccessGroup(roleId: DemoRoleId, groupKey: string): boolean {
  const role = DEMO_ROLES[roleId];
  return role.allowedModules.includes('*') || role.allowedModules.includes(groupKey);
}
