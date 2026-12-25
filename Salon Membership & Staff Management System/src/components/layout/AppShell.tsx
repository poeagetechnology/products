import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Shield,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { BRAND } from '@/config/brand';
import { NAV_GROUPS } from '@/config/navigation';
import { canAccessModule, DEMO_ROLES, getRoleById, type DemoRoleId } from '@/config/roles';
import { useAppStore } from '@/stores/appStore';
import { db } from '@/database/db';
import { formatDate } from '@/utils/format';
import { Icon } from '@/components/ui/Icon';
import { CommandSearch } from './CommandSearch';
import { cn } from '@/utils/cn';

const QUICK_CREATE_LINKS = [
  { label: 'Enroll New Member', path: '/memberships/new', icon: 'UserPlus' },
  { label: 'Renew Membership', path: '/memberships/renewals', icon: 'RefreshCw' },
  { label: 'Member Check-In', path: '/members/check-in', icon: 'ScanLine' },
  { label: 'Add Customer', path: '/customers', icon: 'BookUser' },
  { label: 'Create Appointment', path: '/appointments', icon: 'CalendarCheck' },
  { label: 'Register Walk-In', path: '/appointments/walk-ins', icon: 'ListOrdered' },
  { label: 'Add Employee', path: '/staff', icon: 'UserCheck' },
  { label: 'Assign Staff Shift', path: '/staff/schedule', icon: 'CalendarClock' },
  { label: 'Open POS Billing', path: '/billing/pos', icon: 'ShoppingCart' },
  { label: 'Record Payment', path: '/billing/payments', icon: 'IndianRupee' },
  { label: 'Add Product', path: '/inventory/products', icon: 'Package2' },
  { label: 'Record Expense', path: '/finance/expenses', icon: 'ArrowDownCircle' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    activeBranchId,
    setActiveBranchId,
    activeRoleId,
    setActiveRoleId,
    setCommandOpen,
  } = useAppStore();

  const location = useLocation();
  const navigate = useNavigate();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    overview: true,
    members: true,
    services: false,
    workforce: false,
    billing: false,
    inventory: false,
    branches: false,
    finance: false,
    crm: false,
    admin: false,
  });
  const [quickOpen, setQuickOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [logoSrc, setLogoSrc] = useState<string>(BRAND.logoUrl);

  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const unreadCount = useLiveQuery(() => db.notifications.filter((n) => !n.read).count(), []) || 0;

  // Apply theme class
  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Expand group containing active route
  useEffect(() => {
    const activeGroup = NAV_GROUPS.find((g) => g.items.some((i) => location.pathname === i.path || location.pathname.startsWith(i.path + '/')));
    if (activeGroup) {
      setExpandedGroups((prev) => ({ ...prev, [activeGroup.key]: true }));
    }
    setMobileMenuOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const role = getRoleById(activeRoleId);
  const visibleGroups = NAV_GROUPS.filter((g) => canAccessModule(activeRoleId, g.key));

  const activeBreadcrumb = (() => {
    for (const g of NAV_GROUPS) {
      const found = g.items.find((i) => location.pathname === i.path);
      if (found) return { group: g.label, page: found.label };
    }
    return { group: 'Poeage Salon Manager', page: 'Workspace' };
  })();

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderSidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full min-h-0 bg-sidebar text-white/90 select-none">
        {/* Logo & Brand */}
        <div className={cn('h-16 flex items-center gap-3 px-4 border-b border-white/10 shrink-0', collapsed && 'justify-center px-2')}>
          <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={logoSrc}
                alt="Poeage Official Logo"
                onError={() => setLogoSrc(BRAND.logoFallbackUrl)}
                className="w-full h-full object-contain"
              />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-heading text-sm font-semibold text-white truncate tracking-tight">
                  {BRAND.shortName}
                </div>
                <div className="text-[10.5px] text-sidebar-active-text/75 truncate">
                  {BRAND.concept}
                </div>
              </div>
            )}
          </Link>
          {isMobile && (
            <button onClick={() => setMobileMenuOpen(false)} className="ml-auto p-1 text-white/70 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Branch Selector inside sidebar */}
        {!collapsed && (
          <div className="px-3 py-2.5 border-b border-white/10">
            <div className="relative">
              <Store className="w-3.5 h-3.5 text-white/60 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={activeBranchId}
                onChange={(e) => setActiveBranchId(e.target.value)}
                aria-label="Select branch"
                className="w-full h-8 pl-8 pr-2 rounded-md bg-white/10 text-white text-xs border border-white/10 focus:outline-none focus:ring-1 focus:ring-bronze"
              >
                <option value="all" className="text-gray-900">All Branches ({branches.length})</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id} className="text-gray-900">
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 py-3 space-y-1">
          {visibleGroups.map((group) => {
            const isOpen = expandedGroups[group.key];
            if (collapsed) {
              const first = group.items[0];
              return (
                <NavLink
                  key={group.key}
                  to={first.path}
                  title={group.label}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-center h-10 w-10 mx-auto rounded-lg transition-colors',
                      isActive ? 'bg-sidebar-active text-sidebar-active-text' : 'text-white/70 hover:bg-white/10 hover:text-white',
                    )
                  }
                >
                  <Icon name={group.icon} className="w-4 h-4" />
                </NavLink>
              );
            }
            return (
              <div key={group.key}>
                <button
                  onClick={() => toggleGroup(group.key)}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[12.5px] font-medium text-white/80 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <Icon name={group.icon} className="w-4 h-4 shrink-0 text-[#C6A574]" />
                  <span className="flex-1 text-left truncate">{group.label}</span>
                  {isOpen ? <ChevronDown className="w-3.5 h-3.5 opacity-60" /> : <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
                </button>
                {isOpen && (
                  <div className="mt-0.5 ml-3 pl-3 border-l border-white/10 space-y-0.5">
                    {group.items.map((item) => (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[12.5px] transition-colors',
                            isActive
                              ? 'bg-sidebar-active text-sidebar-active-text font-medium'
                              : 'text-white/70 hover:text-white hover:bg-white/5',
                          )
                        }
                      >
                        <Icon name={item.icon} className="w-3.5 h-3.5 shrink-0 opacity-85" />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer attribution */}
        <div className={cn('p-3 border-t border-white/10 shrink-0', collapsed && 'px-2 text-center')}>
          {!collapsed && (
            <Link
              to="/settings"
              className="flex items-center gap-2 px-2.5 py-1.5 mb-2 rounded-md text-xs text-white/75 hover:bg-white/10 hover:text-white"
            >
              <Settings className="w-3.5 h-3.5" /> Settings &amp; Backup
            </Link>
          )}
          <div className="text-[11px] text-white/60 text-center leading-tight">
            {collapsed ? (
              <a href={BRAND.website} target="_blank" rel="noreferrer" className="text-[#C6A574] font-semibold">
                LO
              </a>
            ) : (
              <>
                Powered by{' '}
                <a
                  href={BRAND.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#C6A574] font-medium hover:underline"
                >
                  Poeage
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-[100dvh] w-full flex overflow-hidden bg-background text-foreground print:h-auto print:overflow-visible">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 h-full overflow-hidden transition-all duration-200 z-30 no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]',
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-[272px] max-w-[85vw] h-full overflow-hidden shadow-elevated">{renderSidebarContent(true)}</div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Demo Environment Ribbon */}
        <div className="shrink-0 bg-bronze-bg border-b border-bronze/20 px-4 py-1 text-[11px] text-foreground/85 flex items-center justify-between gap-2 no-print">
          <span className="truncate font-medium">{BRAND.demoBanner}</span>
          <span className="hidden sm:inline text-muted-foreground whitespace-nowrap">
            Role: <strong className="text-foreground">{role.name}</strong> (Simulated)
          </span>
        </div>

        {/* Sticky Top Header */}
        <header className="shrink-0 h-16 bg-card border-b border-border z-20 px-3 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-secondary text-foreground"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={toggleSidebar}
              className="hidden lg:flex p-2 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <img
                src={logoSrc}
                alt="Logo"
                onError={() => setLogoSrc(BRAND.logoFallbackUrl)}
                className="w-6 h-6 object-contain lg:hidden"
              />
              <div className="text-xs text-muted-foreground truncate">
                <span>{activeBreadcrumb.group}</span>
                <span className="mx-1.5">/</span>
                <span className="text-foreground font-medium">{activeBreadcrumb.page}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Global Command Search Trigger */}
            <button
              onClick={() => setCommandOpen(true)}
              className="hidden md:flex items-center gap-2 h-9 px-3 rounded-btn border border-border bg-secondary/50 hover:bg-secondary text-xs text-muted-foreground w-56"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="flex-1 text-left">Search...</span>
              <kbd className="px-1.5 py-0.5 text-[10px] rounded bg-card border border-border font-mono">Ctrl+K</kbd>
            </button>
            <button
              onClick={() => setCommandOpen(true)}
              className="md:hidden p-2 rounded-lg hover:bg-secondary text-foreground"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>

            <span className="hidden xl:inline text-xs text-muted-foreground px-2 tabular-nums">
              {formatDate(new Date())}
            </span>

            {/* Quick Create Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setQuickOpen((o) => !o);
                  setRoleOpen(false);
                }}
                className="h-9 px-3 rounded-btn bg-primary text-white hover:bg-primary-hover text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quick Create</span>
              </button>
              {quickOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setQuickOpen(false)} />
                  <div className="absolute right-0 mt-2 w-60 bg-card border border-border rounded-card shadow-elevated z-40 py-1.5">
                    {QUICK_CREATE_LINKS.map((item) => (
                      <button
                        key={item.path}
                        onClick={() => {
                          navigate(item.path);
                          setQuickOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-foreground hover:bg-secondary text-left"
                      >
                        <Icon name={item.icon} className="w-3.5 h-3.5 text-primary" />
                        {item.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Notifications */}
            <button
              onClick={() => navigate('/notifications')}
              className="relative p-2 rounded-lg hover:bg-secondary text-foreground"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[var(--error)] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-lg hover:bg-secondary text-foreground"
              aria-label="Toggle theme"
              title="Switch light / dark theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[#DBB989]" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Demo Role Switcher */}
            <div className="relative">
              <button
                onClick={() => {
                  setRoleOpen((o) => !o);
                  setQuickOpen(false);
                }}
                className="h-9 px-2.5 rounded-btn border border-border hover:bg-secondary flex items-center gap-2 text-xs"
                aria-label="Switch demo role"
              >
                <div className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-semibold">
                  <Shield className="w-3 h-3" />
                </div>
                <span className="hidden lg:inline max-w-[120px] truncate font-medium">{role.name}</span>
                <ChevronDown className="w-3 h-3 text-muted-foreground hidden sm:inline" />
              </button>
              {roleOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setRoleOpen(false)} />
                  <div className="absolute right-0 mt-2 w-72 bg-card border border-border rounded-card shadow-elevated z-40 py-2">
                    <div className="px-3.5 pb-2 mb-1 border-b border-border">
                      <div className="text-xs font-semibold text-foreground">Switch Demo Role</div>
                      <div className="text-[11px] text-muted-foreground">Simulated permissions only (not real auth)</div>
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {DEMO_ROLES.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => {
                            setActiveRoleId(r.id as DemoRoleId);
                            setRoleOpen(false);
                          }}
                          className={cn(
                            'w-full px-3.5 py-2 text-left hover:bg-secondary',
                            r.id === activeRoleId && 'bg-secondary/80 border-l-2 border-primary',
                          )}
                        >
                          <div className="text-xs font-medium text-foreground">{r.name}</div>
                          <div className="text-[10.5px] text-muted-foreground line-clamp-1">{r.description}</div>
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
        <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain">
          <div className="p-3 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto min-w-0">
            {children}
          </div>
        </main>
      </div>

      <CommandSearch />
    </div>
  );
}
