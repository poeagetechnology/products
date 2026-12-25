import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import * as Icons from 'lucide-react';
import {
  Bell,
  CalendarSearch,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { BRAND } from '@/config/brand';
import { NAV_GROUPS, QUICK_CREATE_ITEMS } from '@/config/navigation';
import { DEMO_ROLE_LIST, DEMO_ROLES, canAccessGroup, type DemoRoleId } from '@/config/roles';
import { useAppStore } from '@/stores/appStore';
import { db } from '@/database/db';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';
import { GlobalSearchModal } from './GlobalSearchModal';

function renderIcon(name: string, className = 'w-4 h-4 shrink-0') {
  const IconComp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name];
  return IconComp ? <IconComp className={className} /> : <Icons.Circle className={className} />;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    activeRole,
    setActiveRole,
    activeBranchId,
    setActiveBranchId,
    setGlobalSearchOpen,
  } = useAppStore();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    sales: true,
    bookings: true,
    venues: false,
    operations: false,
    resources: false,
    workforce: false,
    finance: true,
    reports: false,
    admin: false,
  });
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const unreadNotifs = useLiveQuery(
    () => db.notifications.filter((n) => !n.read && n.status === 'Active').count(),
    [],
    0
  );

  const toggleGroup = (key: string) =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  const currentLabel = (() => {
    for (const g of NAV_GROUPS) {
      for (const item of g.items) {
        if (location.pathname === item.path) return { group: g.label, page: item.label };
      }
    }
    if (location.pathname.startsWith('/bookings/')) return { group: 'Hall Bookings', page: 'Booking Workspace' };
    return { group: 'Poeage Hall Manager', page: 'Workspace' };
  })();

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full bg-sidebar text-[#F7F2F4]">
        {/* Brand Header */}
        <div className={cn('h-16 px-4 flex items-center gap-3 border-b border-white/10 shrink-0', collapsed && 'justify-center px-2')}>
          <img
            src={BRAND.logoLocal}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = BRAND.logoRemote;
            }}
            alt="Poeage Logo"
            className="h-9 w-auto object-contain rounded bg-white/95 p-0.5 shrink-0"
          />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="font-heading font-bold text-sm leading-tight text-[#FFF3DD] truncate">
                {BRAND.shortName}
              </div>
              <div className="text-[10px] text-white/60 truncate">Marriage Hall System</div>
            </div>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="p-1 text-white/70 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Branch Selector */}
        {!collapsed && (
          <div className="px-3 py-2.5 border-b border-white/10">
            <label className="text-[10px] uppercase tracking-wider text-white/50 block mb-1">
              Active Branch
            </label>
            <select
              value={activeBranchId}
              onChange={(e) => setActiveBranchId(e.target.value)}
              className="w-full h-8 rounded-[6px] bg-white/10 border border-white/15 text-xs text-white px-2 outline-none focus:border-[#E1C38A]"
            >
              <option value="all" className="text-[#26212A]">
                All Branches ({branches.length})
              </option>
              {branches.map((b) => (
                <option key={b.id} value={b.id} className="text-[#26212A]">
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Nav Groups */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1" aria-label="Main navigation">
          {NAV_GROUPS.filter((g) => canAccessGroup(activeRole, g.key)).map((group) => {
            const isOpen = collapsed ? true : !!openGroups[group.key];
            return (
              <div key={group.key} className="mb-1">
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.key)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/55 hover:text-[#FFF3DD] transition-colors"
                  >
                    <span>{group.label}</span>
                    {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  </button>
                )}
                {isOpen && (
                  <div className="space-y-0.5 mt-0.5">
                    {group.items.map((item) => (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={() => isMobile && setMobileSidebarOpen(false)}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2.5 px-2.5 py-2 rounded-[7px] text-[13px] font-medium transition-colors',
                            collapsed && 'justify-center px-0',
                            isActive
                              ? 'bg-sidebar-active text-sidebar-active-text shadow-sm'
                              : 'text-white/80 hover:bg-white/10 hover:text-white'
                          )
                        }
                      >
                        {renderIcon(item.icon, 'w-4 h-4 shrink-0')}
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer Attribution */}
        <div className={cn('p-3 border-t border-white/10 shrink-0', collapsed && 'px-2 flex flex-col items-center gap-2')}>
          {!collapsed && (
            <button
              type="button"
              onClick={() => {
                navigate('/settings');
                if (isMobile) setMobileSidebarOpen(false);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 mb-2 rounded-[6px] text-xs text-white/75 hover:bg-white/10 hover:text-white transition-colors"
            >
              <Settings className="w-3.5 h-3.5" /> Settings & Backup
            </button>
          )}
          <div className={cn('text-[11px] text-white/60 leading-snug', collapsed && 'text-center')}>
            {collapsed ? (
              <a
                href={BRAND.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#E1C38A] hover:underline font-semibold text-[10px]"
                title="Powered by Poeage"
              >
                L1
              </a>
            ) : (
              <>
                Powered by{' '}
                <a
                  href={BRAND.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#E1C38A] hover:underline font-semibold"
                >
                  {BRAND.company}
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col fixed inset-y-0 left-0 z-30 transition-all duration-200 border-r border-white/10 no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[256px]'
        )}
      >
        <SidebarContent />
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3 top-[74px] w-6 h-6 rounded-full bg-surface border border-border text-foreground-secondary hover:text-primary shadow-sm flex items-center justify-center"
        >
          {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </aside>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <aside className="relative w-[270px] max-w-[85vw] h-full z-10 shadow-2xl">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-200',
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[256px]'
        )}
      >
        {/* Top Application Header */}
        <header className="sticky top-0 z-20 h-16 bg-surface/95 backdrop-blur border-b border-border px-3 sm:px-6 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-[7px] hover:bg-surface-secondary text-foreground"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src={BRAND.logoLocal}
              alt="Logo"
              className="h-7 w-auto object-contain lg:hidden shrink-0"
            />
            <div className="min-w-0 hidden sm:block">
              <div className="text-[11px] text-muted leading-none">{currentLabel.group}</div>
              <div className="text-sm font-bold text-foreground truncate mt-0.5">{currentLabel.page}</div>
            </div>
          </div>

          {/* Search & Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="hidden md:flex items-center gap-2 h-9 px-3 rounded-[7px] border border-border bg-surface-secondary/60 text-xs text-muted hover:text-foreground hover:border-primary/40 transition-colors min-w-[190px]"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="flex-1 text-left">Search...</span>
              <kbd className="text-[10px] font-mono bg-surface px-1.5 py-0.5 rounded border border-border">Ctrl K</kbd>
            </button>
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="md:hidden h-9 w-9 flex items-center justify-center rounded-[7px] border border-border hover:bg-surface-secondary"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/availability')}
              className="hidden xl:inline-flex items-center gap-1.5 h-9 px-3 rounded-[7px] border border-border bg-surface text-xs font-medium hover:bg-surface-secondary transition-colors"
            >
              <CalendarSearch className="w-3.5 h-3.5 text-primary" /> Availability
            </button>

            {/* Quick Create Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[7px] bg-primary text-primary-foreground hover:bg-primary-hover text-xs font-semibold shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Quick Create</span>
              </button>
              {quickMenuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setQuickMenuOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-56 bg-surface border border-border rounded-[10px] shadow-xl py-1.5 z-40">
                    {QUICK_CREATE_ITEMS.map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => {
                          setQuickMenuOpen(false);
                          navigate(q.path);
                        }}
                        className="w-full px-3 py-2 flex items-center gap-2.5 text-xs font-medium text-foreground hover:bg-surface-secondary text-left"
                      >
                        {renderIcon(q.icon, 'w-3.5 h-3.5 text-primary')}
                        {q.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <span className="hidden xl:inline text-[11px] font-mono text-muted px-1">
              {formatDate(new Date())}
            </span>

            {/* Role Switcher */}
            <select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as DemoRoleId)}
              aria-label="Switch demo role"
              title={DEMO_ROLES[activeRole].description}
              className="hidden sm:block h-9 rounded-[7px] border border-border bg-surface-secondary/60 px-2 text-xs font-medium text-foreground outline-none focus:border-primary max-w-[145px]"
            >
              {DEMO_ROLE_LIST.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative h-9 w-9 flex items-center justify-center rounded-[7px] border border-border hover:bg-surface-secondary"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              )}
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="h-9 w-9 flex items-center justify-center rounded-[7px] border border-border hover:bg-surface-secondary"
              aria-label="Toggle theme"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[#E1C38A]" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Disclosure Strip */}
        <div className="bg-gold-bg/70 border-b border-border/70 px-4 sm:px-6 py-1 flex items-center justify-between text-[11px] text-foreground-secondary no-print">
          <span>{BRAND.disclosure}</span>
          <span className="hidden sm:inline">
            Role: <strong className="text-foreground">{DEMO_ROLES[activeRole].label}</strong> (Demo)
          </span>
        </div>

        {/* Main View */}
        <main className="flex-1 p-3 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      <GlobalSearchModal />
    </div>
  );
};
