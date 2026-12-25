import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { BRAND } from '@/config/branding';
import { seedDatabaseIfNeeded } from '@/database/seed/seedData';
import { useAppStore } from '@/stores/appStore';
import { AppRouter } from './router';

export function App() {
  const theme = useAppStore((s) => s.theme);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  useEffect(() => {
    let active = true;
    seedDatabaseIfNeeded()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        console.error('Database initialization failed:', err);
        if (active) setError(err?.message || 'Unable to initialize IndexedDB storage.');
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <img src={BRAND.localLogoPath} alt={BRAND.companyName} className="h-14 w-14 object-contain mb-4 rounded-lg bg-white p-1.5 shadow" />
        <h1 className="font-heading text-2xl font-bold text-foreground">Storage Initialization Error</h1>
        <p className="text-sm text-muted-foreground mt-2 max-w-md">{error}</p>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#202831] text-white p-6">
        <div className="h-16 w-16 rounded-xl bg-white p-2 shadow-lg mb-4 flex items-center justify-center">
          <img
            src={BRAND.localLogoPath}
            alt={BRAND.companyName}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = BRAND.remoteLogoUrl;
            }}
            className="h-full w-full object-contain"
          />
        </div>
        <h1 className="font-heading text-[24px] font-bold tracking-tight">{BRAND.productName}</h1>
        <p className="text-[13px] text-[#F4B740] mt-1 font-medium">{BRAND.productTagline}</p>
        <div className="mt-5 flex items-center gap-2 text-[12px] text-[#A9B7C8]">
          <span className="h-2 w-2 rounded-full bg-[#F4B740] animate-pulse" />
          <span>Initializing local fleet demonstration database...</span>
        </div>
        <p className="mt-8 text-[11px] text-[#8FA0B2]">
          Powered by <span className="text-[#F4B740] font-semibold">{BRAND.companyName}</span>
        </p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <AppRouter />
      <Toaster richColors position="top-right" closeButton />
    </BrowserRouter>
  );
}
