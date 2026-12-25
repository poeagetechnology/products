import React, { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from './router';
import { ensureDatabaseSeeded } from '@/database/seed';
import { SplashScreen } from '@/components/layout/SplashScreen';
import { applyThemeToDom, useAppStore } from '@/store/useAppStore';

export const App: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const theme = useAppStore((s) => s.theme);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    ensureDatabaseSeeded()
      .then(() => setReady(true))
      .catch((err) => {
        console.error('Database initialization failed:', err);
        setError(String(err?.message ?? err));
      });
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div className="max-w-md rounded-xl border border-red-200 bg-card p-6 space-y-2">
          <h1 className="text-lg font-bold text-red-600">Local Storage Error</h1>
          <p className="text-xs text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) return <SplashScreen />;

  return (
    <>
      <RouterProvider router={router} />
      <Toaster richColors position="top-right" closeButton />
    </>
  );
};

export default App;
