import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  Building2,
  CheckSquare,
  ChevronDown,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { db } from '@/database/db';
import { NAV_GROUPS, QUICK_CREATE_ITEMS, ROUTE_TITLES } from '@/config/navigation';
import { BRANDING } from '@/config/branding';
import { USER_ROLES, type UserRole } from '@/config/constants';
import { useAppStore } from '@/stores/useAppStore';
import {
  BrandLogo,
  DemoEnvironmentNotice,
  PoweredByPoeage,
} from '@/components/branding/BrandLogo';
import { GlobalSearch } from '@/components/layout/GlobalSearch';
import { logActivity } from '@/domain/services/activityService';
import { cn } from '@/utils/cn';
import { format } from 'date-fns';
import { toast } from 'sonner';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    toggleTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileNavOpen,
    setMobileNavOpen,
    selectedBranchId,
    setSelectedBranchId,
    activeRole,
    setActiveRole,
    activeUserName,
    setSearchOpen,
  } = useAppStore();

  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);

  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const notifications = useLiveQuery(
    () => db.notifications.filter((n) => !n.isDismissed).toArray(),
    [],
  ) || [];
  const pendingTasksCount = useLiveQuery(
    () => db.tasks.where('status').anyOf('Pending', 'In Progress').count(),
    [],
  ) ?? 0;

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const pageTitle = ROUTE_TITLES[location.pathname] || 'Poeage Travel CRM';

  const renderSidebarContent = (collapsed: boolean, onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-sidebar text-slate-200">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-header shrink-0 items-center border-b border-white/10 px-3',
          collapsed ? 'justify-center' : 'justify-between gap-2 px-4',
        )}
      >
        <Link
          to="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0"
        >
          <BrandLogo compact={collapsed} onDark />
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-heading text-[13px] font-bold leading-tight text-white truncate">
                {BRANDING.shortProductName}
              </div>
              <div className="text-[10px] text-sky-200/80 truncate">
                Tour Operations
              </div>
            </div>
          )}
        </Link>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded p-1 text-slate-300 hover:bg-white/10 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </div>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                          collapsed && 'justify-center px-2',
                          isActive
                            ? 'bg-sidebar-active text-white shadow-sm'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white',
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-white/10 p-3">
        {!collapsed ? (
          <PoweredByPoeage onDark className="text-center" />
        ) : (
          <div className="text-center text-[10px] font-bold text-sky-300">LO</div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 transition-all duration-200 border-r border-slate-800/40',
          sidebarCollapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex lg:hidden bg-slate-950/60"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-[268px] max-w-[85vw] h-full shadow-elevated"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent(false, () => setMobileNavOpen(false))}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col transition-all duration-200',
          sidebarCollapsed ? 'lg:pl-sidebar-collapsed' : 'lg:pl-sidebar',
        )}
      >
        {/* Top Header */}
        <header className="no-print sticky top-0 z-20 flex h-header items-center justify-between gap-2 border-b border-border bg-surface px-3 sm:px-5 shadow-sm">
          {/* Left: Toggle + Breadcrumb */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-surface-secondary lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              className="hidden lg:inline-flex rounded-lg p-2 text-muted-foreground hover:bg-surface-secondary"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-subtle-foreground">
                <Link to="/dashboard" className="hover:text-primary">
                  Poeage Travel CRM
                </Link>
                <span>/</span>
                <span className="truncate text-foreground font-medium">{pageTitle}</span>
              </div>
              <div className="sm:hidden font-heading text-sm font-semibold truncate">
                {pageTitle}
              </div>
            </div>
          </div>

          {/* Center-Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 items-center gap-2 rounded-btn border border-border bg-surface-secondary/50 px-2.5 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground"
              aria-label="Global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search...</span>
              <kbd className="hidden xl:inline rounded border border-border bg-surface px-1.5 py-0.5 text-[10px]">
                Ctrl+K
              </kbd>
            </button>

            {/* Branch Selector */}
            <div className="hidden md:flex items-center gap-1 rounded-btn border border-border bg-surface px-2 h-9">
              <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="bg-transparent text-xs font-medium text-foreground focus:outline-none max-w-[140px]"
                aria-label="Select branch"
              >
                <option value="all">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Today's Date */}
            <div className="hidden xl:block text-[11px] font-medium text-muted-foreground px-1 tabular-nums">
              {format(new Date(), 'dd MMM yyyy')}
            </div>

            {/* Quick Create */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setQuickMenuOpen((v) => !v);
                  setNotifOpen(false);
                  setRoleOpen(false);
                }}
                className="inline-flex h-9 items-center gap-1 rounded-btn bg-accent px-2.5 sm:px-3 text-xs font-semibold text-white hover:opacity-90"
                aria-label="Quick create"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Create</span>
              </button>
              {quickMenuOpen && (
                <div className="absolute right-0 top-11 z-40 w-56 rounded-card border border-border bg-surface p-1.5 shadow-elevated">
                  {QUICK_CREATE_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          navigate(item.path);
                          setQuickMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground hover:bg-surface-secondary"
                      >
                        <Icon className="h-3.5 w-3.5 text-primary" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Task Indicator */}
            <Link
              to="/tasks"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-btn border border-border hover:bg-surface-secondary"
              aria-label="My Tasks"
              title="My Tasks"
            >
              <CheckSquare className="h-4 w-4 text-muted-foreground" />
              {pendingTasksCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white tabular-nums">
                  {pendingTasksCount > 99 ? '99+' : pendingTasksCount}
                </span>
              )}
            </Link>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setQuickMenuOpen(false);
                  setRoleOpen(false);
                }}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-btn border border-border hover:bg-surface-secondary"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4 text-muted-foreground" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-11 z-40 w-80 max-w-[90vw] rounded-card border border-border bg-surface shadow-elevated overflow-hidden">
                  <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
                    <span className="text-xs font-semibold">Notifications ({unreadCount})</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await db.notifications.toCollection().modify({ isRead: true });
                        toast.success('All notifications marked read');
                      }}
                      className="text-[11px] text-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-border">
                    {notifications.slice(0, 6).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={async () => {
                          await db.notifications.update(n.id, { isRead: true });
                          if (n.link) navigate(n.link);
                          setNotifOpen(false);
                        }}
                        className={cn(
                          'w-full px-3.5 py-2.5 text-left hover:bg-surface-secondary/60',
                          !n.isRead && 'bg-primary/5',
                        )}
                      >
                        <div className="text-xs font-semibold text-foreground">{n.title}</div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">{n.message}</div>
                      </button>
                    ))}
                  </div>
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block border-t border-border bg-surface-secondary/40 py-2 text-center text-[11px] font-medium text-primary hover:underline"
                  >
                    View Notification Centre
                  </Link>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-border hover:bg-surface-secondary"
              aria-label="Toggle theme"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-warning" />
              ) : (
                <Moon className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {/* Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setRoleOpen((v) => !v);
                  setQuickMenuOpen(false);
                  setNotifOpen(false);
                }}
                className="flex h-9 items-center gap-1.5 rounded-btn border border-border bg-surface px-2.5 text-xs hover:bg-surface-secondary"
                aria-label="Switch demonstration role"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white shrink-0">
                  {activeUserName
                    .split(' ')
                    .map((s) => s[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div className="hidden lg:block text-left leading-tight">
                  <div className="text-[11px] font-semibold text-foreground truncate max-w-[110px]">
                    {activeUserName}
                  </div>
                  <div className="text-[10px] text-primary truncate max-w-[110px]">
                    {activeRole}
                  </div>
                </div>
                <ChevronDown className="h-3 w-3 text-subtle-foreground hidden sm:block" />
              </button>
              {roleOpen && (
                <div className="absolute right-0 top-11 z-40 w-64 rounded-card border border-border bg-surface p-2 shadow-elevated">
                  <div className="flex items-center gap-1.5 px-2 pb-1.5 text-[10px] font-semibold uppercase text-subtle-foreground border-b border-border mb-1.5">
                    <Shield className="h-3 w-3 text-primary" />
                    Demo Role Switcher
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-0.5">
                    {USER_ROLES.map((r: UserRole) => (
                      <button
                        key={r}
                        type="button"
                        onClick={async () => {
                          setActiveRole(r);
                          setRoleOpen(false);
                          await logActivity({
                            module: 'System',
                            action: 'Role Switched',
                            relatedRef: r,
                            description: `Demonstration session switched to role: ${r}.`,
                          });
                          toast.success(`Active demo role: ${r}`);
                        }}
                        className={cn(
                          'w-full rounded-md px-2.5 py-1.5 text-left text-xs transition-colors',
                          activeRole === r
                            ? 'bg-primary text-white font-medium'
                            : 'text-foreground hover:bg-surface-secondary',
                        )}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1.5 border-t border-border pt-1.5 px-2 text-[10px] text-subtle-foreground">
                    Frontend role simulation only — not production security.
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Discreet Demo Notice */}
        <DemoEnvironmentNotice />

        {/* Page Content */}
        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 min-w-0 max-w-[1680px] w-full mx-auto">
          {children}
        </main>
      </div>

      <GlobalSearch />
    </div>
  );
};
