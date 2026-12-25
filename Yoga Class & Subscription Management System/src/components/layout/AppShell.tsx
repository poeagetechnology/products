import React, { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Plus,
  Bell,
  Sun,
  Moon,
  ClipboardCheck,
  UserCheck,
  Settings as SettingsIcon,
} from 'lucide-react'
import { db } from '@/database/db'
import { BRAND } from '@/config/brand'
import { NAV_GROUPS, QUICK_CREATE_ITEMS, findBreadcrumb } from '@/config/navigation'
import { ROLE_DEFINITIONS, ROLE_LIST, type RoleKey } from '@/config/roles'
import { useAppStore } from '@/stores/appStore'
import { formatDate } from '@/utils/format'
import { OfficialLogo, PoweredByAttribution } from './Logo'
import { GlobalSearch } from './GlobalSearch'
import { cn } from '@/lib/utils'

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()

  const activeBranchId = useAppStore((s) => s.activeBranchId)
  const setActiveBranchId = useAppStore((s) => s.setActiveBranchId)
  const activeRole = useAppStore((s) => s.activeRole)
  const setActiveRole = useAppStore((s) => s.setActiveRole)
  const theme = useAppStore((s) => s.theme)
  const toggleTheme = useAppStore((s) => s.toggleTheme)
  const collapsed = useAppStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)
  const mobileOpen = useAppStore((s) => s.mobileMenuOpen)
  const setMobileOpen = useAppStore((s) => s.setMobileMenuOpen)
  const setGlobalSearchOpen = useAppStore((s) => s.setGlobalSearchOpen)

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    overview: true,
    students: true,
    subscriptions: true,
    classes: true,
    programs: false,
    instructors: false,
    operations: false,
    billing: false,
    inventory: false,
    intelligence: false,
    admin: false,
  })
  const [quickMenuOpen, setQuickMenuOpen] = useState(false)

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? []
  const unreadCount = useLiveQuery(() => db.notifications.filter((n) => !n.isRead).count(), []) ?? 0

  const roleDef = ROLE_DEFINITIONS[activeRole]
  const visibleGroups = NAV_GROUPS.filter((g) => roleDef.allowedSections.includes(g.id))
  const breadcrumb = findBreadcrumb(location.pathname)
  const currentBranchLabel =
    activeBranchId === 'all'
      ? 'All Branches'
      : branches.find((b) => b.id === activeBranchId)?.city ?? 'Studio'

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const sidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-[var(--sidebar-bg)] text-[var(--sidebar-text)]">
      {/* Brand Header */}
      <div className={cn('h-16 flex items-center gap-3 px-4 border-b border-[var(--sidebar-border)] shrink-0', collapsed && !isMobile && 'justify-center px-2')}>
        <div className="h-9 w-9 rounded-[8px] bg-white/95 p-1 flex items-center justify-center shrink-0">
          <OfficialLogo className="h-full w-full" />
        </div>
        {(!collapsed || isMobile) && (
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#F2F7F1] leading-tight truncate">{BRAND.shortName}</p>
            <p className="text-[11px] text-[var(--sidebar-muted)] truncate">{BRAND.tagline}</p>
          </div>
        )}
        {isMobile && (
          <button onClick={() => setMobileOpen(false)} aria-label="Close navigation" className="p-1 text-[#F2F7F1]">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Branch Selector */}
      {(!collapsed || isMobile) && (
        <div className="px-3 py-3 border-b border-[var(--sidebar-border)]">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-[var(--sidebar-muted)] block mb-1 px-1">
            Active Studio
          </label>
          <select
            value={activeBranchId}
            onChange={(e) => setActiveBranchId(e.target.value)}
            className="w-full h-8 rounded-[8px] bg-white/10 border border-white/15 px-2.5 text-xs text-[#F2F7F1] focus:outline-none focus:border-[var(--sandstone)]"
          >
            <option value="all" className="text-[#29352D]">All Branches ({branches.length})</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id} className="text-[#29352D]">
                {b.city} Studio
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        {visibleGroups.map((group) => {
          const isOpen = expandedGroups[group.id] || (collapsed && !isMobile)
          return (
            <div key={group.id} className="mb-1">
              {(!collapsed || isMobile) && (
                <button
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--sidebar-muted)] hover:text-[#F2F7F1] transition-colors"
                >
                  <span className="truncate">{group.label}</span>
                  {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                </button>
              )}
              {isOpen && (
                <div className="space-y-0.5 mt-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    return (
                      <NavLink
                        key={item.path + item.label}
                        to={item.path}
                        end={item.path === '/subscriptions' || item.path === '/instructors' || item.path === '/staff'}
                        onClick={() => isMobile && setMobileOpen(false)}
                        title={collapsed && !isMobile ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium transition-colors',
                            collapsed && !isMobile && 'justify-center px-2',
                            isActive
                              ? 'bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-text)]'
                              : 'text-[var(--sidebar-text)] hover:bg-white/8 hover:text-[#F2F7F1]',
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      {/* Footer Attribution & Settings Shortcut */}
      <div className="p-3 border-t border-[var(--sidebar-border)] shrink-0 space-y-2">
        <div className={cn('flex items-center gap-2', collapsed && !isMobile && 'flex-col')}>
          <button
            onClick={() => {
              navigate('/settings')
              if (isMobile) setMobileOpen(false)
            }}
            className={cn(
              'flex items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-xs text-[var(--sidebar-text)] hover:bg-white/10 transition-colors flex-1',
              collapsed && !isMobile && 'justify-center p-2',
            )}
            title="Settings"
          >
            <SettingsIcon className="h-4 w-4 shrink-0" />
            {(!collapsed || isMobile) && <span>Settings</span>}
          </button>
          {!isMobile && (
            <button
              onClick={toggleSidebar}
              className="rounded-[8px] p-1.5 text-[var(--sidebar-muted)] hover:text-[#F2F7F1] hover:bg-white/10 transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          )}
        </div>
        {(!collapsed || isMobile) && (
          <div className="px-2 pt-1">
            <PoweredByAttribution dark />
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-200 border-r border-[var(--sidebar-border)] no-print',
          collapsed ? 'w-[72px]' : 'w-[256px]',
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-[272px] max-w-[85vw] h-full z-10 shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-200',
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-[256px]',
        )}
      >
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-[var(--surface)]/95 backdrop-blur-xs border-b border-[var(--border-color)] px-3 sm:px-6 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-[8px] hover:bg-[var(--surface-alt)] text-[var(--text-primary)]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden h-8 w-8 rounded-[6px] bg-white p-0.5 border border-[var(--border-color)] shrink-0">
              <OfficialLogo className="h-full w-full" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <span className="truncate hidden sm:inline">{breadcrumb.group}</span>
                <span className="hidden sm:inline">/</span>
                <span className="text-[var(--text-primary)] font-semibold truncate">{breadcrumb.label}</span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] hidden md:block">
                {currentBranchLabel} • {formatDate(new Date())}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Global Search Trigger */}
            <button
              onClick={() => setGlobalSearchOpen(true)}
              className="h-9 px-2.5 sm:px-3 rounded-[8px] border border-[var(--border-color)] bg-[var(--bg)] text-xs text-[var(--text-secondary)] hover:border-[var(--primary)]/50 flex items-center gap-2 transition-colors"
              title="Global Search (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search…</span>
              <kbd className="hidden xl:inline font-mono text-[10px] px-1 py-0.5 rounded bg-[var(--surface)] border border-[var(--border-color)]">
                Ctrl K
              </kbd>
            </button>

            {/* Quick Attendance Shortcut */}
            <button
              onClick={() => navigate('/classes/attendance')}
              className="hidden sm:inline-flex h-9 px-2.5 rounded-[8px] border border-[var(--border-color)] hover:bg-[var(--surface-alt)] text-xs font-medium text-[var(--text-primary)] items-center gap-1.5"
              title="Quick Attendance"
            >
              <ClipboardCheck className="h-3.5 w-3.5 text-[var(--primary)]" />
              <span className="hidden xl:inline">Attendance</span>
            </button>

            {/* Quick Create Dropdown */}
            <div className="relative">
              <button
                onClick={() => setQuickMenuOpen((v) => !v)}
                className="h-9 px-2.5 sm:px-3 rounded-[8px] bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Create</span>
              </button>
              {quickMenuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setQuickMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 rounded-[10px] border border-[var(--border-color)] bg-[var(--surface)] shadow-xl z-40 py-1.5">
                    {QUICK_CREATE_ITEMS.map((item) => (
                      <button
                        key={item.path}
                        onClick={() => {
                          setQuickMenuOpen(false)
                          navigate(item.path)
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-alt)]"
                      >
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
              className="relative h-9 w-9 rounded-[8px] border border-[var(--border-color)] hover:bg-[var(--surface-alt)] flex items-center justify-center text-[var(--text-primary)]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[var(--terracotta)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Theme Switch */}
            <button
              onClick={toggleTheme}
              className="h-9 w-9 rounded-[8px] border border-[var(--border-color)] hover:bg-[var(--surface-alt)] flex items-center justify-center text-[var(--text-primary)]"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* Role Switcher */}
            <div className="hidden md:flex items-center gap-1.5 pl-2 border-l border-[var(--border-color)]">
              <UserCheck className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
              <select
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as RoleKey)}
                aria-label="Switch demo role"
                className="h-8 rounded-[8px] border border-[var(--border-color)] bg-[var(--bg)] px-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)] max-w-[145px]"
              >
                {ROLE_LIST.map((r) => (
                  <option key={r.key} value={r.key}>{r.shortLabel} View</option>
                ))}
              </select>
            </div>
          </div>
        </header>

        {/* Demo Disclosure Strip */}
        <div className="px-3 sm:px-6 py-1.5 bg-[var(--secondary)] border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)] no-print">
          <span>{BRAND.demoDisclosure}</span>
          <span className="font-medium text-[var(--primary)]">Demo Role: {roleDef.label}</span>
        </div>

        {/* Main Content */}
        <main className="flex-1 p-3 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto min-w-0">
          {children}
        </main>

        {/* Mobile Bottom Quick Bar */}
        <div className="lg:hidden sticky bottom-0 z-20 h-14 bg-[var(--surface)] border-t border-[var(--border-color)] grid grid-cols-4 text-[11px] no-print">
          <button onClick={() => navigate('/today')} className="flex flex-col items-center justify-center gap-0.5 text-[var(--text-secondary)]">
            <ClipboardCheck className="h-4 w-4 text-[var(--primary)]" />
            <span>Today</span>
          </button>
          <button onClick={() => navigate('/classes/calendar')} className="flex flex-col items-center justify-center gap-0.5 text-[var(--text-secondary)]">
            <Search className="h-4 w-4 text-[var(--primary)]" />
            <span>Schedule</span>
          </button>
          <button onClick={() => navigate('/students')} className="flex flex-col items-center justify-center gap-0.5 text-[var(--text-secondary)]">
            <UserCheck className="h-4 w-4 text-[var(--primary)]" />
            <span>Students</span>
          </button>
          <button onClick={() => navigate('/subscriptions/renewals')} className="flex flex-col items-center justify-center gap-0.5 text-[var(--text-secondary)]">
            <Bell className="h-4 w-4 text-[var(--primary)]" />
            <span>Renewals</span>
          </button>
        </div>
      </div>

      <GlobalSearch />
    </div>
  )
}
