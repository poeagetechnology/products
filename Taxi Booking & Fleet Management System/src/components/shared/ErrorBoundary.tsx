import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/shared/UIPrimitives';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected rendering error.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Poeage Fleet ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FCEBED] text-[#C63D4C] mb-3">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="font-heading text-[20px] font-bold text-foreground">Something went wrong</h2>
          <p className="text-[13px] text-muted-foreground max-w-md mt-1">{this.state.message}</p>
          <Button className="mt-4" onClick={() => this.setState({ hasError: false, message: '' })}>
            <RotateCcw className="h-4 w-4" />
            Try Again
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
