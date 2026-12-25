import React from 'react';
import { AlertTriangle, FileX2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

export const PageHeader: React.FC<{
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}> = ({ title, description, actions, className }) => (
  <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5', className)}>
    <div className="min-w-0">
      <h1 className="font-heading text-[24px] sm:text-[26px] font-semibold tracking-tight text-foreground truncate">
        {title}
      </h1>
      {description && <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}> = ({ title, description, actionLabel, onAction, icon }) => (
  <div className="flex flex-col items-center justify-center rounded-[11px] border border-dashed border-border bg-card/60 px-6 py-12 text-center">
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface text-muted-foreground">
      {icon ?? <FileX2 className="h-5 w-5" />}
    </div>
    <h3 className="font-heading text-base font-semibold text-foreground">{title}</h3>
    <p className="mt-1 max-w-md text-xs text-muted-foreground">{description}</p>
    {actionLabel && onAction && (
      <Button className="mt-4" size="sm" onClick={onAction}>
        {actionLabel}
      </Button>
    )}
  </div>
);

export const ErrorState: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
}> = ({ title = 'Unable to load records', message, onRetry }) => (
  <div className="flex flex-col items-center justify-center rounded-[11px] border border-danger/30 bg-danger/5 px-6 py-10 text-center">
    <AlertTriangle className="mb-2 h-8 w-8 text-danger" />
    <h3 className="font-heading text-base font-semibold text-foreground">{title}</h3>
    <p className="mt-1 max-w-lg text-xs text-muted-foreground">{message}</p>
    {onRetry && (
      <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
        Retry
      </Button>
    )}
  </div>
);

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="space-y-3 animate-pulse">
    <div className="h-8 w-1/3 rounded bg-surface" />
    <div className="rounded-[11px] border border-border bg-card p-4 space-y-2.5">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-9 w-full rounded bg-surface/80" />
      ))}
    </div>
  </div>
);
