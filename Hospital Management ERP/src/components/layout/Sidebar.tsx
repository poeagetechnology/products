import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import * as LucideIcons from 'lucide-react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { NAVIGATION_GROUPS } from '@/config/navigation';
import { BrandLogo, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { useAppContext } from '@/hooks/useAppContext';
import { useUIStore } from '@/stores/uiStore';
import { cn } from '@/utils/cn';

function renderLucideIcon(name: string, className?: string) {
  const Icon = (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[
    name
  ];
  return Icon ? <Icon className={className} /> : <LucideIcons.CircleDot className={className} />;
}

export const Sidebar: React.FC = () => {
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const mobileNavOpen = useUIStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useUIStore((s) => s.setMobileNavOpen);
  const { can } = useAppContext();
  const location = useLocation();

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (id: string) =>
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  const navContent = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;
    return (
      <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground select-none">
        <div
          className={cn(
            'flex h-16 items-center border-b border-white/10 px-3 shrink-0',
            isCompact ? 'justify-center' : 'justify-between'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo compact={isCompact} surface="dark" />
            {!isCompact && (
              <div className="min-w-0">
                <div className="font-heading text-sm font-bold tracking-tight text-white truncate">
                  Poeage Hospital ERP
                </div>
                <div className="text-[10px] text-slate-300/80 truncate">
                  Connected Operations
                </div>
              </div>
            )}
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close navigation drawer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav
          aria-label="Main hospital navigation"
          className="sidebar-scroll flex-1 overflow-y-auto px-2.5 py-3 space-y-3"
        >
          {NAVIGATION_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => can(item.module, 'view'));
            if (visibleItems.length === 0) return null;
            const isGroupCollapsed = collapsedGroups[group.id] ?? false;

            return (
              <div key={group.id}>
                {!isCompact && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="mb-1 flex w-full items-center justify-between px-2 py-1 text-[10px] font-semibold tracking-wider text-slate-400 hover:text-slate-200"
                  >
                    <span>{group.label}</span>
                    {isGroupCollapsed ? (
                      <ChevronRight className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                )}

                {(!isGroupCollapsed || isCompact) && (
                  <ul className="space-y-0.5">
                    {visibleItems.map((item) => {
                      const basePath = item.path.split('?')[0];
                      const active =
                        item.path === '/'
                          ? location.pathname === '/'
                          : location.pathname === basePath &&
                            (!item.path.includes('?') || location.search === `?${item.path.split('?')[1]}`);

                      return (
                        <li key={item.id}>
                          <NavLink
                            to={item.path}
                            onClick={() => isMobile && setMobileNavOpen(false)}
                            title={isCompact ? item.label : undefined}
                            className={cn(
                              'flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium transition-colors',
                              isCompact && 'justify-center px-2',
                              active
                                ? 'bg-sidebar-active text-white shadow-sm'
                                : 'text-slate-300 hover:bg-white/10 hover:text-white'
                            )}
                          >
                            {renderLucideIcon(item.iconName, 'h-4 w-4 shrink-0')}
                            {!isCompact && <span className="truncate">{item.label}</span>}
                          </NavLink>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-3 py-2.5 text-center shrink-0">
          {isCompact ? (
            <a
              href="https://poeagetechnology.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-semibold text-[#42C0BF] hover:underline"
              title="Powered by Poeage"
            >
              L1
            </a>
          ) : (
            <PoweredByPoeage lightText />
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col shrink-0 border-r border-border/40 transition-[width] duration-200 h-full overflow-hidden no-print',
          collapsed ? 'w-[72px]' : 'w-[258px]'
        )}
      >
        {navContent(false)}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[268px] max-w-[85vw] h-full shadow-2xl">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
