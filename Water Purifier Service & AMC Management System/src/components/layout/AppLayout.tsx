import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { GlobalSearch } from './GlobalSearch';
import { BRAND } from '@/config/brand';

export function AppLayout() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Header />
        {/* Subtle Demo Notice Strip */}
        <div className="bg-[#EAF4F8] dark:bg-[#153A44] border-b border-border px-4 py-1 text-[11px] text-[#145C78] dark:text-[#62CEE3] flex items-center justify-between gap-2 shrink-0 no-print">
          <span className="truncate font-medium">{BRAND.demoNotice}</span>
          <span className="hidden sm:inline text-muted-foreground shrink-0">
            Simulated roles &amp; offline IndexedDB
          </span>
        </div>
        <main className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 sm:py-5">
          <div className="max-w-[1600px] mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>
      <GlobalSearch />
    </div>
  );
}
