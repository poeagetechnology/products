import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from '@/app/router';
import { seedDatabaseIfEmpty } from '@/database/seed/seedData';
import { useAppStore } from '@/stores/appStore';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { BRAND } from '@/config/brand';

export function App() {
  const { theme } = useAppStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (dark: boolean) => root.classList.toggle('dark', dark);
    if (theme === 'dark') apply(true);
    else if (theme === 'light') apply(false);
    else {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches);
      const handler = (e: MediaQueryListEvent) => apply(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [theme]);

  useEffect(() => {
    let mounted = true;
    seedDatabaseIfEmpty()
      .catch((err) => console.error('Database seed error:', err))
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#102E27] text-white gap-4 p-6">
        <BrandLogo size="lg" />
        <div className="text-center space-y-1">
          <h1 className="font-heading text-xl font-semibold tracking-tight">{BRAND.shortName}</h1>
          <p className="text-xs text-[#E9A82D]">{BRAND.tagline}</p>
        </div>
        <div className="h-1 w-40 rounded-full bg-white/15 overflow-hidden">
          <div className="h-full w-1/2 bg-[#E9A82D] animate-pulse rounded-full" />
        </div>
        <DeveloperCredit light />
      </div>
    );
  }

  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton />
    </>
  );
}
export default App;
