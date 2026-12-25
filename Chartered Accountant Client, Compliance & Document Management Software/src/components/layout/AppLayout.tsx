import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { GlobalSearch } from './GlobalSearch';
import { DeveloperCredit } from '@/components/common/DeveloperCredit';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { BRANDING } from '@/constants/branding';

export function AppLayout() {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <Header />
        <main className="flex-1 p-4 sm:p-5 lg:p-6">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
        <footer className="no-print flex flex-col gap-1 border-t border-border bg-card px-4 py-2.5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-foreground">{BRANDING.shortName}</span>
            <span>•</span>
            <span>Frontend-only demo mode (IndexedDB local storage) — no real filings or confidential data.</span>
          </div>
          <DeveloperCredit />
        </footer>
      </div>
      <GlobalSearch />
    </div>
  );
}
