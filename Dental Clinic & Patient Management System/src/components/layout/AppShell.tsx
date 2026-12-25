import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity, Armchair, ArrowLeftRight, BadgeCheck, Banknote, BarChart3, Bell, BookOpen,
  Building2, Calculator, CalendarCheck, CalendarClock, CalendarDays, CalendarOff,
  ChevronDown, ChevronRight, ClipboardList, Clock, CreditCard, FileText, FlaskConical,
  FolderOpen, HelpCircle, History, Image, Info, Layers, LayoutDashboard, Menu,
  MessageSquareHeart, Moon, Package, PanelLeftClose, PanelLeftOpen, PieChart, Pill,
  Plus, Receipt, ScanLine, Search, Settings, Shield, ShieldCheck, ShoppingCart, Sparkles,
  Stethoscope, Sun, TrendingDown, Truck, UserCog, UserPlus, Users, Wallet, Wrench, X,
} from 'lucide-react';
import { NAV_GROUPS } from '@/config/navigation';
import { ROLE_DEFINITIONS, ROLE_MAP, hasPermission } from '@/config/roles';
import { useAppStore } from '@/stores/appStore';
import { db } from '@/database/db';
import { BrandLogo, DemoEnvironmentNotice, PoweredByPoeage } from '@/components/branding/Branding';
import { Badge, Button, Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, Input } from '@/components/ui/primitives';
import { cn } from '@/utils/cn';
import { logActivity } from '@/domain/services';
import { toast } from 'sonner';

const ICONS: Record<string, React.FC<{ className?: string }>> = {
  Activity, Armchair, ArrowLeftRight, BadgeCheck, Banknote, BarChart3, Bell, BookOpen,
  Calculator, CalendarCheck, CalendarClock, CalendarDays, CalendarOff, ClipboardList,
  Clock, CreditCard, FileText, FlaskConical, FolderOpen, HelpCircle, History, Image,
  Info, Layers, LayoutDashboard, MessageSquareHeart, Package, PieChart, Pill, Receipt,
  ScanLine, Settings, Shield, ShieldCheck, ShoppingCart, Sparkles, Stethoscope,
  TrendingDown, Truck, UserCog, UserPlus, Users, Wallet, Wrench,
};

