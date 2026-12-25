import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

interface MetricCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  to?: string;
  accent?: 'primary' | 'amber' | 'scheduled' | 'critical' | 'completed';
}

const ACCENT_STYLES: Record<NonNullable<MetricCardProps['accent']>, string> = {
  primary: 'bg-primary/10 text-primary dark:text-[#A7CD72]',
  amber: 'bg-[#E6A425]/15 text-[#9A6500] dark:text-[#F4BE4F]',
  scheduled: 'bg-[#2563EB]/10 text-[#2563EB] dark:text-[#93c5fd]',
  critical: 'bg-[#DC2626]/10 text-[#DC2626] dark:text-[#fca5a5]',
  completed: 'bg-[#15803D]/10 text-[#15803D] dark:text-[#86efac]',
};

export function MetricCard({ label, value, hint, icon: Icon, to, accent = 'primary' }: MetricCardProps) {
  const inner = (
    <div
      className={cn(
        'group rounded-[8px] border border-border bg-surface p-4 shadow-subtle transition-all duration-200 h-full flex flex-col justify-between',
        to && 'hover:border-primary/50 hover:shadow-card cursor-pointer',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium text-text-secondary leading-snug">{label}</span>
        <div className={cn('rounded-[6px] p-1.5 shrink-0', ACCENT_STYLES[accent])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-2.5 flex items-end justify-between gap-2">
        <div className="font-heading text-[26px] md:text-[28px] font-bold text-foreground tabular-nums leading-none">
          {value}
        </div>
        {to && (
          <ArrowUpRight className="h-4 w-4 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
        )}
      </div>
      {hint && <div className="mt-1.5 text-[11px] text-text-muted truncate">{hint}</div>}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-amber rounded-[8px]">
        {inner}
      </Link>
    );
  }
  return inner;
}
