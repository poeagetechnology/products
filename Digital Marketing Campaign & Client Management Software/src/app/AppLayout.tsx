import { Outlet } from 'react-router-dom';
import { Info } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { GlobalSearch } from '@/components/layout/GlobalSearch';

export function AppLayout() {
  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <Header />
        {/* Compact Demonstration Environment Notice */}
        <div className="flex items-center gap-2 border-b border-border bg-[#FFF0EC] dark:bg-[#2F2127] px-4 py-1.5 text-[11px] font-medium text-[#7C2D12] dark:text-[#FFCDD2] no-print">
          <Info className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="truncate">{BRAND.demoNotice}</span>
        </div>
        <main className="flex-1 p-4 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
      <GlobalSearch />
    </div>
  );
}