const QUICK_CREATE_ITEMS = [
  { label: 'Register Patient', to: '/patients/new', icon: UserPlus },
  { label: 'Schedule Appointment', to: '/appointments?new=1', icon: CalendarDays },
  { label: 'Open Consultation', to: '/consultations?new=1', icon: Stethoscope },
  { label: 'Create Treatment Plan', to: '/treatment-plans?new=1', icon: ClipboardList },
  { label: 'Create Treatment Estimate', to: '/estimates?new=1', icon: Calculator },
  { label: 'Create Invoice', to: '/billing?new=1', icon: Receipt },
  { label: 'Record Payment', to: '/payments?new=1', icon: CreditCard },
  { label: 'Add Dental Lab Case', to: '/dental-lab?new=1', icon: FlaskConical },
  { label: 'Add Inventory Item', to: '/inventory?new=1', icon: Package },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileNavOpen,
    setMobileNavOpen,
    globalSearchOpen,
    setGlobalSearchOpen,
    selectedBranchId,
    setSelectedBranchId,
    activeRole,
    setActiveRole,
    customPermissions,
  } = useAppStore();

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const unreadNotifs = useLiveQuery(
    () => db.notifications.filter((n) => !n.read && !n.dismissed).count(),
    []
  ) ?? 0;

  // Cmd+K / Ctrl+K shortcut for global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen(!globalSearchOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [globalSearchOpen, setGlobalSearchOpen]);

  // Close menus on route change
  useEffect(() => {
    setMobileNavOpen(false);
    setQuickMenuOpen(false);
    setRoleMenuOpen(false);
  }, [location.pathname, location.search, setMobileNavOpen]);

  // Search data for global search modal
  const searchResults = useLiveQuery(async () => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !globalSearchOpen) return null;
    const [patients, appointments, dentists, plans, invoices, labCases, inventory] = await Promise.all([
      db.patients.toArray(),
      db.appointments.toArray(),
      db.dentists.toArray(),
      db.treatmentPlans.toArray(),
      db.invoices.toArray(),
      db.labCases.toArray(),
      db.inventoryItems.toArray(),
    ]);
    return {
      patients: patients.filter((p) => p.fullName.toLowerCase().includes(q) || p.referenceNumber.toLowerCase().includes(q)).slice(0, 5),
      appointments: appointments.filter((a) => a.referenceNumber.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)).slice(0, 4),
      dentists: dentists.filter((d) => d.name.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q)).slice(0, 4),
      plans: plans.filter((t) => t.referenceNumber.toLowerCase().includes(q) || t.title.toLowerCase().includes(q)).slice(0, 4),
      invoices: invoices.filter((i) => i.referenceNumber.toLowerCase().includes(q)).slice(0, 4),
      labCases: labCases.filter((l) => l.referenceNumber.toLowerCase().includes(q) || l.category.toLowerCase().includes(q)).slice(0, 4),
      inventory: inventory.filter((it) => it.name.toLowerCase().includes(q) || it.sku.toLowerCase().includes(q)).slice(0, 4),
    };
  }, [searchQuery, globalSearchOpen]);

  const roleDef = ROLE_MAP[activeRole];

  const breadcrumb = useMemo(() => {
    const segs = location.pathname.split('/').filter(Boolean);
    if (segs.length === 0) return ['Dashboard'];
    return segs.map((s) =>
      s
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    );
  }, [location.pathname]);

  const renderNavContent = (isMobile = false) => {
    const collapsed = isMobile ? false : sidebarCollapsed;
    return (
      <div className="flex h-full flex-col">
        {/* Sidebar Brand */}
        <div className={cn('flex h-16 items-center border-b border-border/70 px-3.5', collapsed ? 'justify-center' : 'justify-between')}>
          <Link to="/dashboard" className="min-w-0">
            <BrandLogo size="md" showText={!collapsed} />
          </Link>
          {isMobile && (
            <button onClick={() => setMobileNavOpen(false)} className="rounded-md p-1.5 text-text-muted hover:bg-surface-secondary" aria-label="Close navigation">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) =>
              hasPermission(activeRole, item.module, 'view', customPermissions)
            );
            if (visibleItems.length === 0) return null;
            const isGroupCollapsed = !collapsed && collapsedGroups[group.label];
            return (
              <div key={group.label}>
                {!collapsed && (
                  <button
                    onClick={() => setCollapsedGroups((s) => ({ ...s, [group.label]: !s[group.label] }))}
                    className="mb-1 flex w-full items-center justify-between px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-text-muted hover:text-text-secondary"
                  >
                    <span>{group.label}</span>
                    {isGroupCollapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                )}
                {!isGroupCollapsed && (
                  <div className="space-y-0.5">
                    {visibleItems.map((item) => {
                      const Icon = ICONS[item.icon] || LayoutDashboard;
                      const currentFull = location.pathname + location.search;
                      const isActive = item.to.includes('?')
                        ? currentFull === item.to
                        : location.pathname === item.to && !location.search;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          title={collapsed ? item.label : undefined}
                          className={cn(
                            'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                            collapsed && 'justify-center px-0',
                            isActive
                              ? 'bg-sidebar-active text-primary font-semibold'
                              : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary'
                          )}
                        >
                          <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-primary' : 'text-text-muted group-hover:text-text-primary')} />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className={cn('border-t border-border/70 p-3', collapsed ? 'text-center' : '')}>
          {collapsed ? (
            <a href="https://poeagetechnology.com" target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold text-primary hover:underline">
              LO
            </a>
          ) : (
            <div className="space-y-1">
              <div className="text-[11px] font-medium text-text-secondary">Poeage Dental Care v1.0</div>
              <PoweredByPoeage />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-text-primary">
      <DemoEnvironmentNotice />

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            'no-print hidden lg:flex flex-col shrink-0 border-r border-border bg-sidebar transition-all duration-200 sticky top-0 h-[calc(100vh-30px)]',
            sidebarCollapsed ? 'w-[72px]' : 'w-[250px]'
          )}
        >
          {renderNavContent(false)}
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileNavOpen(false)} />
            <aside className="relative z-10 flex w-[270px] max-w-[85vw] flex-col bg-sidebar shadow-elevated">
              {renderNavContent(true)}
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header */}
          <header className="no-print sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-surface/95 px-3 backdrop-blur sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileNavOpen(true)} aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="hidden lg:inline-flex"
                onClick={toggleSidebar}
                aria-label="Toggle sidebar"
              >
                {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </Button>
              <div className="hidden md:flex items-center gap-1.5 text-xs text-text-muted truncate">
                <Link to="/dashboard" className="hover:text-primary font-medium">Poeage Dental</Link>
                {breadcrumb.map((b, i) => (
                  <React.Fragment key={i}>
                    <span>/</span>
                    <span className={i === breadcrumb.length - 1 ? 'font-semibold text-text-primary truncate' : ''}>
                      {b}
                    </span>
                  </React.Fragment>
                ))}
              </div>
              <div className="md:hidden">
                <BrandLogo size="sm" showText />
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Global Search */}
              <button
                onClick={() => setGlobalSearchOpen(true)}
                className="flex h-9 items-center gap-2 rounded-button border border-border bg-background px-2.5 text-xs text-text-muted hover:border-primary/40 hover:text-text-primary"
                aria-label="Global search"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Search records...</span>
                <kbd className="hidden xl:inline rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold border border-border">
                  Ctrl+K
                </kbd>
              </button>

              {/* Branch Selector */}
              <div className="hidden xl:flex items-center gap-1.5 rounded-button border border-border bg-surface px-2 h-9">
                <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <select
                  value={selectedBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  className="bg-transparent text-xs font-medium text-text-primary focus:outline-none max-w-[165px]"
                  aria-label="Select clinic branch"
                >
                  <option value="all">All Branches</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              {/* Quick Create */}
              <div className="relative">
                <Button size="sm" onClick={() => { setQuickMenuOpen((v) => !v); setRoleMenuOpen(false); }}>
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Quick Create</span>
                </Button>
                {quickMenuOpen && (
                  <div className="absolute right-0 top-11 z-40 w-60 rounded-xl border border-border bg-surface p-1.5 shadow-elevated">
                    <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-text-muted">Quick Actions</div>
                    {QUICK_CREATE_ITEMS.map((q) => (
                      <button
                        key={q.to}
                        onClick={() => { setQuickMenuOpen(false); navigate(q.to); }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-text-primary hover:bg-surface-secondary"
                      >
                        <q.icon className="h-3.5 w-3.5 text-primary" />
                        {q.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Notifications */}
              <Link
                to="/notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-button border border-border bg-surface text-text-secondary hover:bg-surface-secondary hover:text-text-primary"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadNotifs}
                  </span>
                )}
              </Link>

              {/* Theme Toggle */}
              <Button
                variant="outline"
                size="icon"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                aria-label="Toggle theme"
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-warning" /> : <Moon className="h-4 w-4" />}
              </Button>

              {/* Role Switcher */}
              <div className="relative">
                <button
                  onClick={() => { setRoleMenuOpen((v) => !v); setQuickMenuOpen(false); }}
                  className="flex h-9 items-center gap-2 rounded-button border border-border bg-surface px-2.5 hover:bg-surface-secondary"
                  aria-label="Switch demonstration role"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">
                    {roleDef.shortName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="hidden md:block text-left leading-tight">
                    <div className="text-[11.5px] font-semibold text-text-primary truncate max-w-[120px]">{roleDef.shortName}</div>
                    <div className="text-[10px] text-text-muted">Demo Role</div>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-text-muted hidden sm:block" />
                </button>
                {roleMenuOpen && (
                  <div className="absolute right-0 top-11 z-40 w-72 rounded-xl border border-border bg-surface p-2 shadow-elevated">
                    <div className="border-b border-border/70 px-2 pb-2 mb-1.5">
                      <div className="text-xs font-bold text-text-primary">{roleDef.demoUserName}</div>
                      <div className="text-[11px] text-text-muted">{roleDef.demoEmail}</div>
                      <Badge tone="warning" className="mt-1">Simulated Role Switcher — Demo Only</Badge>
                    </div>
                    <div className="max-h-72 overflow-y-auto space-y-0.5">
                      {ROLE_DEFINITIONS.map((r) => (
                        <button
                          key={r.id}
                          onClick={async () => {
                            setActiveRole(r.id);
                            setRoleMenuOpen(false);
                            await logActivity('Security', 'Role Switch', `Switched demonstration role to ${r.name}`);
                            toast.info(`Active demo role: ${r.name}`);
                          }}
                          className={cn(
                            'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors',
                            r.id === activeRole
                              ? 'bg-sidebar-active text-primary font-semibold'
                              : 'text-text-primary hover:bg-surface-secondary'
                          )}
                        >
                          <span>{r.name}</span>
                          {r.id === activeRole && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Main Workspace */}
          <main className="flex-1 p-3.5 sm:p-5 lg:p-6 min-w-0">
            <div className="mx-auto max-w-[1520px]">{children}</div>
          </main>
        </div>
      </div>

      {/* Global Search Modal */}
      <Dialog open={globalSearchOpen} onOpenChange={setGlobalSearchOpen}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>Global Search</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
              <Input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search patients, appointments, dentists, plans, invoices, lab cases, inventory..."
                className="pl-9"
              />
            </div>
            {!searchQuery.trim() ? (
              <div className="py-6 text-center text-xs text-text-muted">
                Type a name, patient ID (e.g. DEN-PAT-000001), invoice number, or SKU to jump directly to a record.
              </div>
            ) : !searchResults ? (
              <div className="py-6 text-center text-xs text-text-muted">Searching demonstration database…</div>
            ) : (
              <div className="space-y-3 text-sm">
                {searchResults.patients.length > 0 && (
                  <SearchSection title="Patients">
                    {searchResults.patients.map((p) => (
                      <SearchRow key={p.id} label={p.fullName} sub={p.referenceNumber} onClick={() => { setGlobalSearchOpen(false); navigate(`/patients/${p.id}`); }} />
                    ))}
                  </SearchSection>
                )}
                {searchResults.appointments.length > 0 && (
                  <SearchSection title="Appointments">
                    {searchResults.appointments.map((a) => (
                      <SearchRow key={a.id} label={`${a.referenceNumber} — ${a.category}`} sub={`${a.date} ${a.startTime}`} onClick={() => { setGlobalSearchOpen(false); navigate('/appointments'); }} />
                    ))}
                  </SearchSection>
                )}
                {searchResults.dentists.length > 0 && (
                  <SearchSection title="Dentists & Specialists">
                    {searchResults.dentists.map((d) => (
                      <SearchRow key={d.id} label={d.name} sub={d.specialization} onClick={() => { setGlobalSearchOpen(false); navigate('/dentists'); }} />
                    ))}
                  </SearchSection>
                )}
                {searchResults.plans.length > 0 && (
                  <SearchSection title="Treatment Plans">
                    {searchResults.plans.map((t) => (
                      <SearchRow key={t.id} label={`${t.referenceNumber} — ${t.title}`} sub={t.status} onClick={() => { setGlobalSearchOpen(false); navigate('/treatment-plans'); }} />
                    ))}
                  </SearchSection>
                )}
                {searchResults.invoices.length > 0 && (
                  <SearchSection title="Invoices">
                    {searchResults.invoices.map((i) => (
                      <SearchRow key={i.id} label={i.referenceNumber} sub={i.status} onClick={() => { setGlobalSearchOpen(false); navigate('/billing'); }} />
                    ))}
                  </SearchSection>
                )}
                {searchResults.labCases.length > 0 && (
                  <SearchSection title="Dental Lab Cases">
                    {searchResults.labCases.map((l) => (
                      <SearchRow key={l.id} label={`${l.referenceNumber} — ${l.category}`} sub={l.status} onClick={() => { setGlobalSearchOpen(false); navigate('/dental-lab'); }} />
                    ))}
                  </SearchSection>
                )}
                {searchResults.inventory.length > 0 && (
                  <SearchSection title="Inventory">
                    {searchResults.inventory.map((it) => (
                      <SearchRow key={it.id} label={it.name} sub={`${it.sku} • Qty ${it.availableQuantity}`} onClick={() => { setGlobalSearchOpen(false); navigate('/inventory'); }} />
                    ))}
                  </SearchSection>
                )}
                {Object.values(searchResults).every((arr) => arr.length === 0) && (
                  <div className="py-6 text-center text-xs text-text-muted">No matching records found for “{searchQuery}”.</div>
                )}
              </div>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const SearchSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div>
    <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">{title}</div>
    <div className="divide-y divide-border/50 rounded-lg border border-border overflow-hidden">{children}</div>
  </div>
);

const SearchRow: React.FC<{ label: string; sub: string; onClick: () => void }> = ({ label, sub, onClick }) => (
  <button
    onClick={onClick}
    className="flex w-full items-center justify-between gap-2 bg-surface px-3 py-2 text-left text-xs hover:bg-surface-secondary"
  >
    <span className="font-semibold text-text-primary truncate">{label}</span>
    <span className="text-text-muted shrink-0 tabular-nums">{sub}</span>
  </button>
);
