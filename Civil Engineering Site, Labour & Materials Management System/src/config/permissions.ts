export type RoleKey =
  | 'super_admin'
  | 'business_owner'
  | 'civil_engineer'
  | 'site_engineer'
  | 'site_supervisor'
  | 'labour_supervisor'
  | 'storekeeper'
  | 'procurement_executive'
  | 'quantity_surveyor'
  | 'accountant'
  | 'contractor'
  | 'equipment_manager'
  | 'quality_engineer'
  | 'safety_officer'
  | 'client_viewer';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'delete'
  | 'assign'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'post'
  | 'reverse'
  | 'export'
  | 'manage_settings';

export type ModuleKey =
  | 'overview'
  | 'sites'
  | 'planning'
  | 'progress'
  | 'labour'
  | 'wages'
  | 'contractors'
  | 'materials'
  | 'procurement'
  | 'equipment'
  | 'finance'
  | 'quality'
  | 'safety'
  | 'documents'
  | 'clients'
  | 'reports'
  | 'settings';

export interface RoleDefinition {
  key: RoleKey;
  label: string;
  description: string;
  userName: string;
  designation: string;
  modules: ModuleKey[];
  actions: PermissionAction[];
  readOnly?: boolean;
}

export const ROLES: RoleDefinition[] = [
  {
    key: 'super_admin',
    label: 'Super Administrator',
    description: 'Complete application access across all modules and sites.',
    userName: 'Aravindh Natarajan',
    designation: 'Director & System Admin',
    modules: [
      'overview', 'sites', 'planning', 'progress', 'labour', 'wages',
      'contractors', 'materials', 'procurement', 'equipment', 'finance',
      'quality', 'safety', 'documents', 'clients', 'reports', 'settings',
    ],
    actions: [
      'view', 'create', 'edit', 'archive', 'delete', 'assign',
      'submit', 'approve', 'reject', 'post', 'reverse', 'export', 'manage_settings',
    ],
  },
  {
    key: 'business_owner',
    label: 'Business Owner',
    description: 'All sites, operational analytics, cost summaries, and approvals.',
    userName: 'Senthil Kumar',
    designation: 'Managing Partner',
    modules: [
      'overview', 'sites', 'planning', 'progress', 'labour', 'wages',
      'contractors', 'materials', 'procurement', 'equipment', 'finance',
      'quality', 'safety', 'documents', 'clients', 'reports', 'settings',
    ],
    actions: ['view', 'create', 'edit', 'approve', 'reject', 'export'],
  },
  {
    key: 'civil_engineer',
    label: 'Civil Engineer',
    description: 'Site management, work planning, measurements, progress, and resources.',
    userName: 'Karthik Subramanian',
    designation: 'Senior Civil Engineer',
    modules: [
      'overview', 'sites', 'planning', 'progress', 'labour', 'materials',
      'procurement', 'equipment', 'quality', 'safety', 'documents', 'reports',
    ],
    actions: ['view', 'create', 'edit', 'assign', 'submit', 'approve', 'export'],
  },
  {
    key: 'site_engineer',
    label: 'Site Engineer',
    description: 'Assigned sites, daily plans, attendance, material requests, DPR & MB.',
    userName: 'Pradeep Raj',
    designation: 'Site Engineer',
    modules: [
      'overview', 'sites', 'planning', 'progress', 'labour', 'materials',
      'equipment', 'quality', 'safety', 'documents', 'reports',
    ],
    actions: ['view', 'create', 'edit', 'assign', 'submit', 'export'],
  },
  {
    key: 'site_supervisor',
    label: 'Site Supervisor',
    description: 'Labour allocation, attendance entry, activity updates, observations.',
    userName: 'Muruganandam V.',
    designation: 'Site Supervisor',
    modules: ['overview', 'planning', 'progress', 'labour', 'materials', 'safety'],
    actions: ['view', 'create', 'edit', 'submit'],
  },
  {
    key: 'labour_supervisor',
    label: 'Labour Supervisor',
    description: 'Assigned workforce, labour groups, attendance, and labour assignments.',
    userName: 'Sivakumar P.',
    designation: 'Labour Supervisor',
    modules: ['overview', 'labour', 'wages', 'reports'],
    actions: ['view', 'create', 'edit', 'assign', 'submit'],
  },
  {
    key: 'storekeeper',
    label: 'Storekeeper',
    description: 'Inventory, receipts, issues, returns, transfers, and reconciliation.',
    userName: 'Ramesh Babu',
    designation: 'Chief Storekeeper',
    modules: ['overview', 'materials', 'procurement', 'equipment', 'reports'],
    actions: ['view', 'create', 'edit', 'post', 'export'],
  },
  {
    key: 'procurement_executive',
    label: 'Procurement Executive',
    description: 'Suppliers, requisitions, quotations, purchase orders, and deliveries.',
    userName: 'Divya Krishnan',
    designation: 'Procurement Lead',
    modules: ['overview', 'materials', 'procurement', 'finance', 'reports'],
    actions: ['view', 'create', 'edit', 'submit', 'export'],
  },
  {
    key: 'quantity_surveyor',
    label: 'Quantity Surveyor',
    description: 'Measurements, certified quantities, productivity, and contractor billing.',
    userName: 'Vigneshwaran M.',
    designation: 'Quantity Surveyor',
    modules: ['overview', 'planning', 'progress', 'labour', 'contractors', 'materials', 'finance', 'reports'],
    actions: ['view', 'create', 'edit', 'approve', 'export'],
  },
  {
    key: 'accountant',
    label: 'Accountant',
    description: 'Wages, salaries, expenses, petty cash, supplier & contractor payments.',
    userName: 'Lakshmi Narayanan',
    designation: 'Site Accounts Manager',
    modules: ['overview', 'wages', 'contractors', 'procurement', 'finance', 'clients', 'reports'],
    actions: ['view', 'create', 'edit', 'approve', 'post', 'reverse', 'export'],
  },
  {
    key: 'contractor',
    label: 'Contractor',
    description: 'Assigned work orders, contractor workforce, progress, and bills.',
    userName: 'Palanisamy K.',
    designation: 'Civil Contractor',
    modules: ['overview', 'labour', 'progress', 'contractors', 'reports'],
    actions: ['view', 'create', 'submit'],
  },
  {
    key: 'equipment_manager',
    label: 'Equipment Manager',
    description: 'Equipment allocation, usage, fuel, tools, and maintenance.',
    userName: 'Balasubramanian R.',
    designation: 'Plant & Equipment Manager',
    modules: ['overview', 'equipment', 'sites', 'reports'],
    actions: ['view', 'create', 'edit', 'assign', 'export'],
  },
  {
    key: 'quality_engineer',
    label: 'Quality Engineer',
    description: 'Quality inspections, material testing, and NCR records.',
    userName: 'Anitha Selvam',
    designation: 'QA/QC Engineer',
    modules: ['overview', 'quality', 'progress', 'documents', 'reports'],
    actions: ['view', 'create', 'edit', 'approve', 'reject', 'export'],
  },
  {
    key: 'safety_officer',
    label: 'Safety Officer',
    description: 'Safety inspections, observations, induction, PPE, and incidents.',
    userName: 'Saravanan T.',
    designation: 'HSE Safety Officer',
    modules: ['overview', 'safety', 'labour', 'documents', 'reports'],
    actions: ['view', 'create', 'edit', 'approve', 'export'],
  },
  {
    key: 'client_viewer',
    label: 'Client Viewer',
    description: 'Read-only access to approved site reports, photos, and statements.',
    userName: 'Dr. Sundaramoorthy',
    designation: 'Client Representative',
    modules: ['overview', 'sites', 'progress', 'documents', 'clients'],
    actions: ['view'],
    readOnly: true,
  },
];

export function getRole(key: RoleKey): RoleDefinition {
  return ROLES.find((r) => r.key === key) ?? ROLES[0];
}

export function canAccessModule(roleKey: RoleKey, moduleKey: ModuleKey): boolean {
  const role = getRole(roleKey);
  return role.modules.includes(moduleKey);
}

export function canPerformAction(roleKey: RoleKey, action: PermissionAction): boolean {
  const role = getRole(roleKey);
  return role.actions.includes(action);
}
