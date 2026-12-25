export type PermissionKey =
  | 'bookings.manage'
  | 'rates.manage'
  | 'cargo.receive'
  | 'load.plan'
  | 'fleet.allocate'
  | 'trip.dispatch'
  | 'tracking.update'
  | 'delivery.confirm'
  | 'expenses.post'
  | 'settlements.manage'
  | 'invoices.manage'
  | 'reports.financial'
  | 'custody.adjust'
  | 'settings.manage'
  | 'backup.restore'
  | 'admin.manage'

export type RoleId =
  | 'admin'
  | 'owner'
  | 'ops_manager'
  | 'booking_exec'
  | 'dispatch_coord'
  | 'fleet_manager'
  | 'driver_demo'
  | 'hub_manager'
  | 'delivery_coord'
  | 'accountant'

export interface RoleDefinition {
  id: RoleId
  name: string
  shortLabel: string
  description: string
  permissions: PermissionKey[]
}

const ALL_PERMISSIONS: PermissionKey[] = [
  'bookings.manage',
  'rates.manage',
  'cargo.receive',
  'load.plan',
  'fleet.allocate',
  'trip.dispatch',
  'tracking.update',
  'delivery.confirm',
  'expenses.post',
  'settlements.manage',
  'invoices.manage',
  'reports.financial',
  'custody.adjust',
  'settings.manage',
  'backup.restore',
  'admin.manage',
]

export const ROLES: RoleDefinition[] = [
  {
    id: 'admin',
    name: 'Administrator',
    shortLabel: 'Admin',
    description: 'Full simulated access to configuration, staff, data backup and all operational modules.',
    permissions: ALL_PERMISSIONS,
  },
  {
    id: 'owner',
    name: 'Logistics Business Owner',
    shortLabel: 'Owner',
    description: 'Executive monitoring, profitability, fleet utilisation, branch performance and approvals.',
    permissions: ALL_PERMISSIONS.filter((p) => p !== 'backup.restore'),
  },
  {
    id: 'ops_manager',
    name: 'Operations Manager',
    shortLabel: 'Ops Manager',
    description: 'Shipment planning, booking supervision, fleet allocation, route planning and dispatch.',
    permissions: [
      'bookings.manage',
      'cargo.receive',
      'load.plan',
      'fleet.allocate',
      'trip.dispatch',
      'tracking.update',
      'delivery.confirm',
      'custody.adjust',
    ],
  },
  {
    id: 'booking_exec',
    name: 'Booking Executive',
    shortLabel: 'Booking Exec',
    description: 'Customer enquiries, freight quotations, shipment bookings and consignment notes.',
    permissions: ['bookings.manage', 'tracking.update'],
  },
  {
    id: 'dispatch_coord',
    name: 'Dispatch Coordinator',
    shortLabel: 'Dispatcher',
    description: 'Pickup scheduling, load planning, vehicle and driver allocation, trip sheets and dispatch.',
    permissions: ['load.plan', 'fleet.allocate', 'trip.dispatch', 'tracking.update', 'cargo.receive'],
  },
  {
    id: 'fleet_manager',
    name: 'Fleet Manager',
    shortLabel: 'Fleet Mgr',
    description: 'Vehicle availability, maintenance schedules, fuel records, utilisation and documents.',
    permissions: ['fleet.allocate', 'expenses.post'],
  },
  {
    id: 'driver_demo',
    name: 'Driver Demonstration View',
    shortLabel: 'Driver',
    description: 'Assigned trips, pickup/delivery details, local status updates, expenses and POD checklist.',
    permissions: ['tracking.update', 'delivery.confirm', 'expenses.post'],
  },
  {
    id: 'hub_manager',
    name: 'Warehouse / Hub Manager',
    shortLabel: 'Hub Mgr',
    description: 'Cargo receiving, package verification, consolidation, storage, transfers and manifests.',
    permissions: ['cargo.receive', 'load.plan', 'tracking.update', 'custody.adjust'],
  },
  {
    id: 'delivery_coord',
    name: 'Delivery Coordinator',
    shortLabel: 'Delivery',
    description: 'Delivery scheduling, confirmation, failed deliveries, return logistics and POD tracking.',
    permissions: ['delivery.confirm', 'tracking.update'],
  },
  {
    id: 'accountant',
    name: 'Accountant',
    shortLabel: 'Accountant',
    description: 'Freight invoices, collections, driver advances, trip settlements, vendor payables and reports.',
    permissions: ['invoices.manage', 'expenses.post', 'settlements.manage', 'reports.financial'],
  },
]

export function getRoleById(roleId: RoleId): RoleDefinition {
  return ROLES.find((r) => r.id === roleId) ?? ROLES[0]
}

export function hasPermission(roleId: RoleId, permission: PermissionKey): boolean {
  const role = getRoleById(roleId)
  return role.permissions.includes(permission)
}
