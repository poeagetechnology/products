import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Menu,
  X,
  Search,
  Bell,
  Sun,
  Moon,
  ChevronDown,
  ChevronRight,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
} from 'lucide-react'
import { BRAND } from '@/config/brand'
import { NAV_GROUPS } from '@/config/navigation'
import { ROLES, ROLE_MAP, canAccessModule, type RoleId } from '@/config/roles'
import { useAppStore } from '@/store/useAppStore'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { BrandLogo } from '@/components/common/BrandLogo'
import { DeveloperCredit } from '@/components/common/DeveloperCredit'
import { GlobalSearch } from '@/components/common/GlobalSearch'
import { cn, getInitials } from '@/utils/format'

export function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const {
    theme, setTheme,
    sidebarCollapsed, toggleSidebar,
    activeRole, setActiveRole,
    activeCampusId, setActiveCampusId,
    activeAcademicYearId, setActiveAcademicYearId,
  } = useAppStore()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    admissions: true,
    students: true,
    academics: false,
    examinations: false,
    finance: false,
  })

  const campuses = useLiveQuery(() => db.campuses.toArray(), []) || []
  const academicYears = useLiveQuery(() => db.academicYears.toArray(), []) || []
  const institution = useLiveQuery(() => db.institutions.get(BRAND.defaultInstitution.id), [])
  const pendingApprovals = useLiveQuery(() => db.approvalRequests.where('status').equals('Pending').count(), []) ?? 0
  const recentAnnouncements = useLiveQuery(() => db.announcements.orderBy('publishedDate').reverse().limit(5).toArray(), []) || []

  const roleInfo = ROLE_MAP[activeRole]

  // Apply theme class to html element
  useEffect(() => {
    const root = document.documentElement
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const isDark = theme === 'dark' || (theme === 'system' && prefersDark)
    root.classList.toggle('dark', isDark)
  }, [theme])

  // Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const visibleGroups = NAV_GROUPS.filter((g) => canAccessModule(activeRole, g.moduleKey))

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleRoleChange = (newRole: RoleId) => {
    setActiveRole(newRole)
    const def = ROLE_MAP[newRole]
    if (def?.defaultRoute) navigate(def.defaultRoute)
  }

  const breadcrumb = location.pathname
    .split('/')
    .filter(Boolean)
    .map((s) => s.replace(/-/g, ' '))

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[var(--sidebar)] border-r border-[var(--border)]">
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-3.5">
        <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size="sm" />
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-[#193B60] dark:text-white">
                {BRAND.productShortName}
              </div>
              <div className="truncate text-[10px] font-medium text-[var(--text-secondary)]">
                {institution?.shortName || BRAND.defaultInstitution.shortName}
              </div>
            </div>
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--elevated)]"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Campus Switcher in Sidebar */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="border-b border-[var(--border)] px-3 py-2.5">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Campus Scope
          </label>
          <select
            value={activeCampusId}
            onChange={(e) => setActiveCampusId(e.target.value)}
            aria-label="Select campus"
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">All Campuses</option>
            {campuses.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-1" aria-label="Main navigation">
        {visibleGroups.map((group) => {
          const Icon = group.icon
          const isOpen = !!openGroups[group.id] || group.items.some((it) => location.pathname === it.path)
          const singleItem = group.items.length === 1

          if (sidebarCollapsed && !isMobile) {
            return (
              <Link
                key={group.id}
                to={group.items[0].path}
                title={group.label}
                className={cn(
                  'flex h-9 w-full items-center justify-center rounded-lg transition-colors',
                  group.items.some((it) => location.pathname.startsWith(it.path))
                    ? 'bg-indigo-600 text-white'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--elevated)] hover:text-[var(--text-primary)]',
                )}
              >
                <Icon className="h-4 w-4" />
              </Link>
            )
          }

          if (singleItem) {
            const it = group.items[0]
            const active = location.pathname === it.path
            return (
              <Link
                key={group.id}
                to={it.path}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--elevated)] hover:text-[var(--text-primary)]',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{it.label}</span>
              </Link>
            )
          }

          return (
            <div key={group.id}>
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] hover:bg-[var(--elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <span className="flex items-center gap-2 truncate">
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{group.label}</span>
                </span>
                {isOpen ? <ChevronDown className="h-3 w-3 shrink-0" /> : <ChevronRight className="h-3 w-3 shrink-0" />}
              </button>
              {isOpen && (
                <div className="mt-0.5 ml-4 space-y-0.5 border-l border-[var(--border)] pl-2.5">
                  {group.items.map((it) => {
                    const active = location.pathname === it.path
                    return (
                      <Link
                        key={it.path}
                        to={it.path}
                        className={cn(
                          'flex items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors',
                          active
                            ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--elevated)] hover:text-[var(--text-primary)]',
                        )}
                      >
                        <span className="truncate">{it.label}</span>
                        {it.path === '/approvals' && pendingApprovals > 0 && (
                          <span className="rounded-full bg-purple-600 px-1.5 text-[10px] font-bold text-white">
                            {pendingApprovals}
                          </span>
                        )}
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      {/* Session & Developer Credit */}
      <div className="border-t border-[var(--border)] p-3">
        {(!sidebarCollapsed || isMobile) && (
          <>
            <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-[var(--elevated)] p-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#193B60] text-[11px] font-bold text-white">
                {getInitials(roleInfo.demoUserName)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {roleInfo.demoUserName}
                </p>
                <p className="truncate text-[10px] text-[var(--text-secondary)]">
                  {roleInfo.name}
                </p>
              </div>
            </div>
            <DeveloperCredit compact />
          </>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen w-full bg-[var(--bg)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden shrink-0 lg:block transition-all duration-200 sticky top-0 h-screen',
          sidebarCollapsed ? 'w-16' : 'w-64',
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent(true)}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)]/95 px-3 backdrop-blur-sm sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--elevated)] lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              className="hidden rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--elevated)] lg:inline-flex cursor-pointer"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
            <div className="hidden items-center gap-1.5 text-xs text-[var(--text-secondary)] md:flex truncate">
              <span className="font-semibold text-[#193B60] dark:text-sky-300">Poeage Campus360</span>
              {breadcrumb.map((b, i) => (
                <span key={i} className="flex items-center gap-1.5 capitalize">
                  <span>/</span>
                  <span className={i === breadcrumb.length - 1 ? 'font-medium text-[var(--text-primary)]' : ''}>
                    {b}
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search...</span>
              <kbd className="hidden rounded border border-[var(--border)] bg-[var(--surface)] px-1 text-[10px] font-mono sm:inline">
                Ctrl+K
              </kbd>
            </button>

            {/* Academic Year Selector */}
            <select
              value={activeAcademicYearId}
              onChange={(e) => setActiveAcademicYearId(e.target.value)}
              aria-label="Academic year"
              className="hidden rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2 py-1.5 text-xs font-medium text-[var(--text-primary)] xl:block"
            >
              {academicYears.map((y) => (
                <option key={y.id} value={y.id}>AY {y.label}</option>
              ))}
            </select>

            {/* Demo Role Switcher */}
            <div className="relative flex items-center">
              <Shield className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <select
                value={activeRole}
                onChange={(e) => handleRoleChange(e.target.value as RoleId)}
                aria-label="Switch demonstration role"
                className="max-w-[140px] sm:max-w-[175px] rounded-lg border border-indigo-200 bg-indigo-50/70 py-1.5 pl-7 pr-2 text-xs font-semibold text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            {/* Quick Create */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setQuickOpen((v) => !v); setNotifOpen(false) }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#193B60] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#1e4a79] cursor-pointer"
                title="Quick actions"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick</span>
              </button>
              {quickOpen && (
                <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl z-40">
                  {[
                    { label: 'Register Student', path: '/students/new' },
                    { label: 'New Admission', path: '/admissions/applications/new' },
                    { label: 'Record Attendance', path: '/attendance' },
                    { label: 'Collect Fees', path: '/finance/collections' },
                    { label: 'Create Exam', path: '/examinations/schedule' },
                    { label: 'Post Announcement', path: '/communication' },
                  ].map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => { navigate(item.path); setQuickOpen(false) }}
                      className="flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--elevated)] cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setNotifOpen((v) => !v); setQuickOpen(false) }}
                className="relative rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--elevated)] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {pendingApprovals > 0 && (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-xl z-40">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">Notifications</span>
                    <button
                      type="button"
                      onClick={() => { navigate('/approvals'); setNotifOpen(false) }}
                      className="text-[11px] font-medium text-indigo-600 hover:underline cursor-pointer"
                    >
                      {pendingApprovals} pending approvals
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {recentAnnouncements.map((a) => (
                      <div key={a.id} className="rounded-lg bg-[var(--elevated)] p-2">
                        <p className="text-xs font-semibold text-[var(--text-primary)]">{a.title}</p>
                        <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">{a.category} • {a.publishedDate}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--elevated)] cursor-pointer"
              aria-label="Toggle theme"
              title="Toggle light/dark theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-5 lg:p-6">
          <Outlet />
        </main>

        {/* Subtle Footer */}
        <footer className="no-print border-t border-[var(--border)] px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
          <span>
            {BRAND.productName} v{BRAND.version} • Demo Environment (Browser IndexedDB)
          </span>
          <DeveloperCredit />
        </footer>
      </div>

      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  )
}
