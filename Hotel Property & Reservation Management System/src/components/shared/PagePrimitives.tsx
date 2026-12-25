import React from 'react';
import { cn } from '@/utils/cn';
import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';
import { Button } from '@/components/ui/primitives';

export function PageHeader({
  title,
  description,
  actions,
  badge,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="page-title truncate">{title}</h1>
          {badge}
        </div>
        {description && <p className="text-[13px] text-muted-foreground mt-0.5">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'default',
  onClick,
  tooltip,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'champagne';
  onClick?: () => void;
  tooltip?: string;
}) {
  const toneStyles: Record<string, string> = {
    default: 'bg-primary/10 text-primary',
    success: 'bg-success/12 text-success',
    warning: 'bg-warning/15 text-warning',
    danger: 'bg-destructive/12 text-destructive',
    info: 'bg-info/12 text-info',
    champagne: 'bg-champagne/20 text-champagne',
  };

  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={tooltip}
      className={cn(
        'surface-card p-3.5 sm:p-4 text-left w-full transition-all',
        onClick && 'hover:shadow-card-hover hover:border-primary/35 cursor-pointer'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium text-muted-foreground leading-tight">{label}</span>
        <span className={cn('inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', toneStyles[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="kpi-figure mt-2 text-foreground">{value}</div>
      {subtext && <p className="text-[11.5px] text-muted-foreground mt-1.5 truncate">{subtext}</p>}
    </Comp>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-border bg-surface-secondary/40 px-6 py-12 text-center">
      <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
      {description && <p className="mt-1 max-w-md text-[12.5px] text-muted-foreground">{description}</p>}
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm" className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function LoadingScreen({ message = 'Loading Poeage Hotel PMS…' }: { message?: string }) {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background px-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="rounded-xl bg-white p-3 shadow-card border border-border">
          <img
            src="/logo.png"
            alt="Poeage Logo"
            className="h-14 w-14 object-contain"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/logo.png';
            }}
          />
        </div>
        <div>
          <h1 className="font-heading text-[20px] font-semibold text-foreground">
            Poeage Hotel PMS
          </h1>
          <p className="text-[12.5px] text-muted-foreground mt-0.5">{message}</p>
        </div>
        <div className="w-48 h-1.5 rounded-full bg-muted overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-primary animate-pulse" />
        </div>
        <p className="text-[11px] text-muted-foreground">Powered by Poeage</p>
      </div>
    </div>
  );
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: error?.message ?? 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6">
          <div className="surface-card max-w-md w-full p-6 text-center space-y-3">
            <h2 className="font-heading text-[20px] font-semibold text-destructive">Application Error</h2>
            <p className="text-[13px] text-muted-foreground">{this.state.errorMessage}</p>
            <Button onClick={() => window.location.reload()}>Reload Application</Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
