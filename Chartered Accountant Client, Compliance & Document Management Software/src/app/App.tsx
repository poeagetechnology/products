import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from './router';
import { LoadingScreen } from '@/components/common/LoadingScreen';
import { seedDatabaseIfEmpty } from '@/database/seed';
import { runNotificationEngine } from '@/services/notification.service';
import { useAppStore } from '@/stores/app.store';
import { usePreferenceStore } from '@/stores/preference.store';

export function App() {
  const { isDbReady, setDbReady } = useAppStore();
  const theme = usePreferenceStore((s) => s.theme);

  // Sync light/dark/system theme class
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: 'light' | 'dark' | 'system') => {
      const dark =
        mode === 'dark' ||
        (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
    };
    apply(theme);
  }, [theme]);

  // Seed IndexedDB on first launch & start notification rule engine
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await seedDatabaseIfEmpty(false);
        await runNotificationEngine();
      } catch (err) {
        console.error('Initialization error:', err);
      } finally {
        if (mounted) setDbReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [setDbReady]);

  if (!isDbReady) {
    return <LoadingScreen />;
  }

  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton />
    </>
  );
}
