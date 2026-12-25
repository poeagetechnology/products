import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ensureSeeded } from '@/database/seed';
import { runAutomationEngine } from '@/services/automation.service';
import { useAppStore } from '@/stores/appStore';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { BrandCredit, BrandLogo } from '@/components/common/Brand';
import { BRAND } from '@/constants/ngo';
import { AppRoutes } from './router';

export function App() {
  const theme = useAppStore((s) => s.theme);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (dark: boolean) => root.classList.toggle('dark', dark);
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches);
      const listener = (e: MediaQueryListEvent) => apply(e.matches);
      mq.addEventListener('change', listener);
      return () => mq.removeEventListener('change', listener);
    }
    apply(theme === 'dark');
  }, [theme]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await ensureSeeded(false);
        await runAutomationEngine();
        if (mounted) setReady(true);
      } catch (err) {
        console.error('Initialization failed:', err);
        if (mounted) setError((err as Error).message || 'Failed to initialize local database.');
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-6 text-center">
        <BrandLogo className="mb-4 h-12 w-12" />
        <h1 className="font-heading text-lg font-bold text-[var(--text-primary)]">Database Initialization Error</h1>
        <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">{error}</p>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-6 text-center">
        <BrandLogo className="mb-4 h-14 w-14 animate-pulse" />
        <h1 className="font-heading text-xl font-bold text-[var(--text-primary)]">{BRAND.shortName}</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Initializing local IndexedDB workspace & Tamil Nadu NGO dataset...
        </p>
        <div className="mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-[var(--border)]">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-[#166534]" />
        </div>
        <div className="mt-6">
          <BrandCredit />
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppShell>
          <AppRoutes />
        </AppShell>
        <Toaster position="top-right" richColors closeButton />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
