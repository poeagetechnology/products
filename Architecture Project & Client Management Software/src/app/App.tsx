import React, { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { BRANDING } from '@/config/branding';
import { seedDemoDatabase } from '@/database/seed/seedData';
import { refreshNotifications } from '@/services/activity';
import { router } from './router';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f4f5f3] p-6">
          <div className="max-w-md w-full bg-white rounded-lg border border-[#d9e0e5] p-6 space-y-3 shadow">
            <h1 className="text-lg font-bold text-[#17212b]">Application Error</h1>
            <p className="text-xs text-[#64717d]">{this.state.error.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded bg-[#243b53] text-white text-xs font-medium cursor-pointer"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    seedDemoDatabase(false)
      .then(() => refreshNotifications())
      .then(() => {
        if (mounted) setReady(true);
      })
      .catch((err) => {
        console.error('Database init error:', err);
        if (mounted) {
          setInitError(String(err?.message ?? 'IndexedDB could not be initialized.'));
          setReady(true);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#172b3d] text-white p-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <img
            src={BRANDING.logoUrl}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = BRANDING.fallbackLogoUrl;
            }}
            alt="Poeage Logo"
            className="h-16 w-16 object-contain rounded-xl bg-white p-2 shadow-lg"
          />
          <div>
            <h1 className="text-2xl font-bold font-display tracking-tight">
              {BRANDING.shortName}
            </h1>
            <p className="text-xs text-slate-300 mt-1">{BRANDING.productTagline}</p>
          </div>
          <div className="w-48 h-1 rounded-full bg-white/15 overflow-hidden">
            <div className="h-full w-2/3 bg-[#b85c38] rounded-full animate-pulse" />
          </div>
          <p className="text-[11px] text-slate-400">
            Initializing local IndexedDB workspace · {BRANDING.poweredBy}
          </p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      {initError && (
        <div className="bg-amber-600 text-white text-xs px-4 py-1.5 text-center">
          Storage warning: {initError}
        </div>
      )}
      <RouterProvider router={router} />
      <Toaster position="bottom-right" richColors closeButton />
    </ErrorBoundary>
  );
};

export default App;
