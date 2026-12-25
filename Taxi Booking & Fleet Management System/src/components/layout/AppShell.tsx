import { useMemo, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  Sun,
  Moon,
  Plus,
  Building2,
  Shield,
  X,
  Radio,
} from 'lucide-react';
import { NAV_GROUPS, ROUTE_LABELS } from '@/config/navigation';
import { ROLE_DEFINITIONS, ROLE_MAP } from '@/config/roles';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { cn } from '@/utils/cn';
import {
  BrandLogo,
  DemoEnvironmentNotice,
  PoweredByPoeage,
} from '@/components/branding/BrandLogo';
import { GlobalSearch } from './GlobalSearch';

export function AppShell({ children }: { children: ReactNode }) {
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileNavOpen,
    setMobileNavOpen,
    selectedBranchId,
    setSelectedBranchId,
    activeRoleId,
    setActiveRoleId,
    activeUserName,
    setGlobalSearchOpen,
  } = useAppStore();

  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const counts = useLiveQuery(async () => {
    const [pendingAssignments, activeTrips, unreadNotifications, openTickets, pendingEnquiries] =
      await Promise.all([
        db.bookings.where('status').equals('Pending Assignment').count(),
        db.bookings.where('status').equals('Trip Started').count(),
        db.notifications.filter((n) => !n.read && !n.dismissed).count(),
        db.supportTickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').count(),
        db.enquiries.filter((e) => e.status === 'New' || e.status === 'Awaiting Confirmation').count(),
      ]);
    return { pendingAssignments, activeTrips, unreadNotifications, openTickets, pendingEnquiries };
  }, []);

  const activeRole = ROLE_MAP[activeRoleId];
  const visibleGroups = useMemo(() => {
    if (!activeRole || (activeRole.allowedModules as string[]).includes('*')) return NAV_GROUPS;
    const allowed = new Set(activeRole.allowedModules as string[]);
    return NAV_GROUPS.filter((g) => allowed.has(g.key));
  }, [activeRole]);

  const currentLabel = useMemo(() => {
    if (ROUTE_LABELS[location.pathname]) return ROUTE_LABELS[location.pathname];
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts[0] === 'bookings' && parts[1] && parts[1] !== 'new') return 'Booking Details';
    return parts.map((p) => p.replace(/-/g, ' ')).join(' / ') || 'Dashboard';
  }, [location.pathname]);

  const renderSidebarContent = (isMobile = false) => {
    const collapsed = isMobile ? false : sidebarCollapsed;
    return (
      <div className="flex h-full flex-col bg-[var(--sidebar-bg)] text-[var(--sidebar-text)]">
        {/* Brand Header */}
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-[var(--sidebar-border)] px-3.5',
            collapsed ? 'justify-center' : 'justify-between'
          )}
        >
          <BrandLogo compact={collapsed} />
          {isMobile && (
            <button
              onClick={() => setMobileNavOpen(false)}
              className="rounded-md p-1 text-[#A9B7C8] hover:bg-[var(--sidebar-active)] hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation groups */}
        <nav className="sidebar-scroll flex-1 overflow-y-auto px-2 py-3 space-y-4">
          {visibleGroups.map((group) => (
            <div key={group.key}>
              {!collapsed && (
                <p className="px-2.5 pb-1.5 text-[10px] font-semibold tracking-wider text-[var(--sidebar-muted)] uppercase">
                  {group.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const badgeCount = item.badgeKey ? counts?.[item.badgeKey] ?? 0 : 0;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/bookings' || item.to === '/dashboard'}
                        onClick={() => isMobile && setMobileNavOpen(false)}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-[12.5px] font-medium transition-colors',
                            collapsed && 'justify-center px-0',
                            isActive
                              ? 'bg-[var(--sidebar-active)] text-white shadow-sm border-l-2 border-[#F4B740]'
                              : 'text-[#CBD5E1] hover:bg-white/5 hover:text-white'
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!collapsed && (
                          <>
                            <span className="truncate flex-1">{item.label}</span>
                            {badgeCount > 0 && (
                              <span className="inline-flex h-4 min-w-[18px] items-center justify-center rounded-full bg-[#D97706] px-1 text-[10px] font-bold text-white tabular-nums">
                                {badgeCount > 99 ? '99+' : badgeCount}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="shrink-0 border-t border-[var(--sidebar-border)] px-3 py-2.5 text-center">
          {!collapsed ? (
            <PoweredByPoeage light />
          ) : (
            <span className="text-[10px] font-bold text-[#F4B740]">L1</span>
          )}
        </div>
      </div>
    );
  };

  const quickItems = [
    { label: 'New Booking', to: '/bookings/new' },
    { label: 'Create Fare Estimate', to: '/fare-calculator' },
    { label: 'Assign Trip (Dispatch)', to: '/dispatch' },
    { label: 'Register Customer', to: '/customers' },
    { label: 'Add Driver', to: '/drivers' },
    { label: 'Add Vehicle', to: '/vehicles' },
    { label: 'Record Trip Expense', to: '/expenses' },
    { label: 'Create Invoice', to: '/invoices' },
    { label: 'Record Payment', to: '/payments' },
    { label: 'Add Maintenance Request', to: '/maintenance' },
  ];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden lg:block shrink-0 border-r border-[var(--sidebar-border)] transition-all duration-200',
          sidebarCollapsed ? 'w-[72px]' : 'w-[250px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 w-[265px] max-w-[85vw] h-full shadow-xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        <DemoEnvironmentNotice />

        {/* Header */}
        <header className="no-print flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3 sm:px-5 shadow-sm">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden rounded-md p-2 text-foreground hover:bg-muted"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              onClick={toggleSidebar}
              className="hidden lg:inline-flex rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
            </button>

            <div className="hidden sm:flex items-center gap-1.5 text-[12.5px] min-w-0">
              <span className="text-muted-foreground">Poeage Fleet</span>
              <span className="text-muted-foreground">/</span>
              <span className="font-semibold text-foreground truncate capitalize">{currentLabel}</span>
            </div>

            <button
              onClick={() => setGlobalSearchOpen(true)}
              className="hidden md:flex items-center gap-2 h-8 w-52 xl:w-64 rounded-[7px] border border-input bg-muted/40 px-2.5 text-[12px] text-muted-foreground hover:bg-muted transition-colors"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="flex-1 text-left truncate">Search records...</span>
              <kbd className="rounded border border-border bg-card px-1 text-[10px]">Ctrl K</kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setGlobalSearchOpen(true)}
              className="md:hidden rounded-md p-2 text-foreground hover:bg-muted"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Dispatch Live Indicator */}
            <div className="hidden xl:flex items-center gap-1.5 rounded-full bg-[#E6F4EE] dark:bg-[#132E24] px-2.5 py-1 text-[11px] font-medium text-[#16835D] dark:text-[#58C995]">
              <Radio className="h-3 w-3" />
              <span>{format(new Date(), 'dd MMM yyyy')}</span>
            </div>

            {/* Branch selector */}
            <div className="hidden sm:flex items-center gap-1 rounded-[7px] border border-input bg-background px-2 h-8">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                aria-label="Selected branch"
                className="bg-transparent text-[12px] font-medium text-foreground focus:outline-none max-w-[125px]"
              >
                <option value="all">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Role switcher */}
            <div className="hidden lg:flex items-center gap-1 rounded-[7px] border border-input bg-background px-2 h-8">
              <Shield className="h-3.5 w-3.5 text-primary shrink-0" />
              <select
                value={activeRoleId}
                onChange={(e) => setActiveRoleId(e.target.value as any)}
                aria-label="Demonstration role"
                title="Demonstration role switcher (frontend only)"
                className="bg-transparent text-[12px] font-medium text-foreground focus:outline-none max-w-[140px]"
              >
                {ROLE_DEFINITIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick create */}
            <div className="relative">
              <button
                onClick={() => setQuickCreateOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-[7px] bg-primary px-2.5 text-[12px] font-semibold text-primary-foreground hover:bg-[#B45309] transition-colors"
                aria-label="Quick create"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Create</span>
              </button>
              {quickCreateOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setQuickCreateOpen(false)} />
                  <div className="absolute right-0 mt-1.5 z-40 w-56 rounded-lg border border-border bg-card shadow-elevated py-1">
                    {quickItems.map((qi) => (
                      <button
                        key={qi.label}
                        onClick={() => {
                          navigate(qi.to);
                          setQuickCreateOpen(false);
                        }}
                        className="flex w-full items-center px-3 py-1.5 text-[12.5px] text-foreground hover:bg-muted text-left"
                      >
                        {qi.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Notifications */}
            <button
              onClick={() => navigate('/notifications')}
              className="relative rounded-md p-2 text-foreground hover:bg-muted"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {(counts?.unreadNotifications ?? 0) > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#C63D4C]" />
              )}
            </button>

            {/* Theme toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="rounded-md p-2 text-foreground hover:bg-muted"
              aria-label="Toggle theme"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-[#F4B740]" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Active demo avatar */}
            <div
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-secondary-foreground text-[11px] font-bold shrink-0"
              title={`${activeUserName} (${activeRole?.name} — Demo)`}
            >
              KR
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6">
          <div className="mx-auto max-w-[1600px]">{children}</div>
        </main>
      </div>

      <GlobalSearch />
    </div>
  );
}
