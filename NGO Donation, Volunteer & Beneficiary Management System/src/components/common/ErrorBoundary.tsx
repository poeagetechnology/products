import React from 'react';
import { BrandLogo } from './Brand';
import { Button } from './ui';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-6 text-center">
          <BrandLogo className="mb-4 h-12 w-12" />
          <h1 className="font-heading text-xl font-bold text-[var(--text-primary)]">
            Something went wrong
          </h1>
          <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">{this.state.message}</p>
          <div className="mt-5 flex gap-2">
            <Button onClick={() => this.setState({ hasError: false, message: '' })}>
              Try Again
            </Button>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Reload App
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
