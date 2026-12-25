import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  badge?: string;
  className?: string;
}

export function PageHeader({ title, subtitle, actions, badge, className }: PageHeaderProps) {
  return (
    <div className={cn('mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', className)}>
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="font-heading text-xl sm:text-[26px] font-bold tracking-tight text-foreground leading-tight">
            {title}
          </h1>
          {badge && (
            <span className="rounded border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground font-mono">
              {badge}
            </span>
          )}
        </div>
        {subtitle && <p className="mt-1 text-xs sm:text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/50 px-6 py-12 text-center">
      {icon && <div className="mb-3 text-muted-foreground">{icon}</div>}
      <h3 className="font-heading text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: ReactNode;
  tone?: 'blue' | 'orange' | 'green' | 'red' | 'violet' | 'slate';
  onClick?: () => void;
}

const toneBar: Record<NonNullable<KpiCardProps['tone']>, string> = {
  blue: 'bg-primary',
  orange: 'bg-accent',
  green: 'bg-emerald-600',
  red: 'bg-red-600',
  violet: 'bg-violet-600',
  slate: 'bg-slate-500',
};

const toneIcon: Record<NonNullable<KpiCardProps['tone']>, string> = {
  blue: 'bg-primary/10 text-primary',
  orange: 'bg-accent/15 text-accent',
  green: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  red: 'bg-red-500/10 text-red-700 dark:text-red-400',
  violet: 'bg-violet-500/10 text-violet-700 dark:text-violet-400',
  slate: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
};

export function KpiCard({ label, value, subtext, icon, tone = 'blue', onClick }: KpiCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'group relative flex flex-col justify-between rounded-lg border border-border bg-card p-3.5 text-left transition-all overflow-hidden',
        onClick && 'hover:border-primary/50 hover:shadow-sm cursor-pointer'
      )}
    >
      <div className={cn('absolute top-0 left-0 right-0 h-[3px]', toneBar[tone])} />
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground leading-tight">
          {label}
        </span>
        <div className={cn('rounded-md p-1.5 shrink-0', toneIcon[tone])}>{icon}</div>
      </div>
      <div className="mt-2 font-heading text-2xl sm:text-[28px] font-bold tracking-tight text-foreground font-tabular leading-none">
        {value}
      </div>
      {subtext && <div className="mt-1.5 text-[11px] text-muted-foreground truncate">{subtext}</div>}
    </button>
  );
}
