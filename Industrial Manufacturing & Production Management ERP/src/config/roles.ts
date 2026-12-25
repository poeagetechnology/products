export type RoleId =
  | 'admin'
  | 'managing_director'
  | 'plant_manager'
  | 'production_planner'
  | 'production_supervisor'
  | 'engineering_coordinator'
  | 'quality_inspector'
  | 'inventory_manager'
  | 'purchase_manager'
  | 'maintenance_manager'
  | 'sales_executive'
  | 'dispatch_coordinator'
  | 'accountant';

export type NavGroupId =
  | 'sales'
  | 'engineering'
  | 'production'
  | 'quality'
  | 'inventory'
  | 'subcontracting'
  | 'maintenance'
  | 'finance'
  | 'workforce'
  | 'bi'
  | 'system';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  shortName: string;
  description: string;
  demoUserName: string;
  demoUserEmail: string;
  allowedGroups: NavGroupId[];
  canApprove: boolean;
  canManageSettings: boolean;
  canPostTransactions: boolean;
}

export const ROLES: RoleDefinition[] = [
  {
    id: 'admin',
    name: 'Administrator',
    shortName: 'Admin',
    description: 'Full access to all modules, approvals, settings, backup/restore, and reports.',
    demoUserName: 'Karthik Subramanian',
    demoUserEmail: 'admin.demo@example.com',
    allowedGroups: ['sales', 'engineering', 'production', 'quality', 'inventory', 'subcontracting', 'maintenance', 'finance', 'workforce', 'bi', 'system'],
    canApprove: true,
    canManageSettings: true,
    canPostTransactions: true,
  },
  {
    id: 'managing_director',
    name: 'Managing Director',
    shortName: 'MD',
    description: 'Executive overview, profitability, manufacturing performance, and approvals.',
    demoUserName: 'Rajeshwari Natarajan',
    demoUserEmail: 'md.demo@example.com',
    allowedGroups: ['sales', 'production', 'quality', 'finance', 'workforce', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canPostTransactions: false,
  },
  {
    id: 'plant_manager',
    name: 'Plant Manager',
    shortName: 'Plant Mgr',
    description: 'Plant operations, production schedules, machine availability, and progress.',
    demoUserName: 'Senthil Murugan',
    demoUserEmail: 'plant.demo@example.com',
    allowedGroups: ['sales', 'engineering', 'production', 'quality', 'inventory', 'subcontracting', 'maintenance', 'workforce', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canPostTransactions: true,
  },
  {
    id: 'production_planner',
    name: 'Production Planner',
    shortName: 'Planner',
    description: 'Demand planning, MPS, MRP, production orders, capacity planning, and scheduling.',
    demoUserName: 'Pradeep Kumar',
    demoUserEmail: 'planner.demo@example.com',
    allowedGroups: ['sales', 'engineering', 'production', 'inventory', 'subcontracting', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canPostTransactions: true,
  },
  {
    id: 'production_supervisor',
    name: 'Production Supervisor',
    shortName: 'Supervisor',
    description: 'Shop floor work orders, job cards, labour allocation, and output recording.',
    demoUserName: 'Manikandan R',
    demoUserEmail: 'supervisor.demo@example.com',
    allowedGroups: ['production', 'quality', 'inventory', 'workforce', 'bi', 'system'],
    canApprove: false,
    canManageSettings: false,
    canPostTransactions: true,
  },
  {
    id: 'engineering_coordinator',
    name: 'Engineering Coordinator',
    shortName: 'Eng Coord',
    description: 'Product master, BOM revisions, process routing, and engineering documents.',
    demoUserName: 'Divya Krishnan',
    demoUserEmail: 'eng.demo@example.com',
    allowedGroups: ['engineering', 'production', 'quality', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canPostTransactions: true,
  },
  {
    id: 'quality_inspector',
    name: 'Quality Inspector',
    shortName: 'QA Insp',
    description: 'Incoming, in-process, and final inspections, holds, NCRs, rework, and scrap.',
    demoUserName: 'Anitha Balakrishnan',
    demoUserEmail: 'qa.demo@example.com',
    allowedGroups: ['production', 'quality', 'inventory', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canPostTransactions: true,
  },
  {
    id: 'inventory_manager',
    name: 'Inventory Manager',
    shortName: 'Inv Mgr',
    description: 'Warehouse stock, reservations, material issues, returns, and transfers.',
    demoUserName: 'Saravanan P',
    demoUserEmail: 'stores.demo@example.com',
    allowedGroups: ['production', 'inventory', 'subcontracting', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canPostTransactions: true,
  },
  {
    id: 'purchase_manager',
    name: 'Purchase Manager',
    shortName: 'Purchase',
    description: 'Suppliers, purchase requests, purchase orders, receipts, and returns.',
    demoUserName: 'Vigneshwaran S',
    demoUserEmail: 'purchase.demo@example.com',
    allowedGroups: ['inventory', 'subcontracting', 'finance', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canPostTransactions: true,
  },
  {
    id: 'maintenance_manager',
    name: 'Maintenance Manager',
    shortName: 'Maint Mgr',
    description: 'Machine maintenance plans, breakdowns, work orders, tools, and calibration.',
    demoUserName: 'Aravind Selvam',
    demoUserEmail: 'maint.demo@example.com',
    allowedGroups: ['production', 'maintenance', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canPostTransactions: true,
  },
  {
    id: 'sales_executive',
    name: 'Sales Executive',
    shortName: 'Sales',
    description: 'Leads, enquiries, customers, quotations, sales orders, and order schedules.',
    demoUserName: 'Meenakshi Sundaram',
    demoUserEmail: 'sales.demo@example.com',
    allowedGroups: ['sales', 'bi', 'system'],
    canApprove: false,
    canManageSettings: false,
    canPostTransactions: true,
  },
  {
    id: 'dispatch_coordinator',
    name: 'Dispatch Coordinator',
    shortName: 'Dispatch',
    description: 'Finished goods allocation, dispatch scheduling, and delivery challans.',
    demoUserName: 'Gopinath K',
    demoUserEmail: 'dispatch.demo@example.com',
    allowedGroups: ['sales', 'inventory', 'finance', 'bi', 'system'],
    canApprove: false,
    canManageSettings: false,
    canPostTransactions: true,
  },
  {
    id: 'accountant',
    name: 'Accountant',
    shortName: 'Accounts',
    description: 'Invoices, collections, supplier payables, expenses, costing, and profitability.',
    demoUserName: 'Lakshmi Narayanan',
    demoUserEmail: 'accounts.demo@example.com',
    allowedGroups: ['sales', 'inventory', 'finance', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canPostTransactions: true,
  },
];

export const ROLE_MAP: Record<RoleId, RoleDefinition> = Object.fromEntries(
  ROLES.map((r) => [r.id, r])
) as Record<RoleId, RoleDefinition>;
