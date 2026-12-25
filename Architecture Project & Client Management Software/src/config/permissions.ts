export type RoleId =
  | 'super_admin'
  | 'practice_owner'
  | 'principal_architect'
  | 'associate_architect'
  | 'project_architect'
  | 'junior_architect'
  | 'draftsperson'
  | 'bim_coordinator'
  | 'visualization_designer'
  | 'document_controller'
  | 'site_architect'
  | 'practice_manager'
  | 'bd_executive'
  | 'accountant'
  | 'consultant_viewer'
  | 'client_viewer';

export type PermissionKey =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'delete'
  | 'assign'
  | 'submit'
  | 'review'
  | 'approve'
  | 'reject'
  | 'issue'
  | 'post'
  | 'reverse'
  | 'export'
  | 'view_internal_costs'
  | 'view_profitability'
  | 'manage_settings';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  shortLabel: string;
  description: string;
  permissions: PermissionKey[];
  isExternal?: boolean;
  allowedNavGroups?: string[];
  workspaceFocus: string;
}

const ALL_PERMS: PermissionKey[] = [
  'view',
  'create',
  'edit',
  'archive',
  'delete',
  'assign',
  'submit',
  'review',
  'approve',
  'reject',
  'issue',
  'post',
  'reverse',
  'export',
  'view_internal_costs',
  'view_profitability',
  'manage_settings',
];

export const ROLES: RoleDefinition[] = [
  {
    id: 'super_admin',
    name: 'Super Administrator',
    shortLabel: 'Super Admin',
    description: 'Complete application access across all modules and settings.',
    permissions: ALL_PERMS,
    workspaceFocus: 'Full practice command centre',
  },
  {
    id: 'practice_owner',
    name: 'Practice Owner',
    shortLabel: 'Owner',
    description: 'All projects, practice financials, profitability, approvals, and reports.',
    permissions: ALL_PERMS.filter((p) => p !== 'delete'),
    workspaceFocus: 'Portfolio, profitability, approvals & client growth',
  },
  {
    id: 'principal_architect',
    name: 'Principal Architect',
    shortLabel: 'Principal',
    description: 'Project oversight, design & drawing approvals, consultant coordination.',
    permissions: [
      'view',
      'create',
      'edit',
      'archive',
      'assign',
      'submit',
      'review',
      'approve',
      'reject',
      'issue',
      'export',
      'view_internal_costs',
      'view_profitability',
    ],
    workspaceFocus: 'Design approvals, proposals & project oversight',
  },
  {
    id: 'associate_architect',
    name: 'Associate Architect',
    shortLabel: 'Associate',
    description: 'Assigned project supervision and permitted design reviews.',
    permissions: ['view', 'create', 'edit', 'assign', 'submit', 'review', 'approve', 'export'],
    workspaceFocus: 'Supervision, reviews & deliverables',
  },
  {
    id: 'project_architect',
    name: 'Project Architect',
    shortLabel: 'Project Arch',
    description: 'Assigned projects, design stages, deliverables, drawings, meetings.',
    permissions: ['view', 'create', 'edit', 'assign', 'submit', 'review', 'export'],
    workspaceFocus: 'Design stages, drawings & consultant coordination',
  },
  {
    id: 'junior_architect',
    name: 'Junior Architect',
    shortLabel: 'Junior Arch',
    description: 'Assigned tasks, draft drawings, design records, and timesheets.',
    permissions: ['view', 'create', 'edit', 'submit'],
    workspaceFocus: 'Tasks, drafting & timesheets',
  },
  {
    id: 'draftsperson',
    name: 'Architectural Draftsperson',
    shortLabel: 'Draftsperson',
    description: 'Assigned drawings, drawing revisions, technical documentation.',
    permissions: ['view', 'create', 'edit', 'submit'],
    workspaceFocus: 'Drawings & revision preparation',
  },
  {
    id: 'bim_coordinator',
    name: 'BIM Coordinator',
    shortLabel: 'BIM Coord',
    description: 'Model register, coordination issues, consultant submissions.',
    permissions: ['view', 'create', 'edit', 'assign', 'review', 'export'],
    workspaceFocus: 'Model register & clash issue tracking',
  },
  {
    id: 'visualization_designer',
    name: 'Visualization Designer',
    shortLabel: 'Visualizer',
    description: 'Assigned presentations, visual assets, and design boards.',
    permissions: ['view', 'create', 'edit', 'submit'],
    workspaceFocus: 'Presentation boards & visual deliverables',
  },
  {
    id: 'document_controller',
    name: 'Document Controller',
    shortLabel: 'Doc Control',
    description: 'Drawing registers, document registers, revisions, issues, transmittals.',
    permissions: ['view', 'create', 'edit', 'review', 'issue', 'export'],
    workspaceFocus: 'Drawing register, issues & transmittals',
  },
  {
    id: 'site_architect',
    name: 'Site Architect',
    shortLabel: 'Site Arch',
    description: 'Site visits, observations, RFIs, submittals, and defect records.',
    permissions: ['view', 'create', 'edit', 'submit', 'review', 'export'],
    workspaceFocus: 'Site visits, observations, RFIs & defects',
  },
  {
    id: 'practice_manager',
    name: 'Practice Manager',
    shortLabel: 'Manager',
    description: 'Employees, resource planning, schedules, attendance, and timesheets.',
    permissions: ['view', 'create', 'edit', 'assign', 'approve', 'export', 'view_internal_costs'],
    workspaceFocus: 'Team capacity, utilization & timesheets',
  },
  {
    id: 'bd_executive',
    name: 'Business Development Executive',
    shortLabel: 'BD Exec',
    description: 'Enquiries, clients, consultations, proposals, and follow-ups.',
    permissions: ['view', 'create', 'edit', 'submit', 'export'],
    workspaceFocus: 'Enquiries, pipeline & fee proposals',
  },
  {
    id: 'accountant',
    name: 'Accountant',
    shortLabel: 'Accountant',
    description: 'Fee invoices, payments, consultant bills, expenses, and financial reports.',
    permissions: [
      'view',
      'create',
      'edit',
      'post',
      'reverse',
      'approve',
      'export',
      'view_internal_costs',
      'view_profitability',
    ],
    workspaceFocus: 'Invoices, stage billing, receivables & payables',
  },
  {
    id: 'consultant_viewer',
    name: 'External Consultant Viewer',
    shortLabel: 'Consultant',
    description: 'Associated projects, permitted drawings, consultant deliverables, issues.',
    permissions: ['view', 'submit'],
    isExternal: true,
    allowedNavGroups: ['overview', 'drawings', 'consultants', 'documents'],
    workspaceFocus: 'Assigned consultant deliverables & coordination issues',
  },
  {
    id: 'client_viewer',
    name: 'Client Viewer',
    shortLabel: 'Client',
    description: 'Read-only access to assigned projects, presentations, approvals, invoices.',
    permissions: ['view'],
    isExternal: true,
    allowedNavGroups: ['overview', 'projects', 'design', 'documents', 'finance'],
    workspaceFocus: 'Project progress, presentations & approval requests',
  },
];

export function getRoleById(roleId: RoleId): RoleDefinition {
  return ROLES.find((r) => r.id === roleId) ?? ROLES[0];
}

export function hasPermission(roleId: RoleId, perm: PermissionKey): boolean {
  return getRoleById(roleId).permissions.includes(perm);
}

export function canViewInternalCosts(roleId: RoleId): boolean {
  return hasPermission(roleId, 'view_internal_costs');
}

export function canViewProfitability(roleId: RoleId): boolean {
  return hasPermission(roleId, 'view_profitability');
}
