import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from '@/app/router';
import { seedDatabase } from '@/database/seed';
import { useAppStore } from '@/stores/useAppStore';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { BRAND } from '@/config/brand';

export function App() {
  const theme = useAppStore((s) => s.theme);
  const [ready, setReady] = useState(false);

  // Sync light / dark / system theme class
  useEffect(() => {
    const root = document.documentElement;
    const apply = (dark: boolean) => {
      root.classList.toggle('dark', dark);
    };
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches);
      const handler = (e: MediaQueryListEvent) => apply(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    apply(theme === 'dark');
  }, [theme]);

  // Initialize idempotent IndexedDB seed dataset
  useEffect(() => {
    let mounted = true;
    seedDatabase(false)
      .catch((err) => console.error('Seed init failed:', err))
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6">
        <BrandLogo size="lg" />
        <p className="text-[13px] text-muted-foreground">{BRAND.productTagline}</p>
        <div className="h-1.5 w-48 overflow-hidden rounded-full bg-secondary">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
        </div>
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
export default App;
