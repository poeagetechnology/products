import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  Building2,
  Calendar,
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Search,
  ShieldAlert,
  Sun,
  UserCheck,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { useUIStore } from '@/stores/uiStore';
import { ROLE_LABELS, type RoleCode } from '@/types/permissions';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/FormControls';
import { formatDateDisplay } from '@/utils/format';

const ROUTE_TITLES: Record<string, string> = {
  '': 'Dashboard',
  operations: 'Hospital Operations',
  patients: 'Patients',
  new: 'New Record',
  appointments: 'Appointments',
  opd: 'OPD Management',
  emergency: 'Emergency Department',
  admissions: 'IPD & Admissions',
  beds: 'Ward & Bed Management',
  nursing: 'Nursing Records',
  discharge: 'Discharge Management',
  doctors: 'Doctors & Consultants',
  departments: 'Departments',
  'medical-records': 'Electronic Medical Records',
  prescriptions: 'Prescriptions',
  theatre: 'Operation Theatre',
  referrals: 'Referrals',
  laboratory: 'Laboratory',
  radiology: 'Radiology & Imaging',
  pharmacy: 'Pharmacy',
  inventory: 'Inventory',
  suppliers: 'Suppliers',
  procurement: 'Purchase Orders',
  billing: 'Billing & Invoices',
  payments: 'Payments & Receipts',
  insurance: 'Insurance & TPA',
  expenses: 'Expenses',
  'cash-counter': 'Cash Counter',
  employees: 'Staff Management',
  attendance: 'Attendance',
  leave: 'Leave Management',
  payroll: 'Payroll',
  assets: 'Equipment & Assets',
  ambulance: 'Ambulance',
  housekeeping: 'Housekeeping',
  feedback: 'Feedback & Help Desk',
  reports: 'Reports & Analytics',
  notifications: 'Notifications',
  activity: 'Activity History',
  settings: 'Settings',
  help: 'Help & User Guide',
  about: 'About Software',
};

