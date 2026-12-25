import type { RoleId } from '@/constants/branding';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'restore'
  | 'assign'
  | 'review'
  | 'approve'
  | 'export'
  | 'manage_settings';

export type PermissionModule =
  | 'dashboard'
  | 'clients'
  | 'leads'
  | 'onboarding'
  | 'kyc'
  | 'engagements'
  | 'gst'
  | 'income_tax'
  | 'tds'
  | 'tax_notices'
  | 'audits'
  | 'workpapers'
  | 'roc'
  | 'bookkeeping'
  | 'payroll'
  | 'compliance'
  | 'tasks'
  | 'documents'
  | 'document_requests'
  | 'communications'
  | 'timesheets'
  | 'team'
  | 'billing'
  | 'payments'
  | 'expenses'
  | 'reports'
  | 'settings'
  | 'admin'
  | 'client_portal';

const ALL_ACTIONS: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'archive',
  'restore',
  'assign',
  'review',
  'approve',
  'export',
  'manage_settings',
];

const ALL_MODULES: PermissionModule[] = [
  'dashboard',
  'clients',
  'leads',
  'onboarding',
  'kyc',
  'engagements',
  'gst',
  'income_tax',
  'tds',
  'tax_notices',
  'audits',
  'workpapers',
  'roc',
  'bookkeeping',
  'payroll',
  'compliance',
  'tasks',
  'documents',
  'document_requests',
  'communications',
  'timesheets',
  'team',
  'billing',
  'payments',
  'expenses',
  'reports',
  'settings',
  'admin',
  'client_portal',
];

export const ROLE_PERMISSIONS: Record<
  RoleId,
  { actions: PermissionAction[]; modules: PermissionModule[]; description: string }
> = {
  super_admin: {
    actions: ALL_ACTIONS,
    modules: ALL_MODULES,
    description: 'Full simulated administrative access across all modules and settings.',
  },
  managing_partner: {
    actions: ['view', 'create', 'edit', 'archive', 'restore', 'assign', 'review', 'approve', 'export', 'manage_settings'],
    modules: ALL_MODULES,
    description: 'Firm-wide oversight, approvals, client onboarding, profitability, and governance.',
  },
  chartered_accountant: {
    actions: ['view', 'create', 'edit', 'assign', 'review', 'approve', 'export'],
    modules: ALL_MODULES.filter((m) => m !== 'settings' && m !== 'admin'),
    description: 'Manages taxation, audits, compliance sign-offs, and client engagements.',
  },
  audit_manager: {
    actions: ['view', 'create', 'edit', 'assign', 'review', 'export'],
    modules: [
      'dashboard',
      'clients',
      'engagements',
      'audits',
      'workpapers',
      'bookkeeping',
      'compliance',
      'tasks',
      'documents',
      'document_requests',
      'communications',
      'timesheets',
      'reports',
    ],
    description: 'Oversees statutory, tax, and internal audits, workpapers, and manager reviews.',
  },
  tax_manager: {
    actions: ['view', 'create', 'edit', 'assign', 'review', 'export'],
    modules: [
      'dashboard',
      'clients',
      'engagements',
      'gst',
      'income_tax',
      'tds',
      'tax_notices',
      'roc',
      'compliance',
      'tasks',
      'documents',
      'document_requests',
      'communications',
      'timesheets',
      'reports',
    ],
    description: 'Manages GST, Income Tax, TDS/TCS, tax notices, and compliance reviews.',
  },
  senior_accountant: {
    actions: ['view', 'create', 'edit', 'review', 'export'],
    modules: [
      'dashboard',
      'clients',
      'gst',
      'income_tax',
      'tds',
      'bookkeeping',
      'payroll',
      'compliance',
      'tasks',
      'documents',
      'document_requests',
      'timesheets',
    ],
    description: 'Prepares returns, financial statements, reconciliations, and supervises juniors.',
  },
  junior_accountant: {
    actions: ['view', 'create', 'edit'],
    modules: [
      'dashboard',
      'clients',
      'gst',
      'income_tax',
      'tds',
      'bookkeeping',
      'payroll',
      'compliance',
      'tasks',
      'documents',
      'document_requests',
      'timesheets',
    ],
    description: 'Handles routine bookkeeping, data entry, and draft return preparation.',
  },
  article_assistant: {
    actions: ['view', 'create', 'edit'],
    modules: [
      'dashboard',
      'clients',
      'gst',
      'income_tax',
      'audits',
      'workpapers',
      'compliance',
      'tasks',
      'documents',
      'document_requests',
      'timesheets',
    ],
    description: 'Prepares audit workpapers, uploads supporting documents, and updates tasks.',
  },
  document_executive: {
    actions: ['view', 'create', 'edit', 'export'],
    modules: ['dashboard', 'clients', 'kyc', 'documents', 'document_requests', 'communications', 'tasks'],
    description: 'Coordinates document collection, KYC checklists, and repository organization.',
  },
  billing_executive: {
    actions: ['view', 'create', 'edit', 'export'],
    modules: ['dashboard', 'clients', 'engagements', 'billing', 'payments', 'expenses', 'reports', 'communications'],
    description: 'Manages service catalogue, quotations, invoices, receipts, and receivables.',
  },
  client_demo_user: {
    actions: ['view', 'create'],
    modules: ['client_portal', 'documents', 'document_requests', 'billing', 'payments'],
    description: 'Simulated client workspace view. Strictly limited to demo preview.',
  },
};

export function hasPermission(roleId: RoleId, action: PermissionAction, module?: PermissionModule): boolean {
  const role = ROLE_PERMISSIONS[roleId];
  if (!role) return false;
  if (!role.actions.includes(action)) return false;
  if (module && !role.modules.includes(module)) return false;
  return true;
}

export function canAccessModule(roleId: RoleId, module: PermissionModule): boolean {
  const role = ROLE_PERMISSIONS[roleId];
  if (!role) return false;
  return role.modules.includes(module);
}
