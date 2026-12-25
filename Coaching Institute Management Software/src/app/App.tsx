import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { seedDatabaseIfEmpty } from '@/database/seed';
import { useAppStore } from '@/store/appStore';
import { BRAND } from '@/config/brand';
import { Logo } from '@/components/common/Logo';
import { DeveloperCredit } from '@/components/common/DeveloperCredit';
import { AppRoutes } from './router';

export function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setDbReady = useAppStore((s) => s.setDbReady);

  useEffect(() => {
    let mounted = true;
    seedDatabaseIfEmpty()
      .then(() => {
        if (!mounted) return;
        setDbReady(true);
        setReady(true);
      })
      .catch((err) => {
        console.error('Failed to initialize IndexedDB:', err);
        if (mounted) setError((err as Error).message);
      });
    return () => {
      mounted = false;
    };
  }, [setDbReady]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-6 text-center">
        <Logo size="lg" />
        <h1 className="mt-4 font-display text-xl font-bold text-[var(--text-primary)]">Database Initialization Error</h1>
        <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">{error}</p>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">Ensure IndexedDB is enabled in your browser and reload.</p>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-6 text-center">
        <Logo size="lg" />
        <h1 className="mt-4 font-display text-xl font-extrabold text-[var(--text-primary)]">{BRAND.shortName}</h1>
        <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">{BRAND.productTagline}</p>
        <div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-[var(--border-color)]">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-[var(--primary)]" />
        </div>
        <p className="mt-2 text-[11px] text-[var(--text-secondary)]">Initializing local IndexedDB workspace…</p>
        <DeveloperCredit className="mt-6" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <AppRoutes />
      <Toaster position="bottom-right" richColors closeButton />
    </BrowserRouter>
  );
}
