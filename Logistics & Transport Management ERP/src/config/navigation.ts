import type { PermissionKey } from './roles'

export interface NavItem {
  label: string
  path: string
  icon: string
  badgeKey?: string
  permission?: PermissionKey
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'CONTROL TOWER',
    items: [
      { label: 'Dashboard', path: '/', icon: 'LayoutDashboard' },
      { label: 'Logistics Command Centre', path: '/command-centre', icon: 'Radar' },
      { label: 'Operational Calendar', path: '/calendar', icon: 'CalendarDays' },
      { label: 'Notifications', path: '/notifications', icon: 'Bell', badgeKey: 'unreadNotifications' },
    ],
  },
  {
    label: 'BOOKINGS & CUSTOMERS',
    items: [
      { label: 'Customer Enquiries', path: '/enquiries', icon: 'MessageSquarePlus' },
      { label: 'Customers', path: '/customers', icon: 'Building2' },
      { label: 'Freight Quotations', path: '/quotations', icon: 'FileSpreadsheet' },
      { label: 'Shipment Bookings', path: '/bookings', icon: 'PackagePlus' },
      { label: 'Consignment Notes', path: '/consignments', icon: 'FileText' },
      { label: 'Freight Rate Cards', path: '/rate-cards', icon: 'Tags', permission: 'rates.manage' },
      { label: 'Customer Contracts', path: '/contracts', icon: 'Handshake' },
    ],
  },
  {
    label: 'PICKUP & DISPATCH',
    items: [
      { label: 'Pickup Requests', path: '/pickup-requests', icon: 'Truck' },
      { label: 'Pickup Scheduling', path: '/pickup-scheduling', icon: 'CalendarClock' },
      { label: 'Cargo Receiving', path: '/cargo-receiving', icon: 'PackageCheck' },
      { label: 'Load Planning', path: '/load-planning', icon: 'Boxes' },
      { label: 'Dispatch Planning', path: '/dispatch', icon: 'Send' },
      { label: 'Trip Sheets', path: '/trip-sheets', icon: 'ClipboardList' },
      { label: 'Freight Manifests', path: '/manifests', icon: 'Files' },
    ],
  },
  {
    label: 'CONSIGNMENT OPERATIONS',
    items: [
      { label: 'All Shipments', path: '/shipments', icon: 'Package' },
      { label: 'Shipment Tracking', path: '/tracking', icon: 'SearchCheck' },
      { label: 'Package Registry', path: '/packages', icon: 'ScanBarcode' },
      { label: 'Shipment Exceptions', path: '/exceptions', icon: 'AlertTriangle', badgeKey: 'openExceptions' },
      { label: 'Delayed Shipments', path: '/delayed-shipments', icon: 'ClockAlert' },
      { label: 'Failed Deliveries', path: '/failed-deliveries', icon: 'PackageX' },
      { label: 'Return Shipments', path: '/returns', icon: 'RotateCcw' },
    ],
  },
  {
    label: 'ROUTES & TRIPS',
    items: [
      { label: 'Route Master', path: '/routes', icon: 'Route' },
      { label: 'Trip Planning', path: '/trip-planning', icon: 'MapPinned' },
      { label: 'Active Trips', path: '/active-trips', icon: 'Navigation' },
      { label: 'Completed Trips', path: '/completed-trips', icon: 'CheckCircle2' },
      { label: 'Multi-Stop Trips', path: '/multi-stop-trips', icon: 'GitFork' },
      { label: 'Trip Expense Register', path: '/trip-expenses', icon: 'Receipt' },
      { label: 'Trip Settlements', path: '/trip-settlements', icon: 'Scale' },
    ],
  },
  {
    label: 'FLEET MANAGEMENT',
    items: [
      { label: 'Vehicle Fleet', path: '/fleet', icon: 'Container' },
      { label: 'Vehicle Availability', path: '/vehicle-availability', icon: 'CalendarCheck' },
      { label: 'Vehicle Allocation', path: '/vehicle-allocation', icon: 'ArrowLeftRight' },
      { label: 'Driver Directory', path: '/drivers', icon: 'Users' },
      { label: 'Driver Assignments', path: '/driver-assignments', icon: 'UserCheck' },
      { label: 'Driver Demo View', path: '/driver-workspace', icon: 'Smartphone' },
      { label: 'Fuel Records', path: '/fuel', icon: 'Fuel' },
      { label: 'Vehicle Maintenance', path: '/maintenance', icon: 'Wrench' },
      { label: 'Vehicle Documents', path: '/vehicle-documents', icon: 'ShieldCheck' },
      { label: 'Fleet Utilisation', path: '/fleet-utilisation', icon: 'Gauge' },
    ],
  },
  {
    label: 'HUBS & WAREHOUSES',
    items: [
      { label: 'Hub Management', path: '/hubs', icon: 'Warehouse' },
      { label: 'Warehouse Locations', path: '/warehouses', icon: 'Grid3x3' },
      { label: 'Inbound Cargo', path: '/inbound-cargo', icon: 'ArrowDownToLine' },
      { label: 'Cargo Custody Register', path: '/cargo-custody', icon: 'ShieldAlert' },
      { label: 'Shipment Consolidation', path: '/consolidations', icon: 'Layers' },
      { label: 'Cross-Docking', path: '/cross-docking', icon: 'Shuffle' },
      { label: 'Inter-Hub Transfers', path: '/hub-transfers', icon: 'ArrowRightLeft' },
      { label: 'Outbound Cargo', path: '/outbound-cargo', icon: 'ArrowUpFromLine' },
      { label: 'Warehouse Audits', path: '/warehouse-audits', icon: 'ClipboardCheck' },
    ],
  },
  {
    label: 'DELIVERY OPERATIONS',
    items: [
      { label: 'Delivery Scheduling', path: '/delivery-scheduling', icon: 'CalendarRange' },
      { label: 'Last-Mile Dispatch', path: '/deliveries', icon: 'Bike' },
      { label: 'Proof of Delivery', path: '/proof-of-delivery', icon: 'FileCheck2' },
      { label: 'Delivery Exceptions', path: '/delivery-exceptions', icon: 'AlertOctagon' },
      { label: 'Cash on Delivery', path: '/cod', icon: 'Banknote' },
      { label: 'Reverse Logistics', path: '/reverse-logistics', icon: 'Undo2' },
    ],
  },
  {
    label: 'PROCUREMENT & VENDORS',
    items: [
      { label: 'Transport Vendors', path: '/vendors', icon: 'Store' },
      { label: 'Hired Vehicles', path: '/hired-vehicles', icon: 'TruckIcon' },
      { label: 'Transport Work Orders', path: '/work-orders', icon: 'FileSignature' },
      { label: 'Vendor Invoices', path: '/vendor-invoices', icon: 'FileSpreadsheet' },
      { label: 'Vendor Payments', path: '/vendor-payments', icon: 'CreditCard' },
      { label: 'Workshop Partners', path: '/workshops', icon: 'Hammer' },
    ],
  },
  {
    label: 'FINANCE',
    items: [
      { label: 'Freight Invoices', path: '/invoices', icon: 'ReceiptText' },
      { label: 'Customer Collections', path: '/collections', icon: 'Wallet' },
      { label: 'Customer Receivables', path: '/receivables', icon: 'TrendingUp' },
      { label: 'Vendor Payables', path: '/payables', icon: 'TrendingDown' },
      { label: 'Driver Advances', path: '/driver-advances', icon: 'HandCoins' },
      { label: 'Trip Settlement', path: '/settlements', icon: 'Calculator' },
      { label: 'Expenses', path: '/expenses', icon: 'CircleDollarSign' },
      { label: 'Cash Counter', path: '/cash-counter', icon: 'Landmark' },
      { label: 'Daily Daybook', path: '/daybook', icon: 'BookOpen' },
      { label: 'Profitability', path: '/profitability', icon: 'PieChart', permission: 'reports.financial' },
    ],
  },
  {
    label: 'REPORTS',
    items: [
      { label: 'Report Centre', path: '/reports', icon: 'BarChart3' },
      { label: 'Shipment Reports', path: '/reports/shipments', icon: 'FileBarChart' },
      { label: 'Fleet Reports', path: '/reports/fleet', icon: 'Activity' },
      { label: 'Financial Reports', path: '/reports/finance', icon: 'LineChart' },
      { label: 'Branch Performance', path: '/reports/branches', icon: 'Building' },
    ],
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { label: 'Branch Management', path: '/branches', icon: 'Network' },
      { label: 'Staff Management', path: '/staff', icon: 'UserCog' },
      { label: 'Roles & Permissions', path: '/roles', icon: 'LockKeyhole' },
      { label: 'Settings', path: '/settings', icon: 'Settings' },
      { label: 'Activity History', path: '/activity-history', icon: 'History' },
      { label: 'Data Import & Export', path: '/import-export', icon: 'ArrowUpDown' },
      { label: 'Backup & Restore', path: '/backup-restore', icon: 'DatabaseBackup' },
    ],
  },
]

export const FLAT_NAV_ITEMS = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.label }))
)
