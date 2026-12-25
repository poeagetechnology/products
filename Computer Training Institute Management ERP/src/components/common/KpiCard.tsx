import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/format';

interface KpiCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  tone?: 'blue' | 'cyan' | 'green' | 'amber' | 'red' | 'purple' | 'orange';
  to?: string;
}

const TONE_MAP = {
  blue: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300',
  cyan: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300',
  green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  red: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
  purple: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
  orange: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
};

export function KpiCard({ label, value, sublabel, icon: Icon, tone = 'blue', to }: KpiCardProps) {
  const content = (
    <div
      className={cn(
        'surface-card flex items-start justify-between gap-3 p-4 transition-all',
        to && 'hover:border-blue-400/70 hover:shadow-sm cursor-pointer'
      )}
    >
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-[var(--text-secondary)]">{label}</p>
        <p className="font-mono-num mt-1 text-xl font-bold tracking-tight text-[var(--text-primary)]">
          {value}
        </p>
        {sublabel && (
          <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">{sublabel}</p>
        )}
      </div>
      <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', TONE_MAP[tone])}>
        <Icon className="h-4.5 w-4.5" />
      </div>
    </div>
  );

  if (to) return <Link to={to} className="block">{content}</Link>;
  return content;
}
