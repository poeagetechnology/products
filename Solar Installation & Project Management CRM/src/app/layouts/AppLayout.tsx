import { Outlet } from 'react-router-dom';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { GlobalSearchModal } from '@/components/layout/GlobalSearchModal';
import { DeveloperCredit } from '@/components/branding/BrandLogo';
import { BRAND } from '@/config/brand';

export function AppLayout() {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <AppSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <AppHeader />
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto min-w-0">
          <Outlet />
        </main>
        <footer className="border-t px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground bg-card/50 no-print">
          <span className="text-center sm:text-left">{BRAND.demoNotice}</span>
          <DeveloperCredit />
        </footer>
      </div>
      <GlobalSearchModal />
    </div>
  );
}
