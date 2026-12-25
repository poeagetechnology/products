import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import { App } from '@/app/App';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { ensureSeedData } from '@/database/seed';
import { BRAND } from '@/config/brand';
import './index.css';

function Bootstrap() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ensureSeedData(false)
      .then(() => setReady(true))
      .catch((err) => {
        console.error('Seed error:', err);
        setError(err?.message || 'Failed to initialize local IndexedDB database.');
      });
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="max-w-md w-full bg-card border border-border rounded-card p-6 text-center space-y-3">
          <h2 className="font-heading text-lg font-semibold text-error">Local Storage Error</h2>
          <p className="text-xs text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#192E29] text-white gap-4 p-6">
        <div className="w-16 h-16 rounded-2xl bg-white p-2.5 shadow-elevated flex items-center justify-center">
          <img src={BRAND.logoUrl} alt="Poeage Logo" className="w-full h-full object-contain" />
        </div>
        <div className="text-center">
          <h1 className="font-heading text-xl font-semibold tracking-tight">{BRAND.shortName}</h1>
          <p className="text-xs text-[#C6A574] mt-1">{BRAND.tagline}</p>
        </div>
        <div className="w-44 h-1.5 rounded-full bg-white/15 overflow-hidden">
          <div className="h-full w-2/3 bg-[#C6A574] animate-pulse rounded-full" />
        </div>
        <p className="text-[11px] text-white/60">Preparing local demonstration database...</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <App />
      <Toaster position="top-right" richColors closeButton />
    </ErrorBoundary>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Bootstrap />
  </React.StrictMode>,
);
