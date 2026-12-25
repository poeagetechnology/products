export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'restore'
  | 'approve'
  | 'export'
  | 'manageSettings';

export type UserRoleId =
  | 'super_admin'
  | 'hotel_owner'
  | 'general_manager'
  | 'front_office_manager'
  | 'receptionist'
  | 'reservation_executive'
  | 'revenue_manager'
  | 'housekeeping_supervisor'
  | 'housekeeping_staff'
  | 'restaurant_manager'
  | 'restaurant_cashier'
  | 'guest_relations'
  | 'accountant'
  | 'store_manager'
  | 'maintenance_technician'
  | 'hr_manager';

export interface RoleDefinition {
  id: UserRoleId;
  name: string;
  department: string;
  description: string;
  demoUserName: string;
  demoUserEmail: string;
  defaultPermissions: PermissionAction[];
  modules: string[] | '*';
}

export const ALL_PERMISSION_ACTIONS: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'archive',
  'restore',
  'approve',
  'export',
  'manageSettings',
];

export const USER_ROLES: RoleDefinition[] = [
  {
    id: 'super_admin',
    name: 'Super Administrator',
    department: 'Administration',
    description: 'Full demonstration access across all properties, modules, and system settings.',
    demoUserName: 'Arunachalam Krishnan',
    demoUserEmail: 'arun.admin@example.com',
    defaultPermissions: ALL_PERMISSION_ACTIONS,
    modules: '*',
  },
  {
    id: 'hotel_owner',
    name: 'Hotel Owner',
    department: 'Executive',
    description: 'Overall property performance, financial analytics, occupancy trends, and settings.',
    demoUserName: 'Meenakshi Sundaram',
    demoUserEmail: 'meenakshi.owner@example.com',
    defaultPermissions: ['view', 'approve', 'export', 'manageSettings'],
    modules: '*',
  },
  {
    id: 'general_manager',
    name: 'General Manager',
    department: 'Management',
    description: 'Daily operations, departmental coordination, reservations, and property reports.',
    demoUserName: 'Rajeshwari Natarajan',
    demoUserEmail: 'rajeshwari.gm@example.com',
    defaultPermissions: ['view', 'create', 'edit', 'archive', 'approve', 'export'],
    modules: '*',
  },
  {
    id: 'front_office_manager',
    name: 'Front Office Manager',
    department: 'Front Office',
    description: 'Supervises arrivals, check-ins, room allocations, transfers, departures, and guest requests.',
    demoUserName: 'Karthikeyan Velu',
    demoUserEmail: 'karthik.fo@example.com',
    defaultPermissions: ['view', 'create', 'edit', 'approve', 'export'],
    modules: ['dashboard', 'operations', 'reservations', 'groups', 'front-office', 'guests', 'guest-requests', 'rooms', 'housekeeping', 'services', 'finance', 'feedback', 'reports', 'notifications', 'activity', 'help', 'about'],
  },
  {
    id: 'receptionist',
    name: 'Receptionist',
    department: 'Front Office',
    description: 'Guest registration, reservations, arrivals, check-in, room allocation, check-out, and payments.',
    demoUserName: 'Priya Dharshini',
    demoUserEmail: 'priya.fd@example.com',
    defaultPermissions: ['view', 'create', 'edit'],
    modules: ['dashboard', 'operations', 'reservations', 'front-office', 'guests', 'guest-requests', 'rooms', 'services', 'finance', 'notifications', 'help', 'about'],
  },
  {
    id: 'reservation_executive',
    name: 'Reservation Executive',
    department: 'Reservations',
    description: 'Room availability, reservation creation, modifications, group bookings, and waitlists.',
    demoUserName: 'Senthil Kumar',
    demoUserEmail: 'senthil.res@example.com',
    defaultPermissions: ['view', 'create', 'edit', 'export'],
    modules: ['dashboard', 'reservations', 'groups', 'guests', 'rooms', 'rates', 'services', 'reports', 'notifications', 'help', 'about'],
  },
  {
    id: 'revenue_manager',
    name: 'Revenue Manager',
    department: 'Revenue',
    description: 'Rate plans, seasonal pricing, restrictions, occupancy analysis, and revenue reporting.',
    demoUserName: 'Anitha Subramanian',
    demoUserEmail: 'anitha.rev@example.com',
    defaultPermissions: ['view', 'create', 'edit', 'approve', 'export'],
    modules: ['dashboard', 'reservations', 'groups', 'rooms', 'rates', 'finance', 'reports', 'notifications', 'help', 'about'],
  },
  {
    id: 'housekeeping_supervisor',
    name: 'Housekeeping Supervisor',
    department: 'Housekeeping',
    description: 'Cleaning tasks, room inspection records, staff allocation, and linen management.',
    demoUserName: 'Lakshmi Narayanan',
    demoUserEmail: 'lakshmi.hk@example.com',
    defaultPermissions: ['view', 'create', 'edit', 'approve', 'export'],
    modules: ['dashboard', 'operations', 'rooms', 'housekeeping', 'maintenance', 'guest-requests', 'inventory', 'notifications', 'help', 'about'],
  },
  {
    id: 'housekeeping_staff',
    name: 'Housekeeping Staff',
    department: 'Housekeeping',
    description: 'Assigned room cleaning tasks, stayover services, and room status updates.',
    demoUserName: 'Murugan Selvam',
    demoUserEmail: 'murugan.hk@example.com',
    defaultPermissions: ['view', 'edit'],
    modules: ['dashboard', 'housekeeping', 'rooms', 'guest-requests', 'notifications', 'help', 'about'],
  },
  {
    id: 'restaurant_manager',
    name: 'Restaurant Manager',
    department: 'Food & Beverage',
    description: 'Restaurant POS, tables, menu management, room service, and banquets.',
    demoUserName: 'Vigneshwaran Balu',
    demoUserEmail: 'vignesh.fb@example.com',
    defaultPermissions: ['view', 'create', 'edit', 'archive', 'approve', 'export'],
    modules: ['dashboard', 'restaurant', 'events', 'inventory', 'reports', 'notifications', 'help', 'about'],
  },
  {
    id: 'restaurant_cashier',
    name: 'Restaurant Cashier',
    department: 'Food & Beverage',
    description: 'Restaurant orders, table bills, local payment recording, and room charge posting.',
    demoUserName: 'Deepa Rajendran',
    demoUserEmail: 'deepa.pos@example.com',
    defaultPermissions: ['view', 'create', 'edit'],
    modules: ['dashboard', 'restaurant', 'finance', 'notifications', 'help', 'about'],
  },
  {
    id: 'guest_relations',
    name: 'Guest Relations Executive',
    department: 'Guest Services',
    description: 'Guest requests, amenities, transport scheduling, feedback, and service recovery.',
    demoUserName: 'Kavitha Mohan',
    demoUserEmail: 'kavitha.gr@example.com',
    defaultPermissions: ['view', 'create', 'edit', 'export'],
    modules: ['dashboard', 'front-office', 'guests', 'guest-requests', 'services', 'events', 'feedback', 'notifications', 'help', 'about'],
  },
  {
    id: 'accountant',
    name: 'Accountant',
    department: 'Finance',
    description: 'Folios, deposits, invoices, refunds, expenses, cashier reconciliation, and night audit.',
    demoUserName: 'Venkatesh Iyer',
    demoUserEmail: 'venkatesh.fin@example.com',
    defaultPermissions: ['view', 'create', 'edit', 'approve', 'export'],
    modules: ['dashboard', 'finance', 'night-audit', 'reservations', 'guests', 'reports', 'activity', 'notifications', 'help', 'about'],
  },
  {
    id: 'store_manager',
    name: 'Store Manager',
    department: 'Inventory',
    description: 'Stock management, suppliers, purchase orders, goods receipts, and inventory reports.',
    demoUserName: 'Suresh Babu',
    demoUserEmail: 'suresh.inv@example.com',
    defaultPermissions: ['view', 'create', 'edit', 'approve', 'export'],
    modules: ['dashboard', 'inventory', 'reports', 'notifications', 'help', 'about'],
  },
  {
    id: 'maintenance_technician',
    name: 'Maintenance Technician',
    department: 'Maintenance',
    description: 'Room maintenance tickets, equipment register, and out-of-order status tracking.',
    demoUserName: 'Ramesh Kannan',
    demoUserEmail: 'ramesh.mnt@example.com',
    defaultPermissions: ['view', 'create', 'edit'],
    modules: ['dashboard', 'operations', 'rooms', 'maintenance', 'notifications', 'help', 'about'],
  },
  {
    id: 'hr_manager',
    name: 'HR Manager',
    department: 'Administration',
    description: 'Employee directory, shifts, attendance, leave management, and payroll simulation.',
    demoUserName: 'Divya Bharathi',
    demoUserEmail: 'divya.hr@example.com',
    defaultPermissions: ['view', 'create', 'edit', 'archive', 'approve', 'export'],
    modules: ['dashboard', 'hr', 'reports', 'notifications', 'activity', 'help', 'about'],
  },
];

export function getRoleDefinition(roleId: UserRoleId): RoleDefinition {
  return USER_ROLES.find((r) => r.id === roleId) ?? USER_ROLES[0];
}
