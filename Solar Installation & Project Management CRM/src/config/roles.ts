export type UserRole =
  | 'administrator'
  | 'business_owner'
  | 'sales_executive'
  | 'project_manager'
  | 'solar_engineer'
  | 'installation_supervisor'
  | 'service_coordinator'
  | 'inventory_manager'
  | 'purchase_manager'
  | 'accountant';

export type NavGroupKey =
  | 'sales'
  | 'projects'
  | 'inventory'
  | 'service'
  | 'finance'
  | 'workforce'
  | 'intelligence'
  | 'system';

export interface RoleDefinition {
  id: UserRole;
  label: string;
  description: string;
  allowedGroups: NavGroupKey[];
  canCreate: boolean;
  canEdit: boolean;
  canApprove: boolean;
  canExport: boolean;
  canManageSettings: boolean;
  canManageBackup: boolean;
  defaultUserName: string;
  defaultUserEmail: string;
}

export const ROLES: Record<UserRole, RoleDefinition> = {
  administrator: {
    id: 'administrator',
    label: 'Administrator',
    description: 'Full access to all modules, settings, role switching, import/export, and backup/restore.',
    allowedGroups: ['sales', 'projects', 'inventory', 'service', 'finance', 'workforce', 'intelligence', 'system'],
    canCreate: true,
    canEdit: true,
    canApprove: true,
    canExport: true,
    canManageSettings: true,
    canManageBackup: true,
    defaultUserName: 'Aravind Karthik',
    defaultUserEmail: 'aravind.admin@example.com',
  },
  business_owner: {
    id: 'business_owner',
    label: 'Business Owner',
    description: 'Executive visibility into revenue, sales pipeline, projects, installed capacity, profitability, and approvals.',
    allowedGroups: ['sales', 'projects', 'inventory', 'service', 'finance', 'workforce', 'intelligence', 'system'],
    canCreate: true,
    canEdit: true,
    canApprove: true,
    canExport: true,
    canManageSettings: false,
    canManageBackup: false,
    defaultUserName: 'Meenakshi Sundaram',
    defaultUserEmail: 'meenakshi.owner@example.com',
  },
  sales_executive: {
    id: 'sales_executive',
    label: 'Sales Executive',
    description: 'Leads, customers, sites, electricity assessments, site surveys, estimates, proposals, and follow-ups.',
    allowedGroups: ['sales', 'intelligence', 'system'],
    canCreate: true,
    canEdit: true,
    canApprove: false,
    canExport: true,
    canManageSettings: false,
    canManageBackup: false,
    defaultUserName: 'Priya Dharshini',
    defaultUserEmail: 'priya.sales@example.com',
  },
  project_manager: {
    id: 'project_manager',
    label: 'Project Manager',
    description: 'Installation projects, milestones, material requirements, scheduling, documentation, and handover.',
    allowedGroups: ['sales', 'projects', 'inventory', 'workforce', 'intelligence', 'system'],
    canCreate: true,
    canEdit: true,
    canApprove: true,
    canExport: true,
    canManageSettings: false,
    canManageBackup: false,
    defaultUserName: 'Senthil Nathan',
    defaultUserEmail: 'senthil.pm@example.com',
  },
  solar_engineer: {
    id: 'solar_engineer',
    label: 'Solar Engineer',
    description: 'Requirements, site surveys, system estimates, engineering document reviews, and verification records.',
    allowedGroups: ['sales', 'projects', 'service', 'intelligence', 'system'],
    canCreate: true,
    canEdit: true,
    canApprove: true,
    canExport: true,
    canManageSettings: false,
    canManageBackup: false,
    defaultUserName: 'Kavitha Rajan',
    defaultUserEmail: 'kavitha.eng@example.com',
  },
  installation_supervisor: {
    id: 'installation_supervisor',
    label: 'Installation Supervisor',
    description: 'Installation teams, schedules, project tasks, material usage, and progress documentation.',
    allowedGroups: ['projects', 'workforce', 'intelligence', 'system'],
    canCreate: true,
    canEdit: true,
    canApprove: false,
    canExport: false,
    canManageSettings: false,
    canManageBackup: false,
    defaultUserName: 'Murugan Vel',
    defaultUserEmail: 'murugan.sup@example.com',
  },
  service_coordinator: {
    id: 'service_coordinator',
    label: 'Service Coordinator',
    description: 'Installed systems, service requests, work orders, maintenance calendar, AMC, warranties, and RMA.',
    allowedGroups: ['service', 'projects', 'intelligence', 'system'],
    canCreate: true,
    canEdit: true,
    canApprove: true,
    canExport: true,
    canManageSettings: false,
    canManageBackup: false,
    defaultUserName: 'Divya Bharathi',
    defaultUserEmail: 'divya.service@example.com',
  },
  inventory_manager: {
    id: 'inventory_manager',
    label: 'Inventory Manager',
    description: 'Product catalogue, warehouse stock, serial numbers, material requests, issues, returns, and transfers.',
    allowedGroups: ['inventory', 'projects', 'intelligence', 'system'],
    canCreate: true,
    canEdit: true,
    canApprove: true,
    canExport: true,
    canManageSettings: false,
    canManageBackup: false,
    defaultUserName: 'Rajesh Kumar',
    defaultUserEmail: 'rajesh.inv@example.com',
  },
  purchase_manager: {
    id: 'purchase_manager',
    label: 'Purchase Manager',
    description: 'Suppliers, purchase orders, goods receipts, purchase returns, and supplier payments.',
    allowedGroups: ['inventory', 'finance', 'intelligence', 'system'],
    canCreate: true,
    canEdit: true,
    canApprove: true,
    canExport: true,
    canManageSettings: false,
    canManageBackup: false,
    defaultUserName: 'Suresh Babu',
    defaultUserEmail: 'suresh.po@example.com',
  },
  accountant: {
    id: 'accountant',
    label: 'Accountant',
    description: 'Invoices, customer payments, outstanding collections, expenses, profitability, and financial reports.',
    allowedGroups: ['finance', 'sales', 'intelligence', 'system'],
    canCreate: true,
    canEdit: true,
    canApprove: true,
    canExport: true,
    canManageSettings: false,
    canManageBackup: false,
    defaultUserName: 'Lakshmi Narayanan',
    defaultUserEmail: 'lakshmi.acc@example.com',
  },
};

export const ROLE_LIST = Object.values(ROLES);
