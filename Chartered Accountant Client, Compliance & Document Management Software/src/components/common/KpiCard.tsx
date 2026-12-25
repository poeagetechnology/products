import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface KpiCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  onClick?: () => void;
}

const TONE_MAP = {
  default: 'border-l-navy dark:border-l-tealbrand',
  success: 'border-l-emerald-600',
  warning: 'border-l-amber-500',
  danger: 'border-l-red-600',
  info: 'border-l-tealbrand',
};

export function KpiCard({ label, value, subtitle, icon, tone = 'default', onClick }: KpiCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'group flex flex-col justify-between rounded-lg border border-border border-l-4 bg-card p-3.5 text-left shadow-sm transition-all',
        TONE_MAP[tone],
        onClick ? 'cursor-pointer hover:border-tealbrand/50 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-ring' : 'cursor-default',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        {icon && <span className="text-muted-foreground group-hover:text-tealbrand transition-colors">{icon}</span>}
      </div>
      <div className="mt-2 font-heading text-xl font-bold tabular-nums text-foreground">
        {value}
      </div>
      {subtitle && (
        <div className="mt-1 text-[11px] text-muted-foreground truncate">{subtitle}</div>
      )}
    </button>
  );
}
