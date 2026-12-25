import type { NavGroupId } from './roles';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: string;
  badgeKey?: 'shortages' | 'holds' | 'breakdowns' | 'overdueInvoices' | 'unreadNotifications' | 'openOrders';
}

export interface NavGroup {
  id: NavGroupId;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'sales',
    label: 'BUSINESS & SALES',
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
      { id: 'leads', label: 'Leads & Enquiries', path: '/leads', icon: 'Target' },
      { id: 'customers', label: 'Customers', path: '/customers', icon: 'Building2' },
      { id: 'quotations', label: 'Quotations', path: '/quotations', icon: 'FileSpreadsheet' },
      { id: 'sales-orders', label: 'Sales Orders', path: '/sales-orders', icon: 'ShoppingCart', badgeKey: 'openOrders' },
      { id: 'order-schedule', label: 'Customer Order Schedule', path: '/order-schedule', icon: 'CalendarClock' },
    ],
  },
  {
    id: 'engineering',
    label: 'ENGINEERING & PRODUCT',
    items: [
      { id: 'products', label: 'Product Master', path: '/products', icon: 'Box' },
      { id: 'materials', label: 'Material Master', path: '/materials', icon: 'Layers' },
      { id: 'bom', label: 'Bill of Materials', path: '/bom', icon: 'GitBranch' },
      { id: 'bom-revisions', label: 'BOM Revisions', path: '/bom-revisions', icon: 'History' },
      { id: 'routing', label: 'Process Routing', path: '/routing', icon: 'Route' },
      { id: 'engineering-documents', label: 'Engineering Documents', path: '/engineering-documents', icon: 'FileText' },
      { id: 'engineering-changes', label: 'Engineering Changes', path: '/engineering-changes', icon: 'FileDiff' },
    ],
  },
  {
    id: 'production',
    label: 'PRODUCTION MANAGEMENT',
    items: [
      { id: 'production-planning', label: 'Production Planning', path: '/production-planning', icon: 'ClipboardList' },
      { id: 'master-schedule', label: 'Master Production Schedule', path: '/master-schedule', icon: 'CalendarRange' },
      { id: 'mrp', label: 'MRP Engine', path: '/mrp', icon: 'Cpu', badgeKey: 'shortages' },
      { id: 'capacity-planning', label: 'Capacity Planning', path: '/capacity-planning', icon: 'Gauge' },
      { id: 'production-orders', label: 'Production Orders', path: '/production-orders', icon: 'Factory' },
      { id: 'job-cards', label: 'Shop Floor Job Cards', path: '/job-cards', icon: 'IdCard' },
      { id: 'production-schedule', label: 'Production Schedule', path: '/production-schedule', icon: 'GanttChart' },
      { id: 'work-centres', label: 'Work Centres', path: '/work-centres', icon: 'Warehouse' },
      { id: 'machines', label: 'Machines & Equipment', path: '/machines', icon: 'Cog' },
      { id: 'production-progress', label: 'Production Progress', path: '/production-progress', icon: 'Activity' },
      { id: 'wip', label: 'Work-in-Progress', path: '/wip', icon: 'Workflow' },
      { id: 'finished-goods-receipts', label: 'Finished Goods Receipts', path: '/finished-goods-receipts', icon: 'PackageCheck' },
    ],
  },
  {
    id: 'quality',
    label: 'QUALITY MANAGEMENT',
    items: [
      { id: 'quality-incoming', label: 'Incoming Inspection', path: '/quality/incoming', icon: 'SearchCheck' },
      { id: 'quality-in-process', label: 'In-Process Inspection', path: '/quality/in-process', icon: 'Microscope' },
      { id: 'quality-final', label: 'Final Inspection', path: '/quality/final', icon: 'BadgeCheck', badgeKey: 'holds' },
      { id: 'ncr', label: 'Non-Conformance (NCR)', path: '/quality/ncr', icon: 'AlertTriangle' },
      { id: 'capa', label: 'Corrective Actions', path: '/quality/corrective-actions', icon: 'ShieldCheck' },
      { id: 'rework', label: 'Rework Management', path: '/rework', icon: 'RotateCcw' },
      { id: 'scrap', label: 'Scrap Management', path: '/scrap', icon: 'Trash2' },
      { id: 'traceability', label: 'Batch & Serial Traceability', path: '/traceability', icon: 'ScanLine' },
    ],
  },
  {
    id: 'inventory',
    label: 'INVENTORY & PROCUREMENT',
    items: [
      { id: 'inventory', label: 'Warehouse Inventory', path: '/inventory', icon: 'Boxes' },
      { id: 'reservations', label: 'Material Reservations', path: '/reservations', icon: 'Lock' },
      { id: 'material-requests', label: 'Material Requests', path: '/material-requests', icon: 'ClipboardPlus' },
      { id: 'material-issues', label: 'Material Issues & Returns', path: '/material-issues', icon: 'ArrowLeftRight' },
      { id: 'stock-transfers', label: 'Stock Transfers', path: '/stock-transfers', icon: 'Truck' },
      { id: 'stock-adjustments', label: 'Stock Adjustments', path: '/stock-adjustments', icon: 'SlidersHorizontal' },
      { id: 'suppliers', label: 'Suppliers', path: '/suppliers', icon: 'Handshake' },
      { id: 'purchase-requests', label: 'Purchase Requests', path: '/purchase-requests', icon: 'FilePlus2' },
      { id: 'purchase-orders', label: 'Purchase Orders', path: '/purchase-orders', icon: 'ClipboardCheck' },
      { id: 'goods-receipts', label: 'Goods Receipts', path: '/goods-receipts', icon: 'PackagePlus' },
      { id: 'purchase-returns', label: 'Purchase Returns', path: '/purchase-returns', icon: 'Undo2' },
      { id: 'supplier-payments', label: 'Supplier Payments', path: '/supplier-payments', icon: 'CreditCard' },
    ],
  },
  {
    id: 'subcontracting',
    label: 'SUBCONTRACTING',
    items: [
      { id: 'job-work-orders', label: 'Job Work Orders', path: '/job-work-orders', icon: 'ExternalLink' },
      { id: 'subcontract-materials', label: 'Material Sent Out', path: '/subcontract-materials', icon: 'Send' },
      { id: 'job-work-receipts', label: 'Job Work Receipts', path: '/job-work-receipts', icon: 'Inbox' },
      { id: 'subcontractors', label: 'Subcontractors', path: '/subcontractors', icon: 'Factory' },
    ],
  },
  {
    id: 'maintenance',
    label: 'MAINTENANCE & TOOLS',
    items: [
      { id: 'maintenance', label: 'Machine Maintenance', path: '/maintenance', icon: 'Wrench' },
      { id: 'breakdowns', label: 'Breakdown Records', path: '/breakdowns', icon: 'Siren', badgeKey: 'breakdowns' },
      { id: 'preventive-maintenance', label: 'Preventive Maintenance', path: '/preventive-maintenance', icon: 'CalendarCheck2' },
      { id: 'maintenance-work-orders', label: 'Maintenance Work Orders', path: '/maintenance-work-orders', icon: 'Hammer' },
      { id: 'tools', label: 'Tool & Die Management', path: '/tools', icon: 'Scissors' },
      { id: 'calibration', label: 'Calibration Records', path: '/calibration', icon: 'Ruler' },
    ],
  },
  {
    id: 'finance',
    label: 'DISPATCH & FINANCE',
    items: [
      { id: 'dispatch', label: 'Dispatch Planning', path: '/dispatch', icon: 'MapPin' },
      { id: 'delivery-challans', label: 'Delivery Challans', path: '/delivery-challans', icon: 'ScrollText' },
      { id: 'invoices', label: 'Invoices', path: '/invoices', icon: 'Receipt', badgeKey: 'overdueInvoices' },
      { id: 'payments', label: 'Customer Payments', path: '/payments', icon: 'IndianRupee' },
      { id: 'collections', label: 'Outstanding Collections', path: '/collections', icon: 'Wallet' },
      { id: 'expenses', label: 'Expenses', path: '/expenses', icon: 'Banknote' },
      { id: 'production-costing', label: 'Production Costing', path: '/production-costing', icon: 'Calculator' },
      { id: 'profitability', label: 'Profitability', path: '/profitability', icon: 'TrendingUp' },
    ],
  },
  {
    id: 'workforce',
    label: 'WORKFORCE',
    items: [
      { id: 'employees', label: 'Employees', path: '/employees', icon: 'Users' },
      { id: 'departments', label: 'Departments', path: '/departments', icon: 'Network' },
      { id: 'shifts', label: 'Shift Management', path: '/shifts', icon: 'Clock' },
      { id: 'attendance', label: 'Attendance', path: '/attendance', icon: 'UserCheck' },
      { id: 'labour-allocation', label: 'Labour Allocation', path: '/labour-allocation', icon: 'UserCog' },
      { id: 'productivity', label: 'Employee Productivity', path: '/productivity', icon: 'BarChart3' },
    ],
  },
  {
    id: 'bi',
    label: 'BUSINESS INTELLIGENCE',
    items: [
      { id: 'reports', label: 'Reports & Analytics', path: '/reports', icon: 'PieChart' },
      { id: 'notifications', label: 'Notifications', path: '/notifications', icon: 'Bell', badgeKey: 'unreadNotifications' },
      { id: 'documents', label: 'Documents', path: '/documents', icon: 'FolderOpen' },
      { id: 'activity', label: 'Activity History', path: '/activity', icon: 'ListChecks' },
    ],
  },
  {
    id: 'system',
    label: 'SYSTEM',
    items: [
      { id: 'settings', label: 'Settings', path: '/settings', icon: 'Settings' },
      { id: 'about', label: 'About Poeage ForgeWorks', path: '/about', icon: 'Info' },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export function findNavItemByPath(pathname: string): { group: NavGroup; item: NavItem } | undefined {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path + '/'))) {
        return { group, item };
      }
    }
  }
  return undefined;
}
