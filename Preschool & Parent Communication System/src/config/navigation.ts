export interface NavItem {
  label: string;
  to: string;
  badge?: string;
}

export interface NavSection {
  id: string;
  title: string;
  items: NavItem[];
}

export const SIDEBAR_NAV_SECTIONS: NavSection[] = [
  {
    id: 'overview',
    title: 'Overview',
    items: [
      { label: 'Dashboard', to: '/dashboard' },
      { label: "Today's Children", to: '/attendance/register' },
      { label: 'Daily Schedule', to: '/classrooms/routines' },
      { label: 'Calendar', to: '/events' },
      { label: 'Tasks & Approvals', to: '/approvals' },
    ],
  },
  {
    id: 'portals',
    title: 'Role Workspaces',
    items: [
      { label: 'Parent Portal', to: '/portal/parent' },
      { label: 'Teacher Workspace', to: '/portal/teacher' },
      { label: 'Reception Desk', to: '/portal/reception' },
      { label: 'Director Overview', to: '/portal/director' },
    ],
  },
  {
    id: 'admissions',
    title: 'Admissions',
    items: [
      { label: 'Enquiries', to: '/admissions/enquiries' },
      { label: 'Counselling & Visits', to: '/admissions/visits' },
      { label: 'Applications', to: '/admissions/applications' },
      { label: 'Waiting List', to: '/admissions/waiting-list' },
    ],
  },
  {
    id: 'children',
    title: 'Child Management',
    items: [
      { label: 'Child Directory', to: '/children' },
      { label: 'New Admission', to: '/children/new' },
      { label: 'Parents & Guardians', to: '/guardians' },
      { label: 'Pickup Authorizations', to: '/pickup-authorizations' },
      { label: 'Consent Records', to: '/consents' },
    ],
  },
  {
    id: 'attendance',
    title: 'Attendance & Handover',
    items: [
      { label: 'Daily Check-in', to: '/attendance/check-in' },
      { label: 'Daily Check-out', to: '/attendance/check-out' },
      { label: 'Attendance Register', to: '/attendance/register' },
    ],
  },
  {
    id: 'classrooms',
    title: 'Classrooms',
    items: [
      { label: 'Programs & Classrooms', to: '/classrooms' },
      { label: 'Daily Routines', to: '/classrooms/routines' },
    ],
  },
  {
    id: 'daily_care',
    title: 'Daily Care',
    items: [
      { label: 'Care Timeline', to: '/daily-care' },
      { label: 'Meals & Snacks', to: '/daily-care/meals' },
      { label: 'Nap Records', to: '/daily-care/naps' },
      { label: 'Hygiene & Mood', to: '/daily-care/hygiene' },
      { label: 'Daily Child Reports', to: '/daily-reports' },
    ],
  },
  {
    id: 'learning',
    title: 'Early Learning',
    items: [
      { label: 'Curriculum & Themes', to: '/learning/curriculum' },
      { label: 'Activity Plans', to: '/learning/activities' },
    ],
  },
  {
    id: 'development',
    title: 'Child Development',
    items: [
      { label: 'Observations', to: '/development/observations' },
      { label: 'Learning Portfolios', to: '/development/portfolios' },
      { label: 'Progress Reports', to: '/development/reports' },
      { label: 'Parent Meetings', to: '/development/meetings' },
    ],
  },
  {
    id: 'wellness',
    title: 'Wellness & Safeguarding',
    items: [
      { label: 'Wellness & Allergies', to: '/wellness' },
      { label: 'Incident Reports', to: '/incidents' },
      { label: 'Safeguarding (Restricted)', to: '/safeguarding' },
    ],
  },
  {
    id: 'communication',
    title: 'Parent Communication',
    items: [
      { label: 'Parent Messages', to: '/communications/messages' },
      { label: 'Announcements', to: '/communications/announcements' },
      { label: 'Media Albums', to: '/communications/media' },
      { label: 'Parent Requests', to: '/parent-requests' },
    ],
  },
  {
    id: 'daycare',
    title: 'Daycare',
    items: [
      { label: 'Daycare Enrollments', to: '/daycare' },
      { label: 'Extended Care Billing', to: '/daycare/billing' },
    ],
  },
  {
    id: 'finance',
    title: 'Fees & Billing',
    items: [
      { label: 'Finance Dashboard', to: '/finance' },
      { label: 'Fee Collection', to: '/finance/collections' },
      { label: 'Invoices & Receipts', to: '/finance/receipts' },
      { label: 'Expenses & Cashbook', to: '/finance/expenses' },
    ],
  },
  {
    id: 'staff',
    title: 'Staff Management',
    items: [
      { label: 'Staff Directory', to: '/staff' },
      { label: 'Attendance & Shifts', to: '/staff/shifts' },
      { label: 'Payroll', to: '/payroll' },
    ],
  },
  {
    id: 'meals',
    title: 'Meals & Kitchen',
    items: [
      { label: 'Weekly Menu', to: '/meals/menu' },
    ],
  },
  {
    id: 'transport',
    title: 'Transport',
    items: [
      { label: 'Routes & Handover', to: '/transport' },
    ],
  },
  {
    id: 'events',
    title: 'Events & Birthdays',
    items: [
      { label: 'Events & Calendar', to: '/events' },
    ],
  },
  {
    id: 'operations',
    title: 'Centre Operations',
    items: [
      { label: 'Inventory & Toys', to: '/inventory' },
      { label: 'Cleaning & Maintenance', to: '/maintenance' },
      { label: 'Visitor Register', to: '/visitors' },
    ],
  },
  {
    id: 'reports',
    title: 'Reports',
    items: [
      { label: 'Reports Hub', to: '/reports' },
    ],
  },
  {
    id: 'settings',
    title: 'Settings',
    items: [
      { label: 'System Settings', to: '/settings' },
    ],
  },
];
