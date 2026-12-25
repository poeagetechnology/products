import type { PermissionAction, RoleId } from '@/types/models';

const FULL: PermissionAction[] = [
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

const MANAGER: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'archive',
  'assign',
  'review',
  'approve',
  'export',
];

const STAFF: PermissionAction[] = ['view', 'create', 'edit', 'export'];
const READ_REVIEW: PermissionAction[] = ['view', 'review', 'export'];
const PORTAL: PermissionAction[] = ['view', 'create', 'export'];

export const ROLE_PERMISSIONS: Record<RoleId, PermissionAction[]> = {
  super_admin: FULL,
  executive_director: FULL,
  trustee: READ_REVIEW,
  program_manager: MANAGER,
  fundraising_manager: MANAGER,
  finance_manager: MANAGER,
  accountant: STAFF,
  volunteer_coordinator: MANAGER,
  field_officer: STAFF,
  case_manager: MANAGER,
  csr_manager: MANAGER,
  grant_manager: MANAGER,
  inventory_manager: MANAGER,
  compliance_officer: MANAGER,
  me_officer: MANAGER,
  donor_demo: PORTAL,
  volunteer_demo: PORTAL,
};

export function hasPermission(roleId: RoleId, action: PermissionAction): boolean {
  return ROLE_PERMISSIONS[roleId]?.includes(action) ?? false;
}

export function canApproveFinance(roleId: RoleId): boolean {
  return ['super_admin', 'executive_director', 'finance_manager'].includes(roleId);
}

export function canAccessRoute(roleId: RoleId, path: string): boolean {
  if (roleId === 'donor_demo') {
    return path.startsWith('/portal/donor') || path === '/help';
  }
  if (roleId === 'volunteer_demo') {
    return path.startsWith('/portal/volunteer') || path === '/help';
  }
  return true;
}
