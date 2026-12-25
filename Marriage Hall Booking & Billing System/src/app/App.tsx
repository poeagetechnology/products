import React, { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { BRAND } from '@/config/brand';
import { seedDatabaseIfEmpty } from '@/database/seed';
import { useAppStore } from '@/stores/appStore';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import { AppShell } from '@/components/layout/AppShell';
import { AppRoutes } from './router';

export const App: React.FC = () => {
  const { theme } = useAppStore();
  const [ready, setReady] = useState(false);

  // Sync light/dark theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Initialize & seed IndexedDB on first load
  useEffect(() => {
    let active = true;
    seedDatabaseIfEmpty()
      .catch((err) => console.error('Seed error:', err))
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4 p-6">
        <img
          src={BRAND.logoLocal}
          onError={(e) => { (e.currentTarget as HTMLImageElement).src = BRAND.logoRemote; }}
          alt="Poeage Logo"
          className="h-20 w-auto object-contain rounded-lg bg-white p-2 shadow-md"
        />
        <div className="text-center">
          <h1 className="font-heading text-xl font-bold text-primary">{BRAND.fullName}</h1>
          <p className="text-xs text-muted mt-1">Preparing local venue workspace...</p>
        </div>
        <div className="w-40 h-1.5 bg-surface-secondary rounded-full overflow-hidden">
          <div className="h-full w-1/2 bg-primary rounded-full animate-pulse" />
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
};

export default App;
