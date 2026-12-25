import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from '@/app/router';
import { ensureDatabaseSeeded } from '@/database/seed/seedData';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';

export function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ensureDatabaseSeeded()
      .then(() => setReady(true))
      .catch((err) => {
        console.error('Database initialization error:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize local database.');
      });
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <BrandLogo size="lg" />
        <h1 className="mt-4 font-heading text-lg font-semibold text-destructive">Storage Initialization Error</h1>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">{error}</p>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#202A34] text-white p-6">
        <BrandLogo size="lg" inverted />
        <div className="h-1 w-48 overflow-hidden rounded-full bg-white/15">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-[#E47B28]" />
        </div>
        <p className="text-xs text-slate-300">Initializing local manufacturing control database...</p>
        <DeveloperCredit inverted />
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
