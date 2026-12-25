import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected application error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
          <AlertTriangle className="mb-3 h-10 w-10 text-danger" />
          <h2 className="font-heading text-xl font-semibold text-foreground">
            Something went wrong in this view
          </h2>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">{this.state.message}</p>
          <Button
            className="mt-4"
            size="sm"
            onClick={() => this.setState({ hasError: false, message: '' })}
          >
            Recover View
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
