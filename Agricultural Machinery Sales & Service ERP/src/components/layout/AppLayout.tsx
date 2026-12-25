import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { ApplicationSidebar } from './ApplicationSidebar';
import { ApplicationHeader } from './ApplicationHeader';
import { GlobalSearch } from '@/components/common/GlobalSearch';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { useUIStore } from '@/stores/uiStore';
import { BRAND } from '@/config/brand';

export function AppLayout() {
  const { theme, tableDensity, globalSearchOpen, setGlobalSearchOpen } = useUIStore();

  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: 'light' | 'dark') => {
      root.classList.toggle('dark', mode === 'dark');
    };
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches ? 'dark' : 'light');
      const listener = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light');
      mq.addEventListener('change', listener);
      return () => mq.removeEventListener('change', listener);
    }
    apply(theme);
  }, [theme]);

  return (
    <div className="flex min-h-screen bg-background text-foreground" data-density={tableDensity}>
      <ApplicationSidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <ApplicationHeader />
        {/* Subtle Demonstration Environment Notice */}
        <div className="flex items-center justify-between gap-2 border-b border-border bg-warm px-3.5 md:px-5 py-1 text-[11px] font-medium text-[#704A00] dark:text-[#F4BE4F] no-print">
          <span className="truncate">{BRAND.demoBanner}</span>
          <span className="hidden sm:inline shrink-0 text-[10px] opacity-80">Simulated roles · No live telemetry or payments</span>
        </div>
        <main className="flex-1 px-3.5 py-4 md:px-6 md:py-5 min-w-0 overflow-x-hidden">
          <Outlet />
        </main>
        <footer className="border-t border-border bg-surface px-4 md:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11px] text-text-muted no-print">
          <span>
            {BRAND.fullName} · {BRAND.productTagline}
          </span>
          <DeveloperCredit />
        </footer>
      </div>
      <GlobalSearch open={globalSearchOpen} onOpenChange={setGlobalSearchOpen} />
    </div>
  );
}
