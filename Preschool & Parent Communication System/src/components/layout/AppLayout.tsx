import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Search,
  Sun,
  X,
  UserCheck,
  Building2,
} from 'lucide-react';
import { db } from '@/database/db';
import { BRAND_CONFIG } from '@/config/brand';
import { ROLE_DEFINITIONS, ROLE_LIST, type UserRoleId } from '@/config/roles';
import { SIDEBAR_NAV_SECTIONS } from '@/config/navigation';
import { useAppStore } from '@/store/useAppStore';
import { DeveloperCredit } from '@/components/common/DeveloperCredit';
import { GlobalSearchModal } from '@/components/common/GlobalSearchModal';
import { DemoPrivacyBanner } from '@/components/common/UIPrimitives';
import { cn } from '@/utils/cn';

export function AppLayout() {
  const navigate = useNavigate();
  const {
    activeRole,
    activeUserName,
    activeBranchId,
    academicSession,
    theme,
    sidebarCollapsed,
    mobileSidebarOpen,
    parentReadingSize,
    tableDensity,
    setActiveRole,
    setActiveBranchId,
    setTheme,
    toggleSidebar,
    setMobileSidebarOpen,
  } = useAppStore();

  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const notifications = useLiveQuery(() => db.notifications.toArray(), []) ?? [];
  const unreadCount = notifications.filter((n) => !n.read).length;
  const roleDef = ROLE_DEFINITIONS[activeRole];

  // Apply theme class
  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Ctrl+K / Cmd+K global search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const visibleSections = SIDEBAR_NAV_SECTIONS.filter((s) =>
    roleDef.allowedSections.includes(s.id)
  );

  const handleRoleSwitch = (nextRole: UserRoleId) => {
    setActiveRole(nextRole);
    const nextDef = ROLE_DEFINITIONS[nextRole];
    if (nextDef?.portalRoute) navigate(nextDef.portalRoute);
  };

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    setNotifOpen(false);
  };

  return (
    <div
      className={cn(
        'min-h-screen flex bg-background text-foreground',
        parentReadingSize === 'large' && 'parent-large-text',
        tableDensity === 'compact' && 'table-compact'
      )}
    >
      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 z-40 h-screen flex flex-col shrink-0 transition-all duration-200 border-r border-white/10 no-print',
          sidebarCollapsed ? 'lg:w-[70px]' : 'lg:w-[262px]',
          mobileSidebarOpen ? 'translate-x-0 w-[262px]' : '-translate-x-full lg:translate-x-0'
        )}
        style={{ backgroundColor: 'var(--sidebar-bg)', color: 'var(--sidebar-fg)' }}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <img
              src={BRAND_CONFIG.officialLogoUrl}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = BRAND_CONFIG.localLogoFallback;
              }}
              alt={BRAND_CONFIG.developerName}
              className="w-8 h-8 rounded-lg object-contain bg-white/95 p-0.5 shrink-0"
            />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="font-heading font-extrabold text-sm leading-tight truncate text-white">
                  {BRAND_CONFIG.productShortName}
                </p>
                <p className="text-[10px] truncate opacity-75">
                  {BRAND_CONFIG.productTagline}
                </p>
              </div>
            )}
          </Link>
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden p-1 rounded hover:bg-white/10"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            onClick={toggleSidebar}
            className="hidden lg:flex p-1 rounded hover:bg-white/10 text-white/80"
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
          {visibleSections.map((section) => (
            <div key={section.id}>
              {!sidebarCollapsed && (
                <p className="px-2.5 mb-1 text-[10px] font-bold uppercase tracking-wider text-white/55">
                  {section.title}
                </p>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/dashboard'}
                    onClick={() => setMobileSidebarOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors',
                        isActive
                          ? 'bg-white/18 text-white shadow-sm'
                          : 'text-white/80 hover:bg-white/10 hover:text-white'
                      )
                    }
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/10 shrink-0">
          {!sidebarCollapsed ? (
            <div className="space-y-1">
              <DeveloperCredit />
              <p className="text-[10px] text-white/50 truncate">{BRAND_CONFIG.companyTagline}</p>
            </div>
          ) : (
            <a
              href={BRAND_CONFIG.developerWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-bold block text-center text-[#6DD0B8]"
              title={`Crafted By ${BRAND_CONFIG.developerName}`}
            >
              L1
            </a>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-card/95 backdrop-blur border-b px-4 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-muted"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-background hover:bg-muted/60 text-sm text-muted-foreground min-w-[160px] sm:min-w-[230px]"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span className="truncate">Search...</span>
              <kbd className="hidden sm:inline ml-auto text-[10px] px-1.5 py-0.5 rounded bg-muted border">
                Ctrl+K
              </kbd>
            </button>

            {/* Branch selector */}
            <div className="hidden md:flex items-center gap-1.5 border rounded-lg px-2.5 py-1 bg-background">
              <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
              <select
                value={activeBranchId}
                onChange={(e) => setActiveBranchId(e.target.value)}
                className="bg-transparent text-xs font-medium focus:outline-none text-foreground"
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

            <span className="hidden xl:inline-flex text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium">
              Session {academicSession}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Role Switcher */}
            <div className="flex items-center gap-1.5 border rounded-lg px-2 py-1 bg-background">
              <UserCheck className="w-3.5 h-3.5 text-primary shrink-0" />
              <select
                value={activeRole}
                onChange={(e) => handleRoleSwitch(e.target.value as UserRoleId)}
                className="bg-transparent text-xs font-medium focus:outline-none max-w-[130px] sm:max-w-[175px] text-foreground"
                aria-label="Switch demonstration role"
                title={`Active Demo User: ${activeUserName}`}
              >
                {ROLE_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Theme toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-lg border bg-background hover:bg-muted"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="p-2 rounded-lg border bg-background hover:bg-muted relative"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-card border rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-3.5 py-2.5 border-b">
                    <span className="text-xs font-bold font-heading">Local Notifications</span>
                    <button onClick={markAllRead} className="text-[11px] text-primary hover:underline">
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-muted-foreground text-center">No notifications.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            navigate(n.targetRoute);
                            setNotifOpen(false);
                          }}
                          className={cn(
                            'w-full text-left px-3.5 py-2.5 hover:bg-muted transition-colors',
                            !n.read && 'bg-primary/5'
                          )}
                        >
                          <p className="text-xs font-semibold text-foreground">{n.title}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Privacy Demo Banner */}
        <div className="px-4 sm:px-6 pt-3 no-print">
          <DemoPrivacyBanner compact />
        </div>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>

        {/* Subtle Footer */}
        <footer className="px-6 py-3 border-t text-xs text-muted-foreground flex flex-col sm:flex-row items-center justify-between gap-2 no-print">
          <span>
            {BRAND_CONFIG.demoInstitutionName} · {BRAND_CONFIG.productShortName} v{BRAND_CONFIG.appVersion} (Demo)
          </span>
          <DeveloperCredit compact />
        </footer>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
