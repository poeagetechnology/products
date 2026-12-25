import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected rendering error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-lg border border-destructive/30 bg-card p-8 text-center">
          <AlertTriangle className="h-10 w-10 text-destructive mb-3" />
          <h2 className="font-heading text-lg font-bold">Something went wrong in this module</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-tealbrand transition-colors"
          >
            <RotateCcw className="h-4 w-4" /> Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
