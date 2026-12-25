import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import * as Icons from 'lucide-react';
import {
  Bell,
  ChevronDown,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '@/config/brand';
import { ADMIN_NAVIGATION, LEARNER_NAVIGATION, type NavGroup } from '@/config/navigation';
import { ROLES, getRoleDefinition } from '@/config/roles';
import { useAppStore } from '@/store/useAppStore';
import { db } from '@/database/db';
import { DeveloperCredit } from '@/components/common/DeveloperCredit';
import { GlobalSearchDialog } from '@/components/common/GlobalSearchDialog';
import { cn } from '@/utils';
import { logActivity } from '@/services/activity.service';

const renderIcon = (name: string, className = 'h-4 w-4 shrink-0') => {
  const Icon = (Icons as any)[name] ?? Icons.Circle;
  return <Icon className={className} />;
};

export const AppLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    activeRole,
    activeUserName,
    activeInstitutionId,
    theme,
    sidebarCollapsed,
    mobileMenuOpen,
    setRole,
    setInstitution,
    setTheme,
    toggleSidebar,
    setMobileMenuOpen,
    setGlobalSearchOpen,
  } = useAppStore();

  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const institutions = useLiveQuery(() => db.institutions.toArray(), []) ?? [];
  const notifications = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().limit(10).toArray(), []) ?? [];
  const pendingApprovals = useLiveQuery(() => db.approvalRequests.where('status').equals('Pending').count(), []) ?? 0;
  const pendingEvaluations = useLiveQuery(() => db.questionEvaluations.where('reviewStatus').equals('Pending').count(), []) ?? 0;
  const openTickets = useLiveQuery(() => db.supportTickets.where('status').equals('Open').count(), []) ?? 0;

  const badgeMap: Record<string, number> = {
    pendingApprovals,
    pendingEvaluations,
    openTickets,
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const roleDef = getRoleDefinition(activeRole);
  const navGroups: NavGroup[] = activeRole === 'learner' ? LEARNER_NAVIGATION : ADMIN_NAVIGATION;

  const handleRoleSwitch = async (nextRole: typeof activeRole) => {
    setRole(nextRole);
    setRoleMenuOpen(false);
    const def = getRoleDefinition(nextRole);
    await logActivity('Session', 'Role Switched', nextRole, `Switched demo session to ${def.label}.`);
    navigate(def.defaultRoute);
  };

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ isRead: true });
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-14 items-center gap-2.5 border-b px-3 shrink-0">
        <img
          src={BRAND_CONFIG.developerLogoUrl}
          alt={BRAND_CONFIG.developerName}
          className="h-8 w-8 rounded object-contain shrink-0 bg-white p-0.5 border"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
        {(!sidebarCollapsed || isMobile) && (
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-foreground truncate leading-tight">
              {BRAND_CONFIG.productShortName}
            </p>
            <p className="text-[10px] text-muted-foreground truncate">LMS &amp; Exam Platform</p>
          </div>
        )}
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1 hover:bg-muted"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Institution selector */}
      {(!sidebarCollapsed || isMobile) && activeRole !== 'learner' && (
        <div className="px-3 py-2 border-b bg-muted/30 shrink-0">
          <select
            value={activeInstitutionId}
            onChange={(e) => setInstitution(e.target.value)}
            aria-label="Select institution"
            className="w-full h-8 rounded-md border bg-background px-2 text-xs font-medium outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Institutions ({institutions.length})</option>
            {institutions.map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.code} — {inst.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-3">
        {navGroups.map((group) => {
          const isCollapsed = collapsedGroups[group.id];
          return (
            <div key={group.id}>
              {(!sidebarCollapsed || isMobile) && (
                <button
                  type="button"
                  onClick={() => setCollapsedGroups((s) => ({ ...s, [group.id]: !s[group.id] }))}
                  className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-semibold tracking-wider text-muted-foreground hover:text-foreground"
                >
                  <span>{group.label}</span>
                  <ChevronDown className={cn('h-3 w-3 transition-transform', isCollapsed && '-rotate-90')} />
                </button>
              )}
              {!isCollapsed && (
                <div className="mt-0.5 space-y-0.5">
                  {group.items.map((item) => {
                    const active =
                      location.pathname === item.path ||
                      (item.path !== '/dashboard' && item.path !== '/' && location.pathname.startsWith(item.path + '/'));
                    const badge = item.badgeKey ? badgeMap[item.badgeKey] : 0;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => isMobile && setMobileMenuOpen(false)}
                        title={sidebarCollapsed && !isMobile ? item.label : undefined}
                        className={cn(
                          'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                          active
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'text-foreground/80 hover:bg-muted hover:text-foreground'
                        )}
                      >
                        {renderIcon(item.icon, 'h-4 w-4 shrink-0')}
                        {(!sidebarCollapsed || isMobile) && (
                          <>
                            <span className="truncate flex-1">{item.label}</span>
                            {badge > 0 && (
                              <span
                                className={cn(
                                  'rounded-full px-1.5 py-0.5 text-[10px] font-mono font-semibold tabular-nums',
                                  active ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary'
                                )}
                              >
                                {badge}
                              </span>
                            )}
                          </>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer attribution */}
      <div className="border-t px-3 py-2.5 shrink-0 bg-muted/20">
        {!sidebarCollapsed || isMobile ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                DEMO MODE
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">v{BRAND_CONFIG.applicationVersion}</span>
            </div>
            <DeveloperCredit />
          </div>
        ) : (
          <div className="text-center text-[9px] font-bold text-primary">Poeage</div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col border-r transition-all duration-200 shrink-0 no-print',
          sidebarCollapsed ? 'w-16' : 'w-64'
        )}
        style={{ backgroundColor: 'var(--sidebar-bg)', borderColor: 'var(--sidebar-border)' }}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <aside
            className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r shadow-xl"
            style={{ backgroundColor: 'var(--sidebar-bg)', borderColor: 'var(--sidebar-border)' }}
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex h-14 items-center justify-between gap-2 border-b bg-card px-3 sm:px-4 shrink-0 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => (window.innerWidth < 1024 ? setMobileMenuOpen(true) : toggleSidebar())}
              className="rounded-md p-1.5 hover:bg-muted text-foreground"
              aria-label="Toggle sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="hidden sm:flex items-center gap-2 rounded-md border bg-background px-3 h-8 text-xs text-muted-foreground hover:border-primary/50 w-56 lg:w-72"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="truncate flex-1 text-left">Search courses, learners, exams...</span>
              <kbd className="rounded border bg-muted px-1 py-0.5 text-[10px] font-mono">Ctrl+K</kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Quick Create */}
            {activeRole !== 'learner' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => { setQuickOpen((o) => !o); setRoleMenuOpen(false); setNotifOpen(false); }}
                  className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Quick Create</span>
                </button>
                {quickOpen && (
                  <div className="absolute right-0 mt-1.5 w-48 rounded-lg border bg-popover p-1 shadow-lg z-40">
                    {[
                      { label: 'New Course', path: '/courses/new' },
                      { label: 'Add Learner', path: '/learners' },
                      { label: 'New Question', path: '/question-bank/new' },
                      { label: 'Create Examination', path: '/examinations/new' },
                      { label: 'New Assignment', path: '/assignments' },
                      { label: 'Publish Announcement', path: '/announcements' },
                    ].map((a) => (
                      <button
                        key={a.path}
                        type="button"
                        onClick={() => { setQuickOpen(false); navigate(a.path); }}
                        className="flex w-full items-center rounded-md px-2.5 py-1.5 text-xs hover:bg-muted text-left"
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="rounded-md p-1.5 hover:bg-muted text-foreground"
              aria-label="Toggle theme"
              title="Toggle light/dark theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setNotifOpen((o) => !o); setRoleMenuOpen(false); setQuickOpen(false); }}
                className="relative rounded-md p-1.5 hover:bg-muted text-foreground"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-lg border bg-popover shadow-lg z-40 overflow-hidden">
                  <div className="flex items-center justify-between border-b px-3 py-2">
                    <span className="text-xs font-semibold">Notifications</span>
                    <button onClick={markAllRead} className="text-[11px] text-primary hover:underline">
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-muted-foreground text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => { setNotifOpen(false); if (n.link) navigate(n.link); }}
                          className={cn(
                            'w-full px-3 py-2.5 text-left hover:bg-muted/60',
                            !n.isRead && 'bg-primary/5'
                          )}
                        >
                          <p className="text-xs font-medium text-foreground">{n.title}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setRoleMenuOpen((o) => !o); setNotifOpen(false); setQuickOpen(false); }}
                className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs font-medium hover:bg-muted"
                title="Switch demonstration role"
              >
                <UserCheck className="h-3.5 w-3.5 text-primary" />
                <span className="hidden md:inline max-w-[130px] truncate">{roleDef.shortLabel}</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </button>
              {roleMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-72 max-h-96 overflow-y-auto rounded-lg border bg-popover p-1.5 shadow-xl z-40">
                  <div className="px-2 py-1.5 border-b mb-1">
                    <p className="text-[11px] font-semibold text-foreground">Demo Role Switcher</p>
                    <p className="text-[10px] text-muted-foreground">Frontend-only demonstration roles (not production auth).</p>
                  </div>
                  {ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleRoleSwitch(r.id)}
                      className={cn(
                        'flex w-full flex-col rounded-md px-2.5 py-1.5 text-left text-xs transition-colors',
                        r.id === activeRole ? 'bg-primary/10 text-primary font-semibold' : 'hover:bg-muted'
                      )}
                    >
                      <span className="flex items-center justify-between">
                        <span>{r.label}</span>
                        <span className="text-[9px] uppercase text-muted-foreground">{r.category}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-5 lg:p-6">
          <div className="mx-auto max-w-[1440px]">
            <Outlet />
          </div>
          <footer className="mt-8 border-t pt-4 pb-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground no-print">
            <span>
              {BRAND_CONFIG.productName} • Local Demonstration Workspace (IndexedDB)
            </span>
            <DeveloperCredit />
          </footer>
        </main>
      </div>

      <GlobalSearchDialog />
    </div>
  );
};
