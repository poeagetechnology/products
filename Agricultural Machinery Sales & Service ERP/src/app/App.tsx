import React, { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from './router';
import { ensureDatabaseSeeded } from '@/database/seed/initDatabase';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { BRAND } from '@/config/brand';

export function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ensureDatabaseSeeded()
      .then(() => setReady(true))
      .catch((err) => {
        console.error('Database init failed:', err);
        setError('Unable to initialize local browser storage (IndexedDB). Please ensure private browsing restrictions are disabled.');
      });
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="max-w-md rounded-[10px] border border-[#DC2626]/30 bg-surface p-6 text-center space-y-3">
          <BrandLogo size="lg" className="justify-center" />
          <h1 className="font-heading text-xl font-bold text-[#DC2626]">Storage Initialization Error</h1>
          <p className="text-[13px] text-text-secondary">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#243522] text-white p-6 gap-4">
        <BrandLogo size="lg" inverted />
        <div className="text-center">
          <h1 className="font-heading text-2xl font-bold tracking-tight">{BRAND.shortName}</h1>
          <p className="text-[12px] text-[#B6C5AC] mt-1">{BRAND.productTagline}</p>
        </div>
        <div className="w-48 h-1.5 rounded-full bg-white/15 overflow-hidden mt-2">
          <div className="h-full w-2/3 bg-[#E6A425] animate-pulse rounded-full" />
        </div>
        <p className="text-[11px] text-[#B6C5AC]">Initializing local dealership database…</p>
        <div className="mt-4">
          <DeveloperCredit inverted />
        </div>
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
