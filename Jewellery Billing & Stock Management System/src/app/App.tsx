import React, { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from './router';
import { ensureDatabaseSeeded } from '@/database/seed';
import { LoadingScreen } from '@/components/ui/primitives';

export const App: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensureDatabaseSeeded(false)
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        console.error('Database initialization failed:', err);
        if (active) {
          setError(err instanceof Error ? err.message : 'IndexedDB initialization failed.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
        <div className="max-w-md rounded-xl border border-border bg-card p-6 text-center space-y-2">
          <h2 className="font-heading font-bold text-lg text-[var(--poeage-danger)]">Local Database Error</h2>
          <p className="text-xs text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return <LoadingScreen />;
  }

  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton />
    </>
  );
};
export default App;
