import { useEffect, useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import * as Icons from 'lucide-react';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Search,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react';
import { NAV_GROUPS, findNavItemByPath, type NavItem } from '@/config/navigation';
import { ROLE_MAP, ROLES, type RoleId } from '@/config/roles';
import { BRAND } from '@/config/brand';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { GlobalSearch } from '@/components/layout/GlobalSearch';
import { cn } from '@/utils/cn';

function NavIcon({ name, className }: { name: string; className?: string }) {
  const IconComp = (Icons as unknown as Record<string, Icons.LucideIcon>)[name] ?? Icons.Circle;
  return <IconComp className={className} />;
}

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileNavOpen,
    setMobileNavOpen,
    activePlantId,
    setActivePlantId,
    activeShift,
    setActiveShift,
    activeRole,
    setActiveRole,
    setSearchOpen,
  } = useAppStore();

  const roleDef = ROLE_MAP[activeRole];
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    sales: true,
    engineering: true,
    production: true,
    quality: false,
    inventory: false,
    subcontracting: false,
    maintenance: false,
    finance: false,
    workforce: false,
    bi: false,
    system: false,
  });
  const [quickOpen, setQuickOpen] = useState(false);

  // Sync active theme class
  useEffect(() => {
    const root = document.documentElement;
    const resolved =
      theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : theme;
    root.classList.toggle('dark', resolved === 'dark');
  }, [theme]);

  // Auto-expand current group when route changes
  const matchedNav = useMemo(() => findNavItemByPath(location.pathname), [location.pathname]);
  useEffect(() => {
    if (matchedNav) {
      setExpandedGroups((prev) => ({ ...prev, [matchedNav.group.id]: true }));
    }
    setMobileNavOpen(false);
  }, [matchedNav?.group.id, location.pathname, setMobileNavOpen]);

  // Live operational counts for sidebar badges
  const plants = useLiveQuery(() => db.plants.toArray(), []) ?? [];
  const badgeCounts = useLiveQuery(async () => {
    const [openOrders, holds, breakdowns, overdueInvoices, unreadNotifications, lowStock] = await Promise.all([
      db.salesOrders.where('status').anyOf(['Confirmed', 'Planning Pending', 'In Production', 'Partially Fulfilled']).count(),
      db.ncrs.where('status').anyOf(['Open', 'Under Review', 'Disposition Pending']).count(),
      db.breakdowns.where('status').anyOf(['Reported', 'Under Review', 'Maintenance Assigned', 'Awaiting Parts', 'Under Maintenance']).count(),
      db.invoices.where('status').equals('Overdue').count(),
      db.notifications.filter((n) => !n.read && !n.dismissed).count(),
      db.inventoryBalances.filter((b) => b.itemType === 'material' && b.onHandQty - b.reservedQty - b.qualityHoldQty <= b.reorderLevel).count(),
    ]);
    return { openOrders, holds, breakdowns, overdueInvoices, unreadNotifications, shortages: lowStock };
  }, []);

  const visibleGroups = useMemo(
    () => NAV_GROUPS.filter((g) => roleDef.allowedGroups.includes(g.id)),
    [roleDef]
  );

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderBadge = (item: NavItem) => {
    if (!item.badgeKey || !badgeCounts) return null;
    const count = badgeCounts[item.badgeKey];
    if (!count) return null;
    const tone =
      item.badgeKey === 'breakdowns' || item.badgeKey === 'overdueInvoices'
        ? 'bg-red-500/90 text-white'
        : item.badgeKey === 'holds'
        ? 'bg-violet-500/90 text-white'
        : item.badgeKey === 'shortages'
        ? 'bg-amber-500/90 text-white'
        : 'bg-sky-500/80 text-white';
    return (
      <span className={cn('ml-auto rounded px-1.5 py-0.5 text-[10px] font-semibold font-tabular leading-none', tone)}>
        {count > 99 ? '99+' : count}
      </span>
    );
  };

  const sidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground select-none">
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-3 shrink-0">
        <Link to="/dashboard" className="min-w-0">
          <BrandLogo size="sm" showText={!collapsed} inverted />
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden lg:inline-flex rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Plant Selector inside Sidebar */}
      {!collapsed && (
        <div className="border-b border-sidebar-border px-3 py-2.5 shrink-0">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Manufacturing Plant
          </label>
          <select
            value={activePlantId}
            onChange={(e) => setActivePlantId(e.target.value)}
            className="h-7 w-full rounded border border-sidebar-border bg-black/25 px-2 text-[11px] text-white outline-none focus:border-sky-400"
            aria-label="Select manufacturing plant"
          >
            <option value="all" className="bg-slate-900">All Plants (3)</option>
            {plants.map((p) => (
              <option key={p.id} value={p.id} className="bg-slate-900">
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-1" aria-label="Main navigation">
        {visibleGroups.map((group) => {
          const isOpen = expandedGroups[group.id] || collapsed;
          return (
            <div key={group.id} className="mb-1">
              {!collapsed ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <span className="truncate">{group.label}</span>
                  <ChevronDown className={cn('h-3 w-3 shrink-0 transition-transform', !isOpen && '-rotate-90')} />
                </button>
              ) : (
                <div className="my-1.5 border-t border-sidebar-border/60" />
              )}
              {isOpen && (
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active =
                      location.pathname === item.path ||
                      (item.path !== '/dashboard' && location.pathname.startsWith(item.path + '/'));
                    return (
                      <Link
                        key={item.id}
                        to={item.path}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors',
                          collapsed && 'justify-center px-0',
                          active
                            ? 'bg-sidebar-active text-white shadow-sm'
                            : 'text-slate-300 hover:bg-white/8 hover:text-white'
                        )}
                      >
                        <NavIcon name={item.icon} className={cn('h-4 w-4 shrink-0', active ? 'text-orange-400' : 'text-slate-400')} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                        {!collapsed && renderBadge(item)}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer Attribution */}
      <div className="border-t border-sidebar-border px-3 py-2.5 shrink-0">
        {collapsed ? (
          <button
            type="button"
            onClick={toggleSidebar}
            className="mx-auto flex rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>v{BRAND.version} Demo</span>
              <Link to="/about" className="hover:text-white underline-offset-2 hover:underline">
                About
              </Link>
            </div>
            <DeveloperCredit inverted />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-sidebar-border transition-[width] duration-200 no-print',
          sidebarCollapsed ? 'w-[68px]' : 'w-[264px]'
        )}
      >
        {sidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="w-[272px] max-w-[85vw] shadow-2xl relative">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-2 top-3 z-10 rounded p-1 text-slate-300 hover:bg-white/10"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent(false)}
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Application Header */}
        <header className="flex h-14 items-center justify-between gap-2 border-b border-border bg-card px-3 sm:px-5 shrink-0 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex lg:hidden rounded-md border border-border p-1.5 text-foreground hover:bg-secondary"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
              <span className="truncate">{matchedNav?.group.label ?? 'ERP'}</span>
              <span className="opacity-40">/</span>
              <span className="font-medium text-foreground truncate">
                {matchedNav?.item.label ?? 'Control Tower'}
              </span>
            </div>
            <div className="flex sm:hidden">
              <BrandLogo size="sm" showText />
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-8 items-center gap-2 rounded-md border border-border bg-background px-2.5 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground transition-colors"
              aria-label="Open global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search...</span>
              <kbd className="hidden md:inline rounded border border-border bg-secondary px-1 text-[10px] font-mono">
                Ctrl+K
              </kbd>
            </button>

            {/* Quick Create */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-accent px-2.5 text-xs font-medium text-accent-foreground hover:opacity-90 transition-opacity"
                aria-label="Quick create"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick</span>
              </button>
              {quickOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setQuickOpen(false)} />
                  <div className="absolute right-0 z-50 mt-1.5 w-48 rounded-md border border-border bg-popover p-1 shadow-lg">
                    {[
                      ['New Sales Order', '/sales-orders'],
                      ['New Production Order', '/production-orders'],
                      ['Run MRP Engine', '/mrp'],
                      ['Create BOM', '/bom'],
                      ['Record Inspection', '/quality/incoming'],
                      ['Report Breakdown', '/breakdowns'],
                      ['New Purchase Order', '/purchase-orders'],
                      ['Create Invoice', '/invoices'],
                    ].map(([label, path]) => (
                      <button
                        key={path}
                        type="button"
                        onClick={() => {
                          setQuickOpen(false);
                          navigate(path);
                        }}
                        className="block w-full rounded px-2.5 py-1.5 text-left text-xs text-foreground hover:bg-secondary"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Shift selector (desktop) */}
            <select
              value={activeShift}
              onChange={(e) => setActiveShift(e.target.value)}
              className="hidden xl:block h-8 rounded-md border border-border bg-background px-2 text-[11px] text-foreground outline-none"
              aria-label="Select shift"
            >
              <option>Shift A (06:00–14:00)</option>
              <option>Shift B (14:00–22:00)</option>
              <option>Shift C (22:00–06:00)</option>
            </select>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-secondary transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-3.5 w-3.5" />
              {badgeCounts && badgeCounts.unreadNotifications > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">
                  {badgeCounts.unreadNotifications}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-secondary transition-colors"
              aria-label="Toggle theme"
              title="Switch light / dark theme"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            {/* Simulated Role Switcher */}
            <select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as RoleId)}
              className="h-8 max-w-[135px] sm:max-w-[175px] rounded-md border border-border bg-background px-2 text-[11px] font-medium text-foreground outline-none"
              aria-label="Switch simulated role"
              title="Simulated demonstration role switcher (not production security)"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Concise Demo Notice Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-amber-200/80 bg-amber-50/90 px-3 sm:px-5 py-1 text-[11px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200 shrink-0 no-print">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="font-medium truncate">{BRAND.demoBanner}</span>
          </div>
          <span className="hidden md:inline text-[10px] opacity-80 shrink-0">
            Simulated Role: {roleDef.shortName}
          </span>
        </div>

        {/* Workspace Content */}
        <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5">
          <div className="mx-auto max-w-[1600px]">
            <Outlet />
          </div>
          <footer className="mx-auto mt-8 max-w-[1600px] border-t border-border pt-3 pb-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground no-print">
            <span>
              {BRAND.shortName} • {BRAND.tagline}
            </span>
            <DeveloperCredit />
          </footer>
        </main>
      </div>

      <GlobalSearch />
    </div>
  );
}
