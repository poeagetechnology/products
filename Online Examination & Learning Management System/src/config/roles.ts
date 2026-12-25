import { PermissionAction, RoleId } from '@/types/models';

export interface RoleDefinition {
  id: RoleId;
  label: string;
  shortLabel: string;
  category: 'Administration' | 'Academic' | 'Assessment' | 'Portal';
  defaultRoute: string;
  description: string;
  permissions: PermissionAction[];
  canAccessAdmin: boolean;
}

const ALL_PERMS: PermissionAction[] = [
  'view', 'create', 'edit', 'delete', 'assign', 'review', 'approve', 'publish', 'evaluate', 'export', 'print', 'manage_settings',
];

export const ROLES: RoleDefinition[] = [
  {
    id: 'super_admin',
    label: 'Super Administrator',
    shortLabel: 'Super Admin',
    category: 'Administration',
    defaultRoute: '/dashboard',
    description: 'Full demonstration access across all institutions, learning, examinations, and settings.',
    permissions: ALL_PERMS,
    canAccessAdmin: true,
  },
  {
    id: 'institution_admin',
    label: 'Institution Administrator',
    shortLabel: 'Inst. Admin',
    category: 'Administration',
    defaultRoute: '/dashboard',
    description: 'Manages institution setup, users, courses, exams, results, and reports.',
    permissions: ALL_PERMS.filter((p) => p !== 'delete'),
    canAccessAdmin: true,
  },
  {
    id: 'academic_coordinator',
    label: 'Academic Coordinator',
    shortLabel: 'Academic Coord.',
    category: 'Academic',
    defaultRoute: '/dashboard',
    description: 'Oversees departments, sessions, learning paths, and schedules.',
    permissions: ['view', 'create', 'edit', 'assign', 'review', 'export', 'print'],
    canAccessAdmin: true,
  },
  {
    id: 'learning_program_manager',
    label: 'Learning Program Manager',
    shortLabel: 'Program Mgr.',
    category: 'Academic',
    defaultRoute: '/courses',
    description: 'Plans programs, learning paths, enrollments, and completion.',
    permissions: ['view', 'create', 'edit', 'assign', 'publish', 'export', 'print'],
    canAccessAdmin: true,
  },
  {
    id: 'course_creator',
    label: 'Course Creator',
    shortLabel: 'Course Creator',
    category: 'Academic',
    defaultRoute: '/courses',
    description: 'Authors courses, modules, lessons, and content assets.',
    permissions: ['view', 'create', 'edit', 'export'],
    canAccessAdmin: true,
  },
  {
    id: 'instructor',
    label: 'Instructor',
    shortLabel: 'Instructor',
    category: 'Academic',
    defaultRoute: '/portal/instructor',
    description: 'Teaches assigned courses, manages sessions, assignments, and evaluations.',
    permissions: ['view', 'create', 'edit', 'assign', 'evaluate', 'export', 'print'],
    canAccessAdmin: true,
  },
  {
    id: 'subject_expert',
    label: 'Subject Expert',
    shortLabel: 'SME',
    category: 'Academic',
    defaultRoute: '/question-bank',
    description: 'Creates and validates subject content and question banks.',
    permissions: ['view', 'create', 'edit', 'review'],
    canAccessAdmin: true,
  },
  {
    id: 'content_reviewer',
    label: 'Content Reviewer',
    shortLabel: 'Reviewer',
    category: 'Academic',
    defaultRoute: '/approvals',
    description: 'Reviews courses, lessons, and question bank items before publishing.',
    permissions: ['view', 'review', 'approve', 'export'],
    canAccessAdmin: true,
  },
  {
    id: 'exam_controller',
    label: 'Examination Controller',
    shortLabel: 'Exam Controller',
    category: 'Assessment',
    defaultRoute: '/examinations',
    description: 'Controls exam publication, scheduling, candidates, and results.',
    permissions: ['view', 'create', 'edit', 'assign', 'review', 'approve', 'publish', 'export', 'print'],
    canAccessAdmin: true,
  },
  {
    id: 'question_bank_manager',
    label: 'Question Bank Manager',
    shortLabel: 'QB Manager',
    category: 'Assessment',
    defaultRoute: '/question-bank',
    description: 'Manages question bank taxonomy, imports, versions, and reviews.',
    permissions: ['view', 'create', 'edit', 'review', 'publish', 'export'],
    canAccessAdmin: true,
  },
  {
    id: 'exam_coordinator',
    label: 'Examination Coordinator',
    shortLabel: 'Exam Coord.',
    category: 'Assessment',
    defaultRoute: '/examinations',
    description: 'Coordinates exam schedules, centres, seat allocations, and hall tickets.',
    permissions: ['view', 'create', 'edit', 'assign', 'print', 'export'],
    canAccessAdmin: true,
  },
  {
    id: 'examiner',
    label: 'Examiner',
    shortLabel: 'Examiner',
    category: 'Assessment',
    defaultRoute: '/examinations',
    description: 'Prepares question papers and oversees assigned exams.',
    permissions: ['view', 'create', 'edit', 'review', 'evaluate'],
    canAccessAdmin: true,
  },
  {
    id: 'evaluator',
    label: 'Evaluator',
    shortLabel: 'Evaluator',
    category: 'Assessment',
    defaultRoute: '/portal/evaluator',
    description: 'Evaluates descriptive responses, assignments, and projects with rubrics.',
    permissions: ['view', 'evaluate', 'export'],
    canAccessAdmin: true,
  },
  {
    id: 'results_approver',
    label: 'Results Approver',
    shortLabel: 'Results Approver',
    category: 'Assessment',
    defaultRoute: '/results',
    description: 'Reviews, approves, publishes, and corrects examination results.',
    permissions: ['view', 'review', 'approve', 'publish', 'export', 'print'],
    canAccessAdmin: true,
  },
  {
    id: 'training_manager',
    label: 'Training Manager',
    shortLabel: 'Training Mgr.',
    category: 'Academic',
    defaultRoute: '/dashboard',
    description: 'Coordinates corporate cohorts, compliance courses, and certifications.',
    permissions: ['view', 'create', 'edit', 'assign', 'export', 'print'],
    canAccessAdmin: true,
  },
  {
    id: 'learner',
    label: 'Learner',
    shortLabel: 'Learner',
    category: 'Portal',
    defaultRoute: '/portal/learner',
    description: 'Accesses enrolled courses, lessons, assignments, exams, results, and certificates.',
    permissions: ['view', 'create', 'print'],
    canAccessAdmin: false,
  },
  {
    id: 'parent_guardian',
    label: 'Parent or Guardian',
    shortLabel: 'Parent/Guardian',
    category: 'Portal',
    defaultRoute: '/portal/parent',
    description: 'Views linked learner progress, attendance, published results, and notices.',
    permissions: ['view', 'print'],
    canAccessAdmin: false,
  },
  {
    id: 'student_support',
    label: 'Student Support Executive',
    shortLabel: 'Support',
    category: 'Administration',
    defaultRoute: '/support',
    description: 'Resolves learner tickets, doubts, and access inquiries.',
    permissions: ['view', 'create', 'edit', 'assign', 'export'],
    canAccessAdmin: true,
  },
  {
    id: 'report_viewer',
    label: 'Report Viewer',
    shortLabel: 'Report Viewer',
    category: 'Administration',
    defaultRoute: '/reports',
    description: 'Read-only access to dashboards, analytics, and downloadable reports.',
    permissions: ['view', 'export', 'print'],
    canAccessAdmin: true,
  },
];

export function getRoleDefinition(roleId: RoleId): RoleDefinition {
  return ROLES.find((r) => r.id === roleId) ?? ROLES[0];
}

export function hasPermission(roleId: RoleId, action: PermissionAction): boolean {
  return getRoleDefinition(roleId).permissions.includes(action);
}
