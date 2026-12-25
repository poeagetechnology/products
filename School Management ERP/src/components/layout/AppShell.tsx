import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Globe,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react';
import { db } from '@/db/database';
import { NAV_GROUPS } from '@/config/navigation';
import { DEMO_ROLES, getRoleDef } from '@/config/permissions';
import { useAppStore } from '@/stores/useAppStore';
import { DeveloperCredit, PoeageLogo } from '@/components/shared/Branding';
import { CommandPalette } from '@/components/shared/CommandPalette';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';
import type { DemoRoleId } from '@/types/erp';

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    selectedCampusId,
    setSelectedCampusId,
    selectedAcademicYearId,
    setSelectedAcademicYearId,
    demoRole,
    setDemoRole,
    activeLanguage,
    setLanguage,
    setCommandPaletteOpen,
  } = useAppStore();

  const school = useLiveQuery(() => db.schoolProfiles.toCollection().first(), []);
  const campuses = useLiveQuery(() => db.campuses.toArray(), []) ?? [];
  const academicYears = useLiveQuery(() => db.academicYears.toArray(), []) ?? [];
  const unreadNotifs = useLiveQuery(() => db.notifications.filter((n) => !n.read).count(), []) ?? 0;

  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    overview: true,
    admissions: true,
    students: true,
    academics: false,
    attendance: false,
    examinations: false,
    fees: false,
  });

  // Auto-select current academic year on boot
  useEffect(() => {
    if (!selectedAcademicYearId && academicYears.length > 0) {
      const current = academicYears.find((y) => y.isCurrent) ?? academicYears[0];
      setSelectedAcademicYearId(current.id);
    }
  }, [academicYears, selectedAcademicYearId, setSelectedAcademicYearId]);

  // Apply theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Expand group containing active route
  useEffect(() => {
    for (const g of NAV_GROUPS) {
      if (g.items.some((i) => location.pathname === i.to || location.pathname.startsWith(i.to + '/'))) {
        setExpandedGroups((prev) => ({ ...prev, [g.id]: true }));
        break;
      }
    }
    setMobileSidebarOpen(false);
  }, [location.pathname, setMobileSidebarOpen]);

  const roleDef = getRoleDef(demoRole);
  const visibleGroups = NAV_GROUPS.filter(
    (g) => roleDef.allowedGroups.includes('*') || roleDef.allowedGroups.includes(g.id)
  );

  const activeNavLabel = (() => {
    for (const g of NAV_GROUPS) {
      const hit = g.items.find((i) => location.pathname === i.to || location.pathname.startsWith(i.to + '/'));
      if (hit) return { group: g.label, item: hit.label };
    }
    return { group: 'ERP', item: 'Workspace' };
  })();

  const toggleGroup = (id: string) =>
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleRoleSwitch = (nextRole: DemoRoleId) => {
    setDemoRole(nextRole);
    setRoleMenuOpen(false);
    const def = getRoleDef(nextRole);
    navigate(def.homeRoute);
  };

  const renderSidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full bg-white dark:bg-[#111A2C] border-r border-[#E2E8F0] dark:border-[#334155]">
        {/* Top brand */}
        <div className="h-16 px-3.5 flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#334155] shrink-0">
          <Link to="/dashboard" className="min-w-0">
            <PoeageLogo showText={!collapsed} compact={collapsed} />
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-[#1E293B]"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            !collapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-[#1E293B]"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* School badge */}
        {!collapsed && (
          <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]/50">
            <div className="text-xs font-bold text-[#172554] dark:text-indigo-300 truncate">
              {school?.schoolName ?? 'Cauvery Valley Academy'}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
              {school?.city ?? 'Salem'}, {school?.state ?? 'Tamil Nadu'} · Demo
            </div>
          </div>
        )}

        {/* Navigation list */}
        <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-1" aria-label="Main navigation">
          {visibleGroups.map((group) => {
            const Icon = group.icon;
            const isOpen = !!expandedGroups[group.id];
            const hasActive = group.items.some(
              (item) => location.pathname === item.to || location.pathname.startsWith(item.to + '/')
            );
            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (collapsed) {
                      navigate(group.items[0].to);
                    } else {
                      toggleGroup(group.id);
                    }
                  }}
                  title={collapsed ? group.label : undefined}
                  className={cn(
                    'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors',
                    hasActive
                      ? 'bg-indigo-50 text-[#4338CA] dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#1E293B]'
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{group.label}</span>}
                  </span>
                  {!collapsed &&
                    (isOpen ? <ChevronDown className="h-3.5 w-3.5 opacity-60" /> : <ChevronRight className="h-3.5 w-3.5 opacity-60" />)}
                </button>

                {!collapsed && isOpen && (
                  <div className="mt-0.5 ml-4 pl-3 border-l border-[#E2E8F0] dark:border-[#334155] space-y-0.5">
                    {group.items.map((item) => {
                      const active = location.pathname === item.to;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          className={cn(
                            'block px-2.5 py-1.5 rounded-md text-xs transition-colors truncate',
                            active
                              ? 'bg-[#4338CA] text-white font-medium dark:bg-[#6366F1]'
                              : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#172033] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E293B]'
                          )}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom attribution */}
        <div className="p-3 border-t border-[#E2E8F0] dark:border-[#334155] shrink-0">
          {collapsed ? (
            <button
              type="button"
              onClick={toggleSidebar}
              className="w-full flex justify-center p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-[#1E293B]"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            <div className="space-y-1 text-center">
              <div className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                Powered by {BRAND.companyName}
              </div>
              <DeveloperCredit />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FB] dark:bg-[#0B1220]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[260px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileSidebarOpen(false)} />
          <aside className="relative w-[270px] max-w-[85vw] h-full z-10 shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-16 sticky top-0 z-30 bg-white/95 dark:bg-[#111A2C]/95 backdrop-blur border-b border-[#E2E8F0] dark:border-[#334155] px-4 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#1E293B]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
              <span>{activeNavLabel.group}</span>
              <span>/</span>
              <span className="font-semibold text-[#172033] dark:text-[#F1F5F9] truncate">{activeNavLabel.item}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Academic Year selector */}
            <select
              value={selectedAcademicYearId}
              onChange={(e) => setSelectedAcademicYearId(e.target.value)}
              aria-label="Academic year"
              className="hidden md:block h-8 rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] px-2.5 text-xs font-medium text-[#172033] dark:text-[#F1F5F9]"
            >
              {academicYears.map((ay) => (
                <option key={ay.id} value={ay.id}>
                  AY {ay.name}
                </option>
              ))}
            </select>

            {/* Campus selector */}
            <select
              value={selectedCampusId}
              onChange={(e) => setSelectedCampusId(e.target.value)}
              aria-label="Campus"
              className="hidden xl:block h-8 rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] px-2.5 text-xs font-medium text-[#172033] dark:text-[#F1F5F9]"
            >
              <option value="all">All Campuses</option>
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Command Search trigger */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] text-xs text-[#64748B] dark:text-[#94A3B8] hover:border-[#4338CA]/50 flex items-center gap-2"
              aria-label="Global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline text-[10px] px-1 py-0.2 rounded bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155]">
                Ctrl K
              </kbd>
            </button>

            {/* Language toggle */}
            <button
              type="button"
              onClick={() => setLanguage(activeLanguage === 'en' ? 'ta' : 'en')}
              className="h-8 px-2 rounded-lg text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#1E293B] flex items-center gap-1"
              title="Switch English / Tamil"
            >
              <Globe className="h-3.5 w-3.5" />
              {activeLanguage === 'en' ? 'EN' : 'த'}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-[#475569] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#1E293B]"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <Link
              to="/notifications"
              className="relative h-8 w-8 rounded-lg flex items-center justify-center text-[#475569] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#1E293B]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifs > 0 && (
                <span className="absolute top-1 right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifs}
                </span>
              )}
            </Link>

            {/* Demo Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleMenuOpen((o) => !o)}
                className="h-9 pl-2 pr-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] hover:border-[#4338CA]/50 flex items-center gap-2"
              >
                <div className="h-6 w-6 rounded-full bg-[#4338CA] text-white text-[10px] font-bold flex items-center justify-center">
                  {roleDef.shortLabel.slice(0, 2).toUpperCase()}
                </div>
                <span className="hidden sm:block text-xs font-semibold text-[#172033] dark:text-[#F1F5F9] max-w-[110px] truncate">
                  {roleDef.shortLabel}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
              </button>

              {roleMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setRoleMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-72 z-50 bg-white dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#334155] rounded-xl shadow-2xl overflow-hidden">
                    <div className="p-3 border-b border-[#E2E8F0] dark:border-[#334155] bg-amber-50/70 dark:bg-amber-950/30">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                        <ShieldAlert className="h-3.5 w-3.5" /> Demo Role Switcher
                      </div>
                      <p className="text-[11px] text-amber-700/90 dark:text-amber-200/80 mt-0.5">
                        Simulation only — browser permissions do not provide real authentication.
                      </p>
                    </div>
                    <div className="max-h-80 overflow-y-auto p-1.5">
                      {DEMO_ROLES.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => handleRoleSwitch(r.id)}
                          className={cn(
                            'w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors',
                            r.id === demoRole
                              ? 'bg-indigo-50 text-[#4338CA] font-semibold dark:bg-indigo-950/60 dark:text-indigo-300'
                              : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#1E293B]'
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span>{r.label}</span>
                            <span className="text-[10px] text-[#94A3B8]">{r.group}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>

        {/* Subtle Footer */}
        <footer className="px-6 py-3 border-t border-[#E2E8F0] dark:border-[#334155] bg-white/60 dark:bg-[#111A2C]/60 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8] no-print">
          <span>
            {BRAND.productName} v{BRAND.version} · Fictional Demo Institution: {school?.schoolName ?? 'Cauvery Valley Academy'}
          </span>
          <DeveloperCredit />
        </footer>
      </div>

      <CommandPalette />
    </div>
  );
}
