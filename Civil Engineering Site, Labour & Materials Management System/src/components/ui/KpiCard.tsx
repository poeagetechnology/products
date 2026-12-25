import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

interface KpiCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  tone?: 'teal' | 'orange' | 'emerald' | 'amber' | 'red' | 'sky' | 'slate';
  to?: string;
  onClick?: () => void;
}

const TONE_MAP: Record<NonNullable<KpiCardProps['tone']>, string> = {
  teal: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  orange: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  emerald: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  red: 'bg-red-500/10 text-red-700 dark:text-red-300',
  sky: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  slate: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
};

export function KpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'teal',
  to,
  onClick,
}: KpiCardProps) {
  const inner = (
    <div
      className={cn(
        'group rounded-lg border border-border bg-surface p-3.5 transition-all',
        (to || onClick) && 'cursor-pointer hover:border-primary/40 hover:shadow-sm',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-text-secondary truncate">{label}</p>
          <p className="mt-1 text-xl font-semibold tracking-tight text-text tabular-nums">
            {value}
          </p>
        </div>
        <div className={cn('rounded-md p-2 shrink-0', TONE_MAP[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {sublabel && (
        <p className="mt-1.5 text-[11px] text-text-secondary truncate">{sublabel}</p>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block focus:outline-none focus:ring-2 focus:ring-primary/40 rounded-lg">
        {inner}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="block w-full text-left focus:outline-none focus:ring-2 focus:ring-primary/40 rounded-lg">
        {inner}
      </button>
    );
  }
  return inner;
}
