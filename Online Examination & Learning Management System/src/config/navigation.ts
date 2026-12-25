export interface NavItem {
  label: string;
  path: string;
  icon: string;
  badgeKey?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const ADMIN_NAVIGATION: NavGroup[] = [
  {
    id: 'overview',
    label: 'OVERVIEW',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
      { label: 'Academic Calendar', path: '/calendar', icon: 'Calendar' },
      { label: 'Tasks & Approvals', path: '/approvals', icon: 'CheckSquare', badgeKey: 'pendingApprovals' },
      { label: 'Activity History', path: '/activity', icon: 'History' },
    ],
  },
  {
    id: 'organization',
    label: 'ORGANIZATION',
    items: [
      { label: 'Institutions', path: '/organizations', icon: 'Building2' },
      { label: 'Departments', path: '/departments', icon: 'Network' },
      { label: 'Learner Groups', path: '/groups', icon: 'UsersRound' },
      { label: 'Instructors', path: '/instructors', icon: 'UserCheck' },
      { label: 'Roles & Access', path: '/roles', icon: 'Shield' },
    ],
  },
  {
    id: 'lms',
    label: 'LEARNING MANAGEMENT',
    items: [
      { label: 'Course Catalogue', path: '/courses', icon: 'BookOpen' },
      { label: 'Course Categories', path: '/courses/categories', icon: 'FolderTree' },
      { label: 'Learning Paths', path: '/learning-paths', icon: 'Route' },
      { label: 'Course Enrollments', path: '/enrollments', icon: 'UserPlus' },
      { label: 'Content Library', path: '/content-library', icon: 'Library' },
    ],
  },
  {
    id: 'virtual',
    label: 'VIRTUAL LEARNING',
    items: [
      { label: 'Class Schedule', path: '/classes', icon: 'Video' },
      { label: 'Session Attendance', path: '/attendance', icon: 'ClipboardCheck' },
    ],
  },
  {
    id: 'qbank',
    label: 'QUESTION BANK',
    items: [
      { label: 'All Questions', path: '/question-bank', icon: 'HelpCircle' },
      { label: 'Question Builder', path: '/question-bank/new', icon: 'FilePlus2' },
      { label: 'Question Import', path: '/question-bank/import', icon: 'Upload' },
    ],
  },
  {
    id: 'exams',
    label: 'EXAMINATION MANAGEMENT',
    items: [
      { label: 'Examinations', path: '/examinations', icon: 'FileSpreadsheet' },
      { label: 'Exam Builder', path: '/examinations/new', icon: 'PenSquare' },
      { label: 'Exam Templates', path: '/examinations/templates', icon: 'LayoutTemplate' },
      { label: 'Candidate Registration', path: '/candidates', icon: 'Ticket' },
    ],
  },
  {
    id: 'assessment',
    label: 'ASSESSMENT',
    items: [
      { label: 'Assignments', path: '/assignments', icon: 'ClipboardList' },
      { label: 'Project Assessments', path: '/projects', icon: 'Briefcase' },
      { label: 'Rubrics', path: '/rubrics', icon: 'SlidersHorizontal' },
      { label: 'Evaluation Queue', path: '/evaluations', icon: 'CheckCircle2', badgeKey: 'pendingEvaluations' },
    ],
  },
  {
    id: 'results',
    label: 'RESULTS & GRADEBOOK',
    items: [
      { label: 'Results Processing', path: '/results', icon: 'Award' },
      { label: 'Course Gradebook', path: '/gradebook', icon: 'Table2' },
      { label: 'Rank Lists', path: '/rankings', icon: 'Trophy' },
      { label: 'Competencies', path: '/competencies', icon: 'Target' },
    ],
  },
  {
    id: 'learners',
    label: 'LEARNER MANAGEMENT',
    items: [
      { label: 'Learner Directory', path: '/learners', icon: 'GraduationCap' },
      { label: 'Discussions & Doubts', path: '/discussions', icon: 'MessageSquare' },
      { label: 'Announcements', path: '/announcements', icon: 'Megaphone' },
      { label: 'Support Tickets', path: '/support', icon: 'LifeBuoy', badgeKey: 'openTickets' },
    ],
  },
  {
    id: 'certification',
    label: 'CERTIFICATION',
    items: [
      { label: 'Certificates', path: '/certificates', icon: 'BadgeCheck' },
      { label: 'Certificate Lookup', path: '/certificate-lookup', icon: 'QrCode' },
    ],
  },
  {
    id: 'analytics',
    label: 'ANALYTICS & REPORTS',
    items: [
      { label: 'Learning Analytics', path: '/analytics', icon: 'BarChart3' },
      { label: 'Question Analytics', path: '/analytics/questions', icon: 'LineChart' },
      { label: 'Reports Center', path: '/reports', icon: 'FileBarChart2' },
    ],
  },
  {
    id: 'portals',
    label: 'ROLE PORTALS',
    items: [
      { label: 'Learner Portal', path: '/portal/learner', icon: 'Compass' },
      { label: 'Instructor Portal', path: '/portal/instructor', icon: 'Presentation' },
      { label: 'Evaluator Portal', path: '/portal/evaluator', icon: 'FileCheck2' },
      { label: 'Parent / Guardian', path: '/portal/parent', icon: 'Users' },
    ],
  },
  {
    id: 'settings',
    label: 'SETTINGS',
    items: [
      { label: 'System Settings', path: '/settings', icon: 'Settings' },
    ],
  },
];

export const LEARNER_NAVIGATION: NavGroup[] = [
  {
    id: 'learner',
    label: 'MY LEARNING',
    items: [
      { label: 'My Dashboard', path: '/portal/learner', icon: 'LayoutDashboard' },
      { label: 'My Courses', path: '/courses', icon: 'BookOpen' },
      { label: 'Learning Paths', path: '/learning-paths', icon: 'Route' },
      { label: 'Calendar', path: '/calendar', icon: 'Calendar' },
      { label: 'Assignments', path: '/assignments', icon: 'ClipboardList' },
      { label: 'Examinations', path: '/examinations', icon: 'FileSpreadsheet' },
      { label: 'Results', path: '/results', icon: 'Award' },
      { label: 'Discussions', path: '/discussions', icon: 'MessageSquare' },
      { label: 'Certificates', path: '/certificates', icon: 'BadgeCheck' },
      { label: 'Support', path: '/support', icon: 'LifeBuoy' },
    ],
  },
];
