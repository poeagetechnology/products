import React from 'react';
import { cn } from '@/utils/cn';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  actions,
  badge,
  className,
}) => (
  <div
    className={cn(
      'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5',
      className
    )}
  >
    <div className="min-w-0">
      <div className="flex items-center gap-2.5 flex-wrap">
        <h1 className="font-heading text-[26px] sm:text-[28px] font-bold leading-tight text-app truncate">
          {title}
        </h1>
        {badge}
      </div>
      {description && (
        <p className="mt-1 text-sm text-app-secondary max-w-3xl">{description}</p>
      )}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
  </div>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="bakery-card flex flex-col items-center justify-center py-12 px-6 text-center">
    {icon && (
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-surface-secondary text-primary-bakery">
        {icon}
      </div>
    )}
    <h3 className="font-heading text-lg font-semibold text-app">{title}</h3>
    <p className="mt-1 text-sm text-app-secondary max-w-md">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const KpiCard: React.FC<{
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'caramel';
  onClick?: () => void;
}> = ({ label, value, sublabel, icon, tone = 'default', onClick }) => {
  const accent =
    tone === 'success'
      ? 'text-[#27805b] dark:text-[#65c69c]'
      : tone === 'warning'
        ? 'text-[#b7791f] dark:text-[#e8bb65]'
        : tone === 'danger'
          ? 'text-[#c24148] dark:text-[#ef8181]'
          : tone === 'info'
            ? 'text-[#3b72a5] dark:text-[#83b1eb]'
            : tone === 'caramel'
              ? 'text-[#9e6924] dark:text-[#ebc184]'
              : 'text-primary-bakery';

  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'bakery-card p-4 text-left transition-all w-full',
        onClick && 'cursor-pointer hover:border-[var(--color-primary)] hover:shadow-md'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-app-secondary">{label}</span>
        {icon && (
          <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg bg-surface-secondary', accent)}>
            {icon}
          </span>
        )}
      </div>
      <div className="mt-2 font-heading text-[26px] sm:text-[28px] font-bold leading-none tabular-nums text-app">
        {value}
      </div>
      {sublabel && <div className="mt-1.5 text-xs text-app-muted">{sublabel}</div>}
    </Comp>
  );
};
