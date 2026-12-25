import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from '@/app/router';
import { seedDatabaseIfEmpty } from '@/database/seed/seedData';
import { useAppStore, applyThemeToDocument } from '@/stores/appStore';
import { ErrorBoundary, LoadingScreen } from '@/components/shared/PagePrimitives';

export function App() {
  const theme = useAppStore((s) => s.theme);
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    seedDatabaseIfEmpty()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        if (active) setInitError(err instanceof Error ? err.message : 'IndexedDB initialization failed.');
      });
    return () => {
      active = false;
    };
  }, []);

  if (initError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="surface-card max-w-md w-full p-6 text-center space-y-2">
          <h1 className="font-heading text-[20px] font-semibold text-destructive">Database Initialization Error</h1>
          <p className="text-[13px] text-muted-foreground">{initError}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return <LoadingScreen message="Initializing fictional hotel demonstration database…" />;
  }

  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
      <Toaster richColors position="top-right" closeButton />
    </ErrorBoundary>
  );
}
export default App;
