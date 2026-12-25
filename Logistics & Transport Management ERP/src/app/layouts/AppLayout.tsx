import { useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  UserCircle2,
  X,
  Building2,
} from 'lucide-react'
import { BrandLogo } from '@/components/branding/BrandLogo'
import { DeveloperCredit } from '@/components/branding/DeveloperCredit'
import { DynamicIcon } from '@/components/navigation/DynamicIcon'
import { CommandPalette } from '@/components/navigation/CommandPalette'
import { NAV_GROUPS, FLAT_NAV_ITEMS } from '@/config/navigation'
import { ROLES, getRoleById, type RoleId } from '@/config/roles'
import { useAppStore } from '@/stores/appStore'
import { db } from '@/database/db'
import { cn } from '@/utils/cn'

export function AppLayout() {
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    selectedBranchId,
    setSelectedBranchId,
    activeRoleId,
    setActiveRoleId,
    activeUserName,
    setCommandPaletteOpen,
    dateRangeDays,
    setDateRangeDays,
  } = useAppStore()

  const location = useLocation()
  const navigate = useNavigate()
  const [quickOpen, setQuickOpen] = useState(false)

  const branches = useLiveQuery(() => db.branches.toArray(), [], [])
  const unreadNotifications = useLiveQuery(
    () => db.notifications.filter((n) => !n.read).count(),
    [],
    0
  )
  const openExceptions = useLiveQuery(
    () => db.exceptions.where('status').equals('open').count(),
    [],
    0
  )

  useEffect(() => {
    const root = document.documentElement
    const apply = (mode: 'light' | 'dark') => {
      root.classList.toggle('dark', mode === 'dark')
    }
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      apply(mq.matches ? 'dark' : 'light')
      const handler = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light')
      mq.addEventListener('change', handler)
      return () => mq.removeEventListener('change', handler)
    }
    apply(theme)
    return undefined
  }, [theme])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname, setMobileMenuOpen])

  const currentNav = useMemo(() => {
    return (
      FLAT_NAV_ITEMS.find((n) => n.path === location.pathname) ??
      FLAT_NAV_ITEMS.find((n) => n.path !== '/' && location.pathname.startsWith(n.path))
    )
  }, [location.pathname])

  const activeRole = getRoleById(activeRoleId)

  const badges: Record<string, number> = {
    unreadNotifications,
    openExceptions,
  }

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-[#17283B] text-[#D8E3EE] select-none">
      {/* Brand header */}
      <div
        className={cn(
          'flex items-center h-14 px-3 border-b border-white/10 shrink-0',
          collapsed ? 'justify-center' : 'justify-between'
        )}
      >
        <BrandLogo
          variant={collapsed ? 'icon' : 'full'}
          className="text-white"
        />
        {!collapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md hover:bg-white/10 text-[#D8E3EE]/80 cursor-pointer"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto sidebar-scroll py-2 px-2 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className="px-2.5 mb-1 text-[10px] font-semibold uppercase tracking-widest text-[#9BB0C5]">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const badgeCount = item.badgeKey ? badges[item.badgeKey] : 0
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[12.5px] font-medium transition-colors',
                        collapsed ? 'justify-center' : 'justify-between',
                        isActive
                          ? 'bg-[#2C4158] text-white shadow-xs border-l-2 border-[#C95618]'
                          : 'text-[#D8E3EE]/85 hover:bg-white/8 hover:text-white'
                      )
                    }
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <DynamicIcon name={item.icon} className="w-4 h-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!collapsed && badgeCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-[#C95618] text-white text-[10px] font-semibold tabular-nums">
                        {badgeCount}
                      </span>
                    )}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Expand button when collapsed */}
      {collapsed ? (
        <div className="p-2 border-t border-white/10 flex justify-center">
          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-md hover:bg-white/10 text-[#D8E3EE] cursor-pointer"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="px-3 py-2.5 border-t border-white/10 bg-[#122030]">
          <DeveloperCredit subtle={false} className="text-[#B8CADC]" />
        </div>
      )}
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[var(--color-bg)] text-[var(--color-text)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-200 border-r border-black/15 no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]'
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-[264px] z-50 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 z-10 p-1.5 rounded-md bg-white/10 text-white"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-200',
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[264px]'
        )}
      >
        {/* Sticky Header */}
        <header className="sticky top-0 z-20 h-14 flex items-center justify-between gap-2 px-3 md:px-5 bg-[var(--color-card)] border-b border-[var(--color-border)] no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md hover:bg-[var(--color-surface)] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo variant="icon" />
            </div>
            <div className="hidden sm:flex items-center gap-1.5 text-[12px] text-[var(--color-text-muted)] truncate">
              <span className="font-medium text-[var(--color-text-secondary)]">
                {currentNav?.group ?? 'CONTROL TOWER'}
              </span>
              <span>/</span>
              <span className="font-semibold text-[var(--color-text)] truncate">
                {currentNav?.label ?? 'Dashboard'}
              </span>
            </div>
            <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded bg-[#DDA33E]/15 text-[#9B6B12] dark:text-[#F0BA5D] border border-[#DDA33E]/30 text-[10px] font-semibold tracking-wide">
              DEMO MODE
            </span>
          </div>

          <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
            {/* Search trigger */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="inline-flex items-center gap-2 h-8 px-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] hover:bg-[var(--color-surface)] text-[12px] text-[var(--color-text-muted)] cursor-pointer"
              aria-label="Open global search"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Search…</span>
              <kbd className="hidden md:inline-block px-1 py-0.5 text-[10px] rounded bg-[var(--color-card)] border border-[var(--color-border)]">
                ⌘K
              </kbd>
            </button>

            {/* Branch selector */}
            <div className="hidden md:flex items-center gap-1 h-8 px-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]">
              <Building2 className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                aria-label="Select branch"
                className="bg-transparent text-[12px] font-medium text-[var(--color-text)] focus:outline-none cursor-pointer"
              >
                <option value="all">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.city}
                  </option>
                ))}
              </select>
            </div>

            {/* Reporting Period */}
            <select
              value={dateRangeDays}
              onChange={(e) => setDateRangeDays(Number(e.target.value) as 7 | 30 | 90 | 365)}
              aria-label="Reporting period"
              className="hidden xl:block h-8 px-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] text-[12px] font-medium text-[var(--color-text)] focus:outline-none cursor-pointer"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last 12 months</option>
            </select>

            {/* Quick create */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickOpen((o) => !o)}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md bg-[#C95618] hover:bg-[#A84412] text-white text-[12px] font-medium transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New</span>
              </button>
              {quickOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setQuickOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-48 poeage-card shadow-xl p-1 z-40 animate-poeage-in">
                    {[
                      { label: 'Shipment Booking', path: '/bookings' },
                      { label: 'Freight Quotation', path: '/quotations' },
                      { label: 'Customer Enquiry', path: '/enquiries' },
                      { label: 'Plan Transport Trip', path: '/trip-planning' },
                      { label: 'Load Planner', path: '/load-planning' },
                      { label: 'Freight Invoice', path: '/invoices' },
                    ].map((act) => (
                      <button
                        key={act.path}
                        type="button"
                        onClick={() => {
                          navigate(act.path)
                          setQuickOpen(false)
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded text-[12.5px] hover:bg-[var(--color-surface)] text-[var(--color-text)] cursor-pointer"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative inline-flex items-center justify-center w-8 h-8 rounded-md hover:bg-[var(--color-surface)] text-[var(--color-text-secondary)] cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#C95618] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="inline-flex items-center justify-center w-8 h-8 rounded-md hover:bg-[var(--color-surface)] text-[var(--color-text-secondary)] cursor-pointer"
              aria-label="Toggle light or dark theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Simulated Role Switcher */}
            <div className="hidden lg:flex items-center gap-1.5 pl-2 ml-1 border-l border-[var(--color-border)]">
              <UserCircle2 className="w-5 h-5 text-[var(--color-secondary)] shrink-0" />
              <div className="leading-none">
                <div className="text-[11px] font-medium text-[var(--color-text)] truncate max-w-[120px]">
                  {activeUserName.split(' (')[0]}
                </div>
                <select
                  value={activeRoleId}
                  onChange={(e) => setActiveRoleId(e.target.value as RoleId)}
                  aria-label="Simulated role switcher"
                  className="bg-transparent text-[10px] text-[var(--color-text-muted)] focus:outline-none cursor-pointer"
                >
                  {ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.shortLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 md:p-5 lg:p-6 max-w-[1600px] w-full mx-auto min-w-0">
          <div className="animate-poeage-in">
            <Outlet />
          </div>
        </main>

        {/* Compact Footer */}
        <footer className="px-5 py-3 border-t border-[var(--color-border)] bg-[var(--color-card)]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[var(--color-text-muted)] no-print">
          <div>
            Poeage FreightFlow · Active Role:{' '}
            <span className="font-medium text-[var(--color-text-secondary)]">
              {activeRole.name}
            </span>{' '}
            (Simulated frontend permissions) · Fictional demonstration records only
          </div>
          <DeveloperCredit />
        </footer>
      </div>

      <CommandPalette />
    </div>
  )
}
