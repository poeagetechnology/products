import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppRouter } from './app/router';
import { BRANDING } from './config/branding';
import { ensureDatabaseSeeded } from './database/seed/seedData';

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application Error:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-bg p-6">
          <div className="max-w-md rounded-xl border border-border bg-surface p-6 text-center space-y-3 shadow-lg">
            <h1 className="font-heading text-lg font-bold text-text">Something went wrong</h1>
            <p className="text-xs text-text-secondary">{this.state.message || 'An unexpected error occurred.'}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-white"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensureDatabaseSeeded()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        console.error('Database initialization failed:', err);
        if (active) setError(err instanceof Error ? err.message : 'Unable to initialize IndexedDB');
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg p-6">
        <div className="max-w-md rounded-xl border border-red-500/30 bg-surface p-6 text-center space-y-3">
          <h1 className="font-heading text-lg font-bold text-text">Local Storage Error</h1>
          <p className="text-xs text-text-secondary">{error}</p>
          <p className="text-[11px] text-text-secondary">Ensure IndexedDB is enabled in your browser and not blocked by private browsing policies.</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0f2229] text-white p-6">
        <img
          src={BRANDING.localLogoUrl}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = BRANDING.remoteLogoUrl;
          }}
          alt="Poeage"
          className="h-16 w-16 rounded-xl bg-white p-2 object-contain shadow-xl"
        />
        <h1 className="mt-4 font-heading text-xl font-bold tracking-tight">
          {BRANDING.shortProductName}
        </h1>
        <p className="mt-1 text-xs text-teal-300">{BRANDING.productTagline}</p>
        <div className="mt-5 h-1 w-44 overflow-hidden rounded-full bg-white/15">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-teal-400" />
        </div>
        <p className="mt-3 text-[11px] text-slate-400">Initializing local civil operations database...</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppRouter />
        <Toaster richColors position="top-right" closeButton />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
