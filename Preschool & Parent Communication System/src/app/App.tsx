import React, { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ensureSeeded } from '@/database/seed';
import { BRAND_CONFIG } from '@/config/brand';
import { DeveloperCredit } from '@/components/common/DeveloperCredit';
import { router } from './router';

export function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    ensureSeeded()
      .then(() => {
        if (mounted) setReady(true);
      })
      .catch((err) => {
        console.error('Database initialization error:', err);
        if (mounted) setError(String(err));
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
        <div className="max-w-md border rounded-xl p-6 bg-card text-center space-y-3">
          <h1 className="text-lg font-bold font-heading text-destructive">Local Database Error</h1>
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F8FAF7] text-[#24362F] p-6">
        <img
          src={BRAND_CONFIG.officialLogoUrl}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = BRAND_CONFIG.localLogoFallback;
          }}
          alt={BRAND_CONFIG.developerName}
          className="w-16 h-16 rounded-2xl object-contain bg-white shadow-md p-1.5"
        />
        <div className="text-center space-y-1">
          <h1 className="text-xl font-extrabold font-heading text-[#28544B]">
            {BRAND_CONFIG.productShortName}
          </h1>
          <p className="text-xs text-[#69796F]">{BRAND_CONFIG.productTagline}</p>
          <p className="text-xs text-[#277D76] font-medium pt-2 animate-pulse">
            Preparing local preschool workspace & demo records...
          </p>
        </div>
        <DeveloperCredit className="pt-4" />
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
