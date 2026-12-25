import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ensureDatabaseSeeded } from '@/database/seed/seedData';
import { useAppStore } from '@/stores/appStore';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { BrandLogo, PoweredByAttribution } from '@/components/ui/BrandLogo';
import { BRAND } from '@/config/brand';
import { AppRouter } from './router';

export function App() {
  const theme = useAppStore((s) => s.theme);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  useEffect(() => {
    ensureDatabaseSeeded()
      .then(() => setReady(true))
      .catch((err) => {
        console.error('Failed to seed local IndexedDB:', err);
        setReady(true);
      });
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <BrandLogo size="lg" className="mb-4" />
        <h1 className="font-heading text-xl font-bold text-foreground">{BRAND.fullName}</h1>
        <p className="mt-1 text-xs text-muted-foreground">Initializing local Event Operations database…</p>
        <div className="mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-secondary">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-primary" />
        </div>
        <PoweredByAttribution className="mt-6" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppRouter />
        <Toaster position="top-right" richColors closeButton />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
