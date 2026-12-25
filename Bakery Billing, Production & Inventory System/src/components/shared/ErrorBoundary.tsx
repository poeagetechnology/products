import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { BrandLogo } from '@/components/branding/BrandLogo';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message ?? 'Unexpected application error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-app flex items-center justify-center p-6">
          <div className="bakery-card max-w-md w-full p-6 text-center space-y-4">
            <BrandLogo size="lg" />
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#c24148]/12 text-[#c24148]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-xl font-bold text-app">Something went wrong</h1>
            <p className="text-sm text-app-secondary">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-lg bg-primary-bakery px-4 py-2 text-sm font-medium text-white cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" /> Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
