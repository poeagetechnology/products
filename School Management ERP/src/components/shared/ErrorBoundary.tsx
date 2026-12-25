import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/primitives';

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ERP ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5F7FB] dark:bg-[#0B1220]">
          <div className="max-w-md w-full bg-white dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#334155] rounded-2xl p-6 text-center shadow-lg">
            <AlertTriangle className="h-10 w-10 text-[#DC2626] mx-auto mb-3" />
            <h2 className="text-lg font-bold text-[#172033] dark:text-[#F1F5F9]">Something went wrong</h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">{this.state.message}</p>
            <Button className="mt-4" onClick={() => window.location.reload()}>
              Reload Application
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
