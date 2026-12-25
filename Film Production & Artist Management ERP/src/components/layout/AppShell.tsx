import * as React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { ROLES, getRole, type UserRoleId } from '@/domain/policies/roles';
import { BRANDING } from '@/lib/branding';
import { cn, formatDate } from '@/lib/utils';
import { NAV_GROUPS, ROUTE_TITLES } from './navigation';
import { BrandLogo, DemoEnvironmentNotice, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { GlobalSearchModal } from './GlobalSearchModal';
import {
  Bell,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sun,
  X,
  CheckSquare,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    theme,
    setTheme,
    activeRole,
    setActiveRole,
    activeProjectId,
    setActiveProjectId,
    activeBranchId,
    setActiveBranchId,
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    setSearchOpen,
  } = useAppStore();

  const location = useLocation();
  const navigate = useNavigate();
  const [quickOpen, setQuickOpen] = React.useState(false);

  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const unreadNotifs =
    useLiveQuery(
      () => db.notifications.filter((n) => !n.read && !n.dismissed).count(),
      []
    ) || 0;
  const openTasks =
    useLiveQuery(
      () => db.tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled').count(),
      []
    ) || 0;

  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const roleDef = getRole(activeRole);
  const currentTitle =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/productions/')
      ? 'Production Workspace'
      : location.pathname.startsWith('/artists/')
        ? 'Artist Profile'
        : location.pathname.startsWith('/scripts/')
          ? 'Screenplay Editor'
          : 'Poeage Film ERP');

  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  const renderSidebarContent = (mobile = false) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      {/* Brand header */}
      <div className="h-16 shrink-0 flex items-center gap-2.5 px-3.5 border-b border-sidebar-border">
        <BrandLogo size="sm" />
        {(!sidebarCollapsed || mobile) && (
          <div className="min-w-0 flex-1">
            <div className="font-display font-bold text-sm tracking-tight text-[#F4F3F1] truncate">
              {BRANDING.shortName}
            </div>
            <div className="text-[10px] text-gold truncate">{BRANDING.productTagline}</div>
          </div>
        )}
        {mobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1.5 text-sidebar-foreground hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {(!sidebarCollapsed || mobile) && (
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#84909E]">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/dashboard' || item.to === '/productions' || item.to === '/artists'}
                    title={sidebarCollapsed && !mobile ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-colors',
                        isActive
                          ? 'bg-sidebar-active text-[#F4F3F1] border border-primary/25'
                          : 'text-[#ADB4BF] hover:bg-white/5 hover:text-[#F4F3F1] border border-transparent',
                        sidebarCollapsed && !mobile && 'justify-center px-2'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {(!sidebarCollapsed || mobile) && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer attribution */}
      <div className="shrink-0 border-t border-sidebar-border p-3">
        {!sidebarCollapsed || mobile ? (
          <div className="space-y-1">
            <PoweredByPoeage />
            <p className="text-[10px] text-[#84909E]">v{BRANDING.version} • Demo Mode</p>
          </div>
        ) : (
          <div className="flex justify-center" title={`Powered by ${BRANDING.companyName}`}>
            <a
              href={BRANDING.companyWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-bold text-gold hover:underline"
            >
              LO
            </a>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-[width] duration-200 sticky top-0 h-screen',
          sidebarCollapsed ? 'w-[72px]' : 'w-[254px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full shadow-cinematic">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Header (64px) */}
        <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-border bg-card/95 backdrop-blur px-3 sm:px-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 hover:bg-accent text-foreground"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              className="hidden lg:inline-flex rounded-lg p-2 hover:bg-accent text-muted-foreground hover:text-foreground"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>

            <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
              <span className="font-medium text-foreground/80">Poeage Film ERP</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              <span className="font-semibold text-foreground truncate">{currentTitle}</span>
            </div>

            {/* Active project selector */}
            <select
              aria-label="Active film project"
              value={activeProjectId}
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="hidden xl:block ml-2 h-8 max-w-[200px] rounded-lg border border-input bg-background px-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All Productions ({projects.length})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>

            {/* Branch selector */}
            <select
              aria-label="Active branch"
              value={activeBranchId}
              onChange={(e) => setActiveBranchId(e.target.value)}
              className="hidden 2xl:block h-8 rounded-lg border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.city}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Search trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 h-8 rounded-lg border border-input bg-background px-2.5 text-xs text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search...</span>
              <kbd className="hidden lg:inline rounded border border-border px-1 text-[10px]">Ctrl+K</kbd>
            </button>

            {/* Date */}
            <span className="hidden xl:inline text-[11px] text-muted-foreground px-1">
              {formatDate(new Date().toISOString())}
            </span>

            {/* Quick create */}
            <div className="relative">
              <Button size="sm" onClick={() => setQuickOpen((o) => !o)} className="h-8 px-2.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Create</span>
              </Button>
              {quickOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setQuickOpen(false)} />
                  <div className="absolute right-0 mt-2 w-52 z-50 rounded-xl border border-border bg-popover p-1.5 shadow-cinematic">
                    {[
                      { label: 'Create Film Project', to: '/productions/new' },
                      { label: 'Register Artist', to: '/artists/new' },
                      { label: 'Create Casting Call', to: '/casting-calls' },
                      { label: 'Schedule Audition', to: '/auditions' },
                      { label: 'Add Scene Breakdown', to: '/scenes' },
                      { label: 'Add Shoot Day', to: '/shoot-schedule' },
                      { label: 'Generate Call Sheet', to: '/call-sheets' },
                      { label: 'Record Expense', to: '/expenses' },
                      { label: 'Artist Fee Statement', to: '/artist-payments' },
                    ].map((item) => (
                      <button
                        key={item.to}
                        type="button"
                        onClick={() => {
                          navigate(item.to);
                          setQuickOpen(false);
                        }}
                        className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs hover:bg-accent transition-colors"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Tasks */}
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="relative hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border hover:bg-accent"
              title="Open Tasks"
            >
              <CheckSquare className="h-4 w-4 text-muted-foreground" />
              {openTasks > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] rounded-full bg-gold text-gold-foreground text-[9px] font-bold flex items-center justify-center px-1">
                  {openTasks > 99 ? '99+' : openTasks}
                </span>
              )}
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border hover:bg-accent"
              title="Notifications"
            >
              <Bell className="h-4 w-4 text-muted-foreground" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center px-1">
                  {unreadNotifs}
                </span>
              )}
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border hover:bg-accent"
              title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {isDark ? <Sun className="h-4 w-4 text-gold" /> : <Moon className="h-4 w-4 text-foreground" />}
            </button>

            {/* Role switcher */}
            <div className="hidden md:flex items-center gap-1 rounded-lg border border-border bg-background px-2 h-8">
              <Shield className="h-3.5 w-3.5 text-primary shrink-0" />
              <select
                aria-label="Demonstration role switcher"
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as UserRoleId)}
                className="bg-transparent text-xs outline-none max-w-[130px]"
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id} className="bg-card text-foreground">
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        {/* Discreet demo banner */}
        <div className="px-3.5 sm:px-6 pt-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <DemoEnvironmentNotice className="flex-1" />
            {roleDef.restrictedArtistView && (
              <span className="text-[11px] font-medium text-warning bg-warning/10 border border-warning/30 rounded-md px-2.5 py-1 whitespace-nowrap">
                Restricted Demo Artist Preview Mode (read-only simulation)
              </span>
            )}
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 p-3.5 sm:p-6 animate-fade-in max-w-[1600px] w-full mx-auto">
          {children}
        </main>

        <GlobalSearchModal />
      </div>
    </div>
  );
}
