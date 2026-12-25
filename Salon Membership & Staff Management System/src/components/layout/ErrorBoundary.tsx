import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <Card className="max-w-md w-full p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-error-bg text-error mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-semibold">Something went wrong</h2>
              <p className="text-xs text-muted-foreground mt-1">{this.state.message}</p>
            </div>
            <Button onClick={() => window.location.reload()} className="mx-auto">
              <RotateCcw className="w-4 h-4" /> Reload Application
            </Button>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}
