import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { ChevronRight } from 'lucide-react';

export function PageHeader({
  title,
  description,
  actions,
  badge,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  badge?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-6', className)}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-heading text-2xl sm:text-[28px] font-bold tracking-tight text-foreground leading-tight">
            {title}
          </h1>
          {badge}
        </div>
        {description && <p className="mt-1 text-sm text-muted-foreground max-w-3xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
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
  className,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: 'default' | 'indigo' | 'success' | 'warning' | 'error' | 'violet';
  onClick?: () => void;
  className?: string;
}) {
  const iconColors = {
    default: 'bg-secondary text-foreground',
    indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
    success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    warning: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    error: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
    violet: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
  };

  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'group flex flex-col justify-between rounded-card border border-border bg-card p-4 text-left shadow-card transition-all',
        onClick && 'hover:border-primary/50 hover:shadow-elevated cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <span className="text-xs font-medium text-muted-foreground leading-snug">{label}</span>
        {Icon && (
          <div className={cn('rounded-lg p-1.5 shrink-0', iconColors[tone])}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="mt-2.5 flex items-end justify-between gap-2 w-full">
        <div>
          <div className="font-heading text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums text-foreground leading-none">
            {value}
          </div>
          {subtext && <p className="mt-1.5 text-xs text-muted-foreground">{subtext}</p>}
        </div>
        {onClick && (
          <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 shrink-0" />
        )}
      </div>
    </Comp>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-border bg-card/50 px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 rounded-full bg-secondary p-3 text-muted-foreground">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('rounded-card border border-border bg-card shadow-card', className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <div>
            {title && <h2 className="font-heading text-[15px] font-semibold text-foreground">{title}</h2>}
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {action && <div className="flex items-center gap-2">{action}</div>}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}
