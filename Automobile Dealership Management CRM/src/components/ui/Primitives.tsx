import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  subtitle,
  actions,
  badge,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="page-title truncate">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="text-[13px] text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  accent = 'primary',
  onClick,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  accent?: 'primary' | 'success' | 'warning' | 'danger' | 'accent';
  onClick?: () => void;
}) {
  const accentMap = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    danger: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    accent: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'panel-card p-4 text-left w-full transition-all duration-150',
        onClick && 'hover:border-primary/40 hover:shadow-elevated cursor-pointer active:scale-[0.99]'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium text-muted-foreground">{label}</span>
        <span className={cn('p-2 rounded-lg shrink-0', accentMap[accent])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="kpi-value mt-2">{value}</div>
      {sub && <p className="text-[11.5px] text-muted-foreground mt-1.5 truncate">{sub}</p>}
    </button>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="h-12 w-12 rounded-xl bg-surface flex items-center justify-center text-muted-foreground mb-3">
        <Icon className="h-6 w-6 opacity-70" />
      </div>
      <h3 className="font-display font-semibold text-[15px] text-foreground">{title}</h3>
      <p className="text-[12.5px] text-muted-foreground mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
