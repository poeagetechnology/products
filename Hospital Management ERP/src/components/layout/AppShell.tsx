import React from 'react';
import { DemoEnvironmentNotice } from '@/components/branding/BrandLogo';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';
import { GlobalSearch } from './GlobalSearch';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground print:h-auto print:overflow-visible">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col h-full overflow-hidden print:h-auto print:overflow-visible">
        <TopHeader />
        <div className="shrink-0 border-b border-border/60 bg-card/60 px-3 md:px-6 py-1.5 no-print">
          <DemoEnvironmentNotice compact />
        </div>
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-4 md:p-6 min-w-0 print:overflow-visible">
          <ErrorBoundary>{children}</ErrorBoundary>
        </main>
      </div>
      <GlobalSearch />
    </div>
  );
};
