import React, { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { initializeDatabaseIfEmpty } from '@/database/seed';
import { useUIStore } from '@/stores/uiStore';
import { BrandLogo, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { ErrorState } from '@/components/shared/StateViews';
import { AppRoutes } from './router';

export const App: React.FC = () => {
  const theme = useUIStore((s) => s.theme);
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: 'light' | 'dark') => {
      root.classList.toggle('dark', mode === 'dark');
    };
    if (theme === 'system') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mql.matches ? 'dark' : 'light');
      const listener = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light');
      mql.addEventListener('change', listener);
      return () => mql.removeEventListener('change', listener);
    }
    apply(theme);
  }, [theme]);

  const bootstrap = () => {
    setDbError(null);
    initializeDatabaseIfEmpty()
      .then(() => setDbReady(true))
      .catch((err) => {
        setDbError(
          err instanceof Error
            ? `Local IndexedDB initialization failed: ${err.message}`
            : 'Local IndexedDB storage is unavailable in this browser context.'
        );
      });
  };

  useEffect(() => {
    bootstrap();
  }, []);

  if (dbError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="max-w-lg w-full">
          <ErrorState
            title="Local Database Unavailable"
            message={`${dbError} Ensure browser storage / IndexedDB is enabled.`}
            onRetry={bootstrap}
          />
        </div>
      </div>
    );
  }

  if (!dbReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        <BrandLogo surface="light" className="h-14 max-w-[180px] p-2" />
        <div>
          <h1 className="font-heading text-xl font-bold text-foreground">
            Poeage Hospital Management ERP
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Initializing local IndexedDB demonstration dataset...
          </p>
        </div>
        <PoweredByPoeage />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <AppRoutes />
      <Toaster position="bottom-right" richColors closeButton />
    </BrowserRouter>
  );
};
