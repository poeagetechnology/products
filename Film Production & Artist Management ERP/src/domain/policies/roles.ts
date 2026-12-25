export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'restore'
  | 'assign'
  | 'approve'
  | 'export'
  | 'manage_settings';

export type UserRoleId =
  | 'super_admin'
  | 'owner'
  | 'producer'
  | 'executive_producer'
  | 'director'
  | 'production_manager'
  | 'assistant_director'
  | 'casting_director'
  | 'artist_coordinator'
  | 'cinematographer'
  | 'art_director'
  | 'costume_coordinator'
  | 'equipment_manager'
  | 'post_supervisor'
  | 'editor'
  | 'accounts_manager'
  | 'hr_manager'
  | 'demo_artist';

export interface RoleDefinition {
  id: UserRoleId;
  name: string;
  description: string;
  permissions: PermissionAction[];
  restrictedArtistView?: boolean;
}

const ALL_PERMS: PermissionAction[] = [
  'view', 'create', 'edit', 'archive', 'restore', 'assign', 'approve', 'export', 'manage_settings',
];

export const ROLES: RoleDefinition[] = [
  { id: 'super_admin', name: 'Super Administrator', description: 'Full demonstration access across all modules and settings.', permissions: ALL_PERMS },
  { id: 'owner', name: 'Production Company Owner', description: 'Executive oversight, approvals, budgets, and settings.', permissions: ALL_PERMS },
  { id: 'producer', name: 'Producer', description: 'Project approvals, production budgets, business performance, and financial supervision.', permissions: ['view', 'create', 'edit', 'archive', 'assign', 'approve', 'export'] },
  { id: 'executive_producer', name: 'Executive Producer', description: 'High-level production financing, scheduling, and approvals.', permissions: ['view', 'create', 'edit', 'assign', 'approve', 'export'] },
  { id: 'director', name: 'Director', description: 'Screenplays, scene planning, character assignments, shot lists, and creative reviews.', permissions: ['view', 'create', 'edit', 'assign', 'approve', 'export'] },
  { id: 'production_manager', name: 'Production Manager', description: 'Schedules, crew, locations, resources, expenses, and daily coordination.', permissions: ['view', 'create', 'edit', 'archive', 'assign', 'approve', 'export'] },
  { id: 'assistant_director', name: 'Assistant Director', description: 'Scene breakdowns, stripboards, call sheets, daily progress, and shoot scheduling.', permissions: ['view', 'create', 'edit', 'assign', 'export'] },
  { id: 'casting_director', name: 'Casting Director', description: 'Artist profiles, casting calls, applications, auditions, shortlists, and character casting.', permissions: ['view', 'create', 'edit', 'assign', 'approve', 'export'] },
  { id: 'artist_coordinator', name: 'Artist Coordinator', description: 'Artist schedules, appearance dates, engagement records, and payment coordination.', permissions: ['view', 'create', 'edit', 'assign', 'export'] },
  { id: 'cinematographer', name: 'Cinematographer', description: 'Assigned shoots, camera department records, shot lists, and equipment reservations.', permissions: ['view', 'create', 'edit', 'export'] },
  { id: 'art_director', name: 'Art Director', description: 'Sets, props, locations, and art department references.', permissions: ['view', 'create', 'edit', 'export'] },
  { id: 'costume_coordinator', name: 'Costume Coordinator', description: 'Costumes, fittings, styling records, and continuity.', permissions: ['view', 'create', 'edit', 'export'] },
  { id: 'equipment_manager', name: 'Equipment Manager', description: 'Camera gear, lighting, reservations, issue and return tracking.', permissions: ['view', 'create', 'edit', 'assign', 'export'] },
  { id: 'post_supervisor', name: 'Post-production Supervisor', description: 'Editing, sound, VFX, colour grading, reviews, and final delivery.', permissions: ['view', 'create', 'edit', 'assign', 'approve', 'export'] },
  { id: 'editor', name: 'Film Editor', description: 'Editing queue, cut versions, and review notes.', permissions: ['view', 'create', 'edit'] },
  { id: 'accounts_manager', name: 'Accounts Manager', description: 'Production expenses, artist fees, crew payments, vendor settlements, and profitability.', permissions: ['view', 'create', 'edit', 'approve', 'export'] },
  { id: 'hr_manager', name: 'HR Manager', description: 'Employees, attendance, leave management, and payroll.', permissions: ['view', 'create', 'edit', 'approve', 'export'] },
  { id: 'demo_artist', name: 'Demonstration Artist', description: 'Restricted local preview of assigned fictional casting, audition, and schedule records.', permissions: ['view'], restrictedArtistView: true },
];

export function getRole(roleId: UserRoleId): RoleDefinition {
  return ROLES.find((r) => r.id === roleId) || ROLES[0];
}

export function hasPermission(roleId: UserRoleId, action: PermissionAction): boolean {
  return getRole(roleId).permissions.includes(action);
}
