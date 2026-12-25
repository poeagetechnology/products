import React, { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from './router';
import { ensureSeeded } from '@/database/seed/seedData';
import { useAppStore } from '@/stores/useAppStore';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { BRANDING } from '@/config/branding';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';

export const App: React.FC = () => {
  const theme = useAppStore((s) => s.theme);
  const setDbReady = useAppStore((s) => s.setDbReady);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync light / dark / system theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Initialize IndexedDB & seed fictional demonstration records once
  useEffect(() => {
    let active = true;
    ensureSeeded(false)
      .then(() => {
        if (!active) return;
        setDbReady(true);
        setReady(true);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to initialize local IndexedDB database.');
      });
    return () => {
      active = false;
    };
  }, [setDbReady]);

  if (error) {
    return (
      <div className="min-h-screen bg-app flex items-center justify-center p-6">
        <div className="bakery-card max-w-md p-6 text-center space-y-3">
          <BrandLogo size="lg" />
          <h1 className="font-heading text-lg font-bold text-[#c24148]">Storage Initialization Error</h1>
          <p className="text-xs text-app-secondary">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#F8F5EF] dark:bg-[#1C1714] flex flex-col items-center justify-center gap-4 p-6">
        <BrandLogo size="xl" />
        <div className="text-center">
          <h1 className="font-heading text-xl font-bold text-[#302720] dark:text-[#F8F2E8]">
            {BRANDING.shortName}
          </h1>
          <p className="text-xs text-[#74675C] dark:text-[#C2B4A6] mt-1">
            Preparing bakery workspace &amp; demonstration database...
          </p>
        </div>
        <div className="h-1.5 w-48 overflow-hidden rounded-full bg-[#E7DDD0] dark:bg-[#372D26]">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-[#A64B29]" />
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton />
    </ErrorBoundary>
  );
};

export default App;
