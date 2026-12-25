import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  Calendar,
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
  Building2,
  UserCircle2,
  Monitor,
} from 'lucide-react';
import { db } from '@/database/db';
import { BRANDING } from '@/config/branding';
import { NAV_GROUPS, ROUTE_TITLES } from '@/config/navigation';
import { USER_ROLES, getRoleDefinition, type UserRoleId } from '@/config/roles';
import { useAppStore, type ThemeMode } from '@/stores/appStore';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { BrandLogo, DemoEnvironmentNotice, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { GlobalSearchDialog } from '@/components/layout/GlobalSearch';
import { Button, Badge } from '@/components/ui/primitives';
import { cn } from '@/utils/cn';
import { formatDate, getInitials } from '@/utils/format';
import { logActivity } from '@/domain/services/pmsService';
import { toast } from 'sonner';

const QUICK_CREATE_LINKS = [
  { label: 'New Reservation', path: '/reservations/new' },
  { label: 'Register Guest', path: '/guests' },
  { label: 'Walk-in Check-in', path: '/check-in' },
  { label: 'Create Group Booking', path: '/groups' },
  { label: 'Create Guest Request', path: '/guest-requests' },
  { label: 'Post Folio Charge', path: '/folios' },
  { label: 'Record Payment', path: '/payments' },
  { label: 'Assign Housekeeping Task', path: '/housekeeping' },
  { label: 'Create Purchase Order', path: '/purchase-orders' },
];

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileNavOpen,
    setMobileNavOpen,
    activeRoleId,
    setActiveRoleId,
    setSelectedPropertyId,
    setGlobalSearchOpen,
    canAccessModule,
  } = useAppStore();

  const { properties, propertyId, businessDate } = usePropertyScope();
  const [quickOpen, setQuickOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [propOpen, setPropOpen] = useState(false);

  const activeRole = getRoleDefinition(activeRoleId);
  const routeInfo = ROUTE_TITLES[location.pathname] ?? { title: 'Poeage Hotel PMS', section: 'OPERATIONS' };

  const badgeCounts = useLiveQuery(async () => {
    const scopeRes =
      propertyId === 'all'
        ? await db.reservations.toArray()
        : await db.reservations.where('propertyId').equals(propertyId).toArray();
    const scopeStays =
      propertyId === 'all'
        ? await db.stays.toArray()
        : await db.stays.where('propertyId').equals(propertyId).toArray();
    const scopeHk =
      propertyId === 'all'
        ? await db.housekeepingTasks.toArray()
        : await db.housekeepingTasks.where('propertyId').equals(propertyId).toArray();
    const scopeReq =
      propertyId === 'all'
        ? await db.guestRequests.toArray()
        : await db.guestRequests.where('propertyId').equals(propertyId).toArray();
    const scopeMnt =
      propertyId === 'all'
        ? await db.maintenanceTickets.toArray()
        : await db.maintenanceTickets.where('propertyId').equals(propertyId).toArray();
    const notifs = await db.notifications.filter((n) => !n.read && !n.dismissed).count();

    return {
      arrivals: scopeRes.filter(
        (r) => r.checkInDate === businessDate && (r.status === 'confirmed' || r.status === 'room_assigned')
      ).length,
      departures: scopeStays.filter((s) => s.status === 'active' && s.expectedCheckOutDate <= businessDate).length,
      housekeeping: scopeHk.filter((t) => t.status !== 'completed').length,
      requests: scopeReq.filter((r) => r.status === 'open' || r.status === 'in_progress').length,
      maintenance: scopeMnt.filter((m) => m.status === 'open' || m.status === 'in_progress').length,
      notifications: notifs,
    };
  }, [propertyId, businessDate]);

  const cycleTheme = () => {
    const next: ThemeMode = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
    setTheme(next);
    toast.success(`Theme switched to ${next} mode`);
  };

  const handleRoleSwitch = async (nextRole: UserRoleId) => {
    setActiveRoleId(nextRole);
    setRoleOpen(false);
    const def = getRoleDefinition(nextRole);
    await logActivity({
      propertyId: propertyId === 'all' ? properties[0]?.id ?? 'prop-poeage-erode' : propertyId,
      businessDate,
      module: 'Security (Demo)',
      action: 'Role Switched',
      reference: def.id,
      demoUser: def.demoUserName,
      description: `Switched active demonstration role to ${def.name}.`,
    });
    toast.info(`Switched role to ${def.name} (Demo)`);
  };

  const renderSidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
        {/* Brand Header */}
        <div
          className={cn(
            'flex h-16 items-center border-b border-sidebar-border px-3 shrink-0',
            collapsed ? 'justify-center' : 'justify-between gap-2'
          )}
        >
          <button
            type="button"
            onClick={() => {
              navigate('/dashboard');
              if (isMobile) setMobileNavOpen(false);
            }}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <BrandLogo size={collapsed ? 'sm' : 'md'} />
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-heading text-[14px] font-semibold tracking-tight text-white truncate">
                  {BRANDING.shortName}
                </div>
                <div className="text-[10.5px] text-champagne truncate">
                  Enterprise PMS
                </div>
              </div>
            )}
          </button>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="rounded-md p-1.5 text-sidebar-muted hover:bg-sidebar-active hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="sidebar-scroll flex-1 overflow-y-auto px-2.5 py-3 space-y-4" aria-label="Hotel Departments">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((i) => canAccessModule(i.module));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.label}>
                {!collapsed && (
                  <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-sidebar-muted/80">
                    {group.label}
                  </div>
                )}
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const count = item.badgeKey ? badgeCounts?.[item.badgeKey] ?? 0 : 0;
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === '/reservations' || item.path === '/restaurant' || item.path === '/reports'}
                        onClick={() => isMobile && setMobileNavOpen(false)}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[12.5px] font-medium transition-colors',
                            collapsed ? 'justify-center px-0' : '',
                            isActive
                              ? 'bg-sidebar-active text-white shadow-sm'
                              : 'text-sidebar-foreground/85 hover:bg-sidebar-active/60 hover:text-white'
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!collapsed && (
                          <>
                            <span className="flex-1 truncate">{item.label}</span>
                            {count > 0 && (
                              <span className="rounded-full bg-champagne/25 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-champagne">
                                {count}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className={cn('border-t border-sidebar-border p-3 shrink-0', collapsed && 'text-center px-1')}>
          {!collapsed ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] text-sidebar-muted">
                <span>v{BRANDING.appVersion} • Local Demo</span>
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-success" title="IndexedDB Active" />
              </div>
              <PoweredByPoeage inverted />
            </div>
          ) : (
            <span className="text-[9px] text-champagne font-semibold" title={`Powered by ${BRANDING.companyName}`}>
              L1
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen w-full bg-background flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden lg:flex flex-col fixed inset-y-0 left-0 z-30 border-r border-sidebar-border transition-[width] duration-200',
          sidebarCollapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full shadow-2xl z-10">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div
        className={cn(
          'flex flex-1 flex-col min-w-0 transition-[padding-left] duration-200',
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[248px]'
        )}
      >
        <DemoEnvironmentNotice />

        {/* Sticky Top Header */}
        <header className="no-print sticky top-0 z-20 h-16 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85 px-3 sm:px-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden lg:inline-flex"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </Button>
            <div className="min-w-0 hidden sm:block">
              <div className="text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground leading-none truncate">
                {routeInfo.section}
              </div>
              <div className="text-[14px] font-semibold text-foreground leading-tight truncate mt-0.5">
                {routeInfo.title}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Property Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setPropOpen((v) => !v);
                  setQuickOpen(false);
                  setRoleOpen(false);
                }}
                className="flex items-center gap-1.5 h-8 rounded-[8px] border border-border bg-surface-secondary/70 px-2.5 text-[12px] font-medium text-foreground hover:bg-surface-secondary transition-colors"
              >
                <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="max-w-[110px] sm:max-w-[165px] truncate">
                  {propertyId === 'all' ? 'All Properties' : properties.find((p) => p.id === propertyId)?.name ?? 'Select Property'}
                </span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </button>
              {propOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setPropOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-64 rounded-[10px] border border-border bg-card shadow-lg p-1.5 z-20">
                    <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Select Property
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPropertyId('all');
                        setPropOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-center justify-between rounded-md px-2.5 py-2 text-[12.5px] text-left hover:bg-surface-secondary',
                        propertyId === 'all' && 'bg-primary/10 text-primary font-medium'
                      )}
                    >
                      <span>All Properties (Poeage Group)</span>
                    </button>
                    {properties.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedPropertyId(p.id);
                          setPropOpen(false);
                        }}
                        className={cn(
                          'w-full flex items-center justify-between rounded-md px-2.5 py-2 text-[12.5px] text-left hover:bg-surface-secondary',
                          propertyId === p.id && 'bg-primary/10 text-primary font-medium'
                        )}
                      >
                        <div className="min-w-0">
                          <div className="truncate">{p.name}</div>
                          <div className="text-[10.5px] text-muted-foreground">{p.city} • {p.totalRooms} rooms</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Business Date Pill */}
            <div
              className="hidden xl:flex items-center gap-1.5 h-8 rounded-[8px] border border-border bg-card px-2.5 text-[12px] tabular-nums"
              title="Hotel Business Date (distinct from system clock; advances via Night Audit)"
            >
              <Calendar className="h-3.5 w-3.5 text-champagne" />
              <span className="text-muted-foreground">Biz Date:</span>
              <span className="font-semibold text-foreground">{formatDate(businessDate)}</span>
            </div>

            {/* Global Search Trigger */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGlobalSearchOpen(true)}
              className="h-8 gap-1.5 px-2.5"
              aria-label="Open global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline text-[12px] text-muted-foreground">Search…</span>
              <kbd className="hidden lg:inline rounded bg-muted px-1 py-0.5 text-[10px] font-mono text-muted-foreground">
                ⌘K
              </kbd>
            </Button>

            {/* Quick Create Menu */}
            <div className="relative hidden sm:block">
              <Button
                size="sm"
                className="h-8 gap-1"
                onClick={() => {
                  setQuickOpen((v) => !v);
                  setPropOpen(false);
                  setRoleOpen(false);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Quick Create</span>
              </Button>
              {quickOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setQuickOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-56 rounded-[10px] border border-border bg-card shadow-lg p-1.5 z-20">
                    {QUICK_CREATE_LINKS.map((l) => (
                      <button
                        key={l.label}
                        type="button"
                        onClick={() => {
                          navigate(l.path);
                          setQuickOpen(false);
                        }}
                        className="w-full rounded-md px-2.5 py-2 text-left text-[12.5px] text-foreground hover:bg-surface-secondary"
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Notifications */}
            <Button
              variant="ghost"
              size="icon-sm"
              className="relative"
              onClick={() => navigate('/notifications')}
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {(badgeCounts?.notifications ?? 0) > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9.5px] font-semibold text-white tabular-nums">
                  {badgeCounts?.notifications}
                </span>
              )}
            </Button>

            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={cycleTheme}
              title={`Theme: ${theme} (click to cycle)`}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Moon className="h-4 w-4" />
              ) : theme === 'light' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Monitor className="h-4 w-4" />
              )}
            </Button>

            {/* Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setRoleOpen((v) => !v);
                  setPropOpen(false);
                  setQuickOpen(false);
                }}
                className="flex items-center gap-2 h-8 rounded-[8px] border border-border bg-card pl-1 pr-2 hover:bg-surface-secondary transition-colors"
                title="Switch demonstration role"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[10.5px] font-semibold text-primary-foreground">
                  {getInitials(activeRole.demoUserName)}
                </span>
                <span className="hidden md:inline text-[12px] font-medium text-foreground max-w-[115px] truncate">
                  {activeRole.name}
                </span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </button>
              {roleOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setRoleOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-72 max-h-[420px] overflow-y-auto rounded-[10px] border border-border bg-card shadow-lg p-1.5 z-20">
                    <div className="px-2.5 py-2 border-b border-border mb-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                        <Shield className="h-3.5 w-3.5 text-champagne" />
                        <span>Demo Role Switcher</span>
                        <Badge variant="warning" className="ml-auto text-[10px]">Simulated</Badge>
                      </div>
                      <p className="text-[10.5px] text-muted-foreground mt-1">
                        Frontend-only permission simulation — not production authentication.
                      </p>
                    </div>
                    {USER_ROLES.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleRoleSwitch(r.id)}
                        className={cn(
                          'w-full flex items-start gap-2 rounded-md px-2.5 py-2 text-left hover:bg-surface-secondary',
                          r.id === activeRoleId && 'bg-primary/10 text-primary'
                        )}
                      >
                        <UserCircle2 className="h-4 w-4 shrink-0 mt-0.5 opacity-70" />
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-medium truncate">{r.name}</div>
                          <div className="text-[10.5px] text-muted-foreground truncate">
                            {r.department} • {r.demoUserName}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Main Content */}
        <main className="flex-1 min-w-0 p-3.5 sm:p-5 lg:p-6">
          <Outlet />
        </main>

        {/* Discreet Footer */}
        <footer className="no-print border-t border-border px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
          <span>{BRANDING.productName} — {BRANDING.productTagline}</span>
          <PoweredByPoeage />
        </footer>
      </div>

      <GlobalSearchDialog />
    </div>
  );
}
