import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { NAVIGATION_GROUPS } from '@/config/navigation';
import { ROLES } from '@/config/roles';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { cn } from '@/utils/cn';

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const IconComp = (Icons as any)[name] || Icons.Circle;
  return <IconComp className={className} />;
}

export function AppSidebar() {
  const location = useLocation();
  const {
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    currentRole,
    selectedBranchId,
    setSelectedBranchId,
  } = useAppStore();

  const roleDef = ROLES[currentRole];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const leadCount = useLiveQuery(() => db.leads.where('status').anyOf(['New', 'Contacted', 'Assessment Pending']).count(), []) ?? 0;
  const activeProjCount = useLiveQuery(() => db.installationProjects.where('status').noneOf(['Completed', 'Cancelled']).count(), []) ?? 0;
  const openServiceCount = useLiveQuery(() => db.serviceRequests.where('status').anyOf(['Open', 'Awaiting Assignment']).count(), []) ?? 0;
  const overdueInvCount = useLiveQuery(() => db.invoices.where('status').equals('Overdue').count(), []) ?? 0;
  const unreadNotifCount = useLiveQuery(() => db.notifications.filter((n) => !n.isRead && !n.isDismissed).count(), []) ?? 0;

  const badgeMap: Record<string, number> = {
    leads: leadCount,
    projects: activeProjCount,
    services: openServiceCount,
    overdueInvoices: overdueInvCount,
    notifications: unreadNotifCount,
  };

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    sales: true,
    projects: true,
    inventory: false,
    service: false,
    finance: true,
    workforce: false,
    intelligence: false,
    system: true,
  });

  const visibleGroups = NAVIGATION_GROUPS.filter((g) => roleDef.allowedGroups.includes(g.key));

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const sidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-3.5 h-16 border-b border-sidebar-border shrink-0">
        <NavLink to="/dashboard" className="min-w-0" onClick={() => isMobile && setMobileMenuOpen(false)}>
          <BrandLogo
            size={sidebarCollapsed && !isMobile ? 'sm' : 'md'}
            showText={!sidebarCollapsed || isMobile}
            subtitle="Project & Solar CRM"
            lightText
          />
        </NavLink>
        {isMobile ? (
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-md text-[#8FA99A] hover:text-white hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={toggleSidebar}
            className="p-1.5 rounded-md text-[#8FA99A] hover:text-white hover:bg-white/10 hidden lg:inline-flex"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Branch Selector */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="px-3 py-2.5 border-b border-sidebar-border shrink-0">
          <label className="text-[10px] uppercase tracking-wider text-sidebar-muted font-medium block mb-1">
            Active Branch
          </label>
          <select
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            className="w-full h-8 rounded-md bg-white/10 border border-white/15 text-xs text-white px-2 focus:outline-none focus:ring-1 focus:ring-[#E9A82D]"
          >
            <option value="all" className="bg-[#102E27] text-white">All Branches ({branches.length})</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id} className="bg-[#102E27] text-white">
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-2" aria-label="Main navigation">
        {visibleGroups.map((group) => {
          const isExpanded = expandedGroups[group.key] || group.items.some((it) => location.pathname.startsWith(it.path));
          return (
            <div key={group.key}>
              {!sidebarCollapsed || isMobile ? (
                <button
                  onClick={() => toggleGroup(group.key)}
                  className="w-full flex items-center justify-between px-2 py-1 text-[10px] uppercase tracking-wider font-semibold text-sidebar-muted hover:text-white transition-colors"
                >
                  <span className="truncate">{group.label}</span>
                  {isExpanded ? <ChevronDown className="h-3 w-3 shrink-0" /> : <ChevronRight className="h-3 w-3 shrink-0" />}
                </button>
              ) : (
                <div className="border-t border-sidebar-border my-1.5" />
              )}

              {(isExpanded || (sidebarCollapsed && !isMobile)) && (
                <div className="mt-0.5 space-y-0.5">
                  {group.items.map((item) => {
                    const badgeVal = item.badgeKey ? badgeMap[item.badgeKey] : 0;
                    return (
                      <NavLink
                        key={item.id}
                        to={item.path}
                        onClick={() => isMobile && setMobileMenuOpen(false)}
                        title={sidebarCollapsed && !isMobile ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors duration-150',
                            sidebarCollapsed && !isMobile && 'justify-center px-1.5',
                            isActive
                              ? 'bg-sidebar-active text-sidebar-active-fg font-semibold'
                              : 'text-sidebar-foreground/85 hover:bg-white/10 hover:text-white'
                          )
                        }
                      >
                        <DynamicIcon name={item.icon} className="h-4 w-4 shrink-0" />
                        {(!sidebarCollapsed || isMobile) && (
                          <>
                            <span className="truncate flex-1">{item.label}</span>
                            {badgeVal > 0 && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-[#E9A82D]/20 text-[#F7C65C] tabular-nums">
                                {badgeVal}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer Attribution */}
      <div className="px-3.5 py-3 border-t border-sidebar-border shrink-0">
        {!sidebarCollapsed || isMobile ? (
          <div className="flex flex-col gap-0.5">
            <DeveloperCredit light />
            <span className="text-[10px] text-sidebar-muted/75">Demo v1.0.0 • Local Storage</span>
          </div>
        ) : (
          <a
            href="https://poeagetechnology.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex justify-center text-[10px] font-bold text-[#E9A82D]"
            title="Powered by Poeage"
          >
            Poeage
          </a>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-all duration-200 h-screen sticky top-0',
          sidebarCollapsed ? 'w-[72px]' : 'w-[260px]'
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-[275px] max-w-[85vw] h-full z-10">{sidebarContent(true)}</div>
        </div>
      )}
    </>
  );
}
