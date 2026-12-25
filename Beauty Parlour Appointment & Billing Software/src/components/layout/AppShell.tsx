import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { NAV_GROUPS, MOBILE_SHORTCUTS } from '@/config/navigation';
import { ROLE_LIST, ROLES, canAccessModule } from '@/config/roles';
import { useAppStore } from '@/stores/appStore';
import { BrandLogo, PoweredByFooter } from '@/components/ui/BrandLogo';
import { cn } from '@/utils/cn';
import { format } from 'date-fns';
import { CommandSearch } from './CommandSearch';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const {
    selectedBranchId,
    setSelectedBranchId,
    activeRoleId,
    setActiveRoleId,
    activeUserName,
    sidebarCollapsed,
    toggleSidebar,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    theme,
    toggleTheme,
    tableDensity,
    setCommandSearchOpen,
  } = useAppStore();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    appointments: true,
    customers: true,
    services: true,
    billing: true,
  });
  const [quickOpen, setQuickOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const unreadCount = useLiveQuery(() => db.notifications.filter((n) => !n.read).count(), []) ?? 0;
  const walkInCount = useLiveQuery(() => db.walkInQueue.where('status').equals('Waiting').count(), []) ?? 0;
  const reqCount = useLiveQuery(() => db.appointments.where('status').equals('Requested').count(), []) ?? 0;
  const lowStockCount = useLiveQuery(() => db.products.where('status').anyOf(['Low Stock', 'Out of Stock']).count(), []) ?? 0;

  const badgeCounts: Record<string, number> = {
    unreadNotifications: unreadCount,
    walkIns: walkInCount,
    requests: reqCount,
    lowStock: lowStockCount,
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setCommandSearchOpen]);

  const currentRole = ROLES[activeRoleId];
  const currentBranchName =
    selectedBranchId === 'all'
      ? 'All Branches'
      : branches.find((b) => b.id === selectedBranchId)?.city ?? 'Branch';

  const currentPath = window.location.pathname;
  const visibleGroups = NAV_GROUPS.filter((g) => canAccessModule(activeRoleId, g.moduleKey));

  const quickActions = [
    { label: 'New Appointment', path: '/appointments/new' },
    { label: 'Add Walk-In', path: '/walk-ins' },
    { label: 'Add Customer', path: '/customers' },
    { label: 'Create Bridal Booking', path: '/bridal-bookings' },
    { label: 'Create Quotation', path: '/bridal-quotations' },
    { label: 'Open POS Billing', path: '/pos' },
    { label: 'Record Payment', path: '/billing/payments' },
    { label: 'Add Product', path: '/inventory' },
    { label: 'Create Purchase Order', path: '/purchase-orders' },
    { label: 'Record Expense', path: '/finance/expenses' },
  ];

  const renderSidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col bg-sidebar text-[#E9DCE6]">
        {/* Brand header */}
        <div className={cn('flex h-16 items-center border-b border-white/10 px-4', collapsed ? 'justify-center px-2' : 'justify-between')}>
          <button
            type="button"
            onClick={() => {
              navigate('/dashboard');
              if (isMobile) setMobileSidebarOpen(false);
            }}
            className="flex items-center gap-2.5 cursor-pointer min-w-0"
          >
            <div className="rounded-lg bg-white/95 p-1 flex items-center justify-center shrink-0">
              <BrandLogo size="sm" />
            </div>
            {!collapsed && (
              <div className="min-w-0 text-left">
                <p className="truncate font-heading text-sm font-bold text-[#FFF1F6]">{BRAND.shortName}</p>
                <p className="truncate text-[10px] text-[#CBBDCC]">Beauty Studio Suite</p>
              </div>
            )}
          </button>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="rounded-lg p-1 text-[#CBBDCC] hover:bg-white/10 cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Branch Selector */}
        {!collapsed && (
          <div className="border-b border-white/10 px-3 py-2.5">
            <label className="text-[10px] uppercase tracking-wider text-[#CBBDCC] font-semibold block mb-1">
              Active Branch
            </label>
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs text-[#FFF1F6] focus:outline-none focus:ring-1 focus:ring-[#E7A7BF]"
            >
              <option value="all" className="text-black">All Branches (5)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id} className="text-black">
                  {b.city} — {b.code}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
          {visibleGroups.map((group) => {
            const isOpen = collapsed || openGroups[group.id] || group.items.some((i) => currentPath === i.path);
            return (
              <div key={group.id} className="mb-1">
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => setOpenGroups((s) => ({ ...s, [group.id]: !s[group.id] }))}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#CBBDCC] hover:text-white cursor-pointer"
                  >
                    <span className="truncate">{group.label}</span>
                    {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                  </button>
                )}
                {isOpen && (
                  <div className="space-y-0.5 mt-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active =
                        currentPath === item.path ||
                        (item.path !== '/dashboard' && currentPath.startsWith(item.path + '/'));
                      const badge = item.badgeKey ? badgeCounts[item.badgeKey] : 0;
                      return (
                        <button
                          key={item.path}
                          type="button"
                          title={collapsed ? item.label : undefined}
                          onClick={() => {
                            navigate(item.path);
                            if (isMobile) setMobileSidebarOpen(false);
                          }}
                          className={cn(
                            'flex w-full items-center rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer',
                            collapsed ? 'justify-center' : 'justify-between',
                            active
                              ? 'bg-sidebar-active text-sidebar-active-text'
                              : 'text-[#DECED9] hover:bg-white/8 hover:text-white',
                          )}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon className="h-4 w-4 shrink-0" />
                            {!collapsed && <span className="truncate">{item.label}</span>}
                          </span>
                          {!collapsed && badge > 0 && (
                            <span className="rounded-full bg-[#A44968] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                              {badge > 99 ? '99+' : badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-white/10 p-3 space-y-2">
          {!collapsed && (
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[#DECED9] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Settings className="h-4 w-4" /> Settings
            </button>
          )}
          <div className={cn('flex items-center', collapsed ? 'justify-center' : 'justify-between')}>
            {!collapsed && <PoweredByFooter light />}
            {!isMobile && (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Toggle sidebar width"
                className="rounded-lg p-1.5 text-[#CBBDCC] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={cn('flex min-h-screen bg-bg text-text', tableDensity === 'compact' && 'density-compact')}>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-200 border-r border-white/10',
          sidebarCollapsed ? 'w-[72px]' : 'w-[256px]',
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10 w-[272px] max-w-[85vw] h-full">{renderSidebarContent(true)}</div>
        </div>
      )}

      {/* Main content area */}
      <div
        className={cn(
          'flex min-h-screen flex-1 flex-col transition-all duration-200',
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[256px]',
        )}
      >
        {/* Top Header */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-border bg-card/95 backdrop-blur-sm px-3 sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="rounded-lg p-2 text-text-secondary hover:bg-surface lg:hidden cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 lg:hidden">
              <BrandLogo size="sm" />
            </div>
            <button
              type="button"
              onClick={() => setCommandSearchOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-border bg-surface/60 px-3 py-1.5 text-xs text-text-muted hover:border-primary/40 hover:text-text cursor-pointer w-40 sm:w-64"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate flex-1 text-left">Search Poeage...</span>
              <kbd className="hidden sm:inline rounded bg-card border border-border px-1.5 py-0.5 text-[10px] font-mono">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden xl:flex items-center gap-2 rounded-lg bg-soft-accent px-2.5 py-1 text-xs font-medium text-primary">
              <span>{currentBranchName}</span>
              <span className="text-border">•</span>
              <span className="text-text-secondary">{format(new Date(), 'dd/MM/yyyy')}</span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/calendar')}
              title="Today's Appointment Calendar"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-text hover:bg-surface cursor-pointer"
            >
              <CalendarDays className="h-3.5 w-3.5 text-primary" />
              <span className="hidden md:inline">Calendar</span>
            </button>

            {/* Quick Create */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setQuickOpen((v) => !v);
                  setRoleOpen(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white dark:text-[#19151C] hover:bg-primary-hover cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Create</span>
              </button>
              {quickOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setQuickOpen(false)} />
                  <div className="absolute right-0 mt-2 z-20 w-56 rounded-xl border border-border bg-card p-1.5 shadow-lg">
                    {quickActions.map((qa) => (
                      <button
                        key={qa.label}
                        type="button"
                        onClick={() => {
                          setQuickOpen(false);
                          navigate(qa.path);
                        }}
                        className="flex w-full items-center rounded-lg px-3 py-2 text-xs font-medium text-text hover:bg-soft-accent hover:text-primary cursor-pointer"
                      >
                        {qa.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              aria-label="Notifications"
              className="relative rounded-lg p-2 text-text-secondary hover:bg-surface hover:text-text cursor-pointer"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light/dark mode"
              className="rounded-lg p-2 text-text-secondary hover:bg-surface hover:text-text cursor-pointer"
            >
              {theme === 'light' ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
            </button>

            {/* Demo Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setRoleOpen((v) => !v);
                  setQuickOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-1 hover:bg-surface cursor-pointer"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-[11px] font-bold text-white">
                  {activeUserName.slice(0, 2).toUpperCase()}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-semibold text-text truncate max-w-[110px]">{activeUserName}</p>
                  <p className="text-[10px] text-primary font-medium">{currentRole.shortName} (Demo)</p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-text-muted hidden md:block" />
              </button>
              {roleOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setRoleOpen(false)} />
                  <div className="absolute right-0 mt-2 z-20 w-72 rounded-xl border border-border bg-card p-2 shadow-lg">
                    <div className="border-b border-border px-2.5 py-2 mb-1">
                      <p className="text-xs font-bold text-text">Switch Demo Role</p>
                      <p className="text-[10px] text-text-muted">Simulated permissions only — not production security.</p>
                    </div>
                    <div className="max-h-72 overflow-y-auto space-y-0.5">
                      {ROLE_LIST.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            setActiveRoleId(r.id);
                            setRoleOpen(false);
                          }}
                          className={cn(
                            'flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer',
                            r.id === activeRoleId ? 'bg-soft-accent text-primary' : 'hover:bg-surface text-text',
                          )}
                        >
                          <span className="text-xs font-semibold">{r.name}</span>
                          <span className="text-[10px] text-text-muted line-clamp-1">{r.description}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Demo Disclosure Banner */}
        <div className="no-print border-b border-border bg-soft-accent/70 px-4 py-1 text-[11px] text-text-secondary flex items-center justify-between gap-2">
          <span className="truncate">{BRAND.demoDisclosure}</span>
          <span className="hidden sm:inline shrink-0"><PoweredByFooter /></span>
        </div>

        {/* Page Content */}
        <main className="flex-1 p-3 sm:p-6 pb-20 lg:pb-8 max-w-[1600px] w-full mx-auto">{children}</main>

        {/* Mobile Bottom Shortcut Bar */}
        <nav className="no-print fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-border bg-card/95 backdrop-blur-sm py-1.5 lg:hidden">
          {MOBILE_SHORTCUTS.map((s) => {
            const Icon = s.icon;
            const active = currentPath === s.path;
            return (
              <button
                key={s.path}
                type="button"
                onClick={() => navigate(s.path)}
                className={cn(
                  'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-medium cursor-pointer',
                  active ? 'text-primary' : 'text-text-muted',
                )}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{s.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <CommandSearch />
    </div>
  );
};