export const TopHeader: React.FC = () => {
  const { branches, selectedBranchId, activeRole, actor, can, settings } = useAppContext();
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const setMobileNavOpen = useUIStore((s) => s.setMobileNavOpen);
  const setSelectedBranchId = useUIStore((s) => s.setSelectedBranchId);
  const setActiveRole = useUIStore((s) => s.setActiveRole);
  const setGlobalSearchOpen = useUIStore((s) => s.setGlobalSearchOpen);

  const location = useLocation();
  const navigate = useNavigate();

  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const users = useLiveQuery(() => db.users.toArray(), [], []);
  const notifications = useLiveQuery(
    () => db.notifications.filter((n) => !n.dismissed).reverse().toArray(),
    [],
    []
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const segments = location.pathname.split('/').filter(Boolean);
  const quickActions = [
    { label: 'Register Patient', path: '/patients/new', mod: 'patients' as const },
    { label: 'Create Appointment', path: '/appointments?action=new', mod: 'appointments' as const },
    { label: 'Create Admission', path: '/admissions/new', mod: 'admissions' as const },
    { label: 'Create Invoice', path: '/billing?action=new', mod: 'billing' as const },
    { label: 'Record Payment', path: '/payments?action=new', mod: 'payments' as const },
    { label: 'Create Lab Request', path: '/laboratory?action=new', mod: 'laboratory' as const },
    { label: 'Add Purchase Order', path: '/procurement?action=new', mod: 'procurement' as const },
  ].filter((q) => can(q.mod, 'create'));

  const handleRoleChange = (role: RoleCode) => {
    const matchedUser = users.find((u) => u.role === role);
    setActiveRole(role, matchedUser?.displayName ?? ROLE_LABELS[role]);
  };

  return (
    <header className="shrink-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 md:px-5 backdrop-blur-sm no-print">
      <div className="flex items-center gap-2 min-w-0">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open mobile menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="hidden lg:inline-flex"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground min-w-0">
          <Link to="/" className="hover:text-foreground font-medium">
            Poeage ERP
          </Link>
          {segments.length === 0 ? (
            <>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-foreground">Dashboard</span>
            </>
          ) : (
            segments.map((seg, i) => {
              const path = `/${segments.slice(0, i + 1).join('/')}`;
              const label = ROUTE_TITLES[seg] ?? (seg.length > 14 ? 'Details' : seg);
              const isLast = i === segments.length - 1;
              return (
                <React.Fragment key={path}>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  {isLast ? (
                    <span className="font-semibold text-foreground truncate">{label}</span>
                  ) : (
                    <Link to={path} className="hover:text-foreground truncate">
                      {label}
                    </Link>
                  )}
                </React.Fragment>
              );
            })
          )}
        </nav>
      </div>

      <div className="flex items-center gap-1.5 md:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => setGlobalSearchOpen(true)}
          className="flex h-9 items-center gap-2 rounded-[7px] border border-border bg-surface/60 px-2.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Open global search"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Search records...</span>
          <kbd className="hidden xl:inline rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-mono">
            Ctrl+K
          </kbd>
        </button>

        <div className="hidden xl:flex items-center gap-1.5 text-xs text-muted-foreground px-1.5 tabular-nums">
          <Calendar className="h-3.5 w-3.5" />
          <span>{formatDateDisplay(new Date(), settings.regional.dateFormat)}</span>
        </div>

        <div className="hidden md:flex items-center gap-1">
          <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
          <Select
            aria-label="Selected Hospital Branch"
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            className="h-8 w-[150px] text-xs"
          >
            <option value="all">All Branches (3)</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="relative">
          <Button
            size="sm"
            onClick={() => setQuickOpen((v) => !v)}
            aria-expanded={quickOpen}
            className="h-8 px-2.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Quick Create</span>
          </Button>
          {quickOpen && (
            <div className="absolute right-0 top-10 z-40 w-52 rounded-lg border border-border bg-card p-1.5 shadow-xl">
              {quickActions.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-muted-foreground">
                  No create permissions for active role.
                </p>
              ) : (
                quickActions.map((qa) => (
                  <button
                    key={qa.path}
                    type="button"
                    onClick={() => {
                      setQuickOpen(false);
                      navigate(qa.path);
                    }}
                    className="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-foreground hover:bg-surface"
                  >
                    {qa.label}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            className="relative h-8 w-8"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </Button>
          {notifOpen && (
            <div className="absolute right-0 top-10 z-40 w-80 rounded-lg border border-border bg-card p-2.5 shadow-xl">
              <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                <span className="text-xs font-semibold text-foreground">
                  Notifications ({unreadCount} unread)
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const unread = notifications.filter((n) => !n.read);
                    await Promise.all(
                      unread.map((n) => db.notifications.update(n.id, { read: true }))
                    );
                  }}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Mark all read
                </button>
              </div>
              <div className="max-h-64 overflow-y-auto space-y-1.5">
                {notifications.slice(0, 6).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={async () => {
                      await db.notifications.update(n.id, { read: true });
                      setNotifOpen(false);
                      navigate(n.route);
                    }}
                    className={`w-full rounded-md border p-2 text-left text-xs transition-colors ${
                      n.read ? 'border-border/50 bg-card' : 'border-primary/30 bg-primary/5'
                    }`}
                  >
                    <p className="font-semibold text-foreground">{n.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{n.message}</p>
                  </button>
                ))}
                {notifications.length === 0 && (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    No active alerts.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  navigate('/notifications');
                }}
                className="mt-2 block w-full rounded-md bg-surface py-1.5 text-center text-xs font-medium text-foreground hover:opacity-85"
              >
                Open Notification Centre
              </button>
            </div>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={toggleTheme}
          aria-label="Toggle light or dark theme"
          title="Switch Light/Dark Theme"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <div
          className="hidden sm:flex items-center gap-1 rounded-[7px] border border-border bg-surface/60 px-1.5 py-0.5"
          title="Simulated frontend role switching — not production security"
        >
          <UserCheck className="h-3.5 w-3.5 text-primary shrink-0" />
          <Select
            aria-label="Active Demo Role"
            value={activeRole}
            onChange={(e) => handleRoleChange(e.target.value as RoleCode)}
            className="h-7 w-[148px] border-0 bg-transparent px-1 text-xs font-medium focus-visible:ring-0"
          >
            {(Object.keys(ROLE_LABELS) as RoleCode[]).map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </Select>
        </div>

        <button
          type="button"
          onClick={() => navigate('/about')}
          className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-surface"
          title={`Signed in as ${actor.name} (Simulated Demo Session)`}
        >
          <ShieldAlert className="h-3.5 w-3.5 text-primary" />
          <span className="max-w-[110px] truncate">{actor.name}</span>
        </button>
      </div>
    </header>
  );
};
