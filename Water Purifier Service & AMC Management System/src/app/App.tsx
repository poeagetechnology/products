import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from './router';
import { seedDatabase } from '@/database/seed';
import { useUIStore } from '@/stores/uiStore';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { BRAND } from '@/config/brand';

export function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const theme = useUIStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const dark =
        theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
    };
    applyTheme();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    seedDatabase()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to initialize local database.');
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background text-foreground text-center">
        <BrandLogo size="lg" />
        <h1 className="font-heading text-lg font-semibold mt-4">Unable to open local database</h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-md">{error}</p>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F3F8FB] dark:bg-[#0D1922] text-foreground p-6">
        <BrandLogo size="lg" />
        <div className="text-center">
          <div className="font-heading font-semibold text-lg text-[#102C3E] dark:text-[#EDF7FA]">{BRAND.shortName}</div>
          <div className="text-xs text-muted-foreground mt-0.5">{BRAND.tagline}</div>
        </div>
        <div className="h-1 w-40 rounded-full bg-border overflow-hidden">
          <div className="h-full w-2/3 bg-[#0B9DAD] animate-pulse rounded-full" />
        </div>
        <div className="text-xs text-muted-foreground">Preparing local demonstration database...</div>
        <DeveloperCredit />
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
