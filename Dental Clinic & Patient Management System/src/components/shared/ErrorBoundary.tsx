import React from 'react';
import { Button } from '@/components/ui/primitives';
import { AlertTriangle } from 'lucide-react';

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background p-6">
          <div className="max-w-md rounded-card border border-border bg-surface p-6 text-center shadow-soft space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="font-heading text-lg font-bold text-text-primary">Something went wrong</h2>
            <p className="text-xs text-text-secondary">{this.state.message}</p>
            <Button onClick={() => window.location.reload()}>Reload Application</Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
