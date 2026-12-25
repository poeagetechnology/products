import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/utils/cn';

interface KpiCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  tone?: 'primary' | 'indigo' | 'mint' | 'coral' | 'warning' | 'danger' | 'info';
  to?: string;
  onClick?: () => void;
}

const TONE_MAP: Record<NonNullable<KpiCardProps['tone']>, string> = {
  primary: 'bg-[#6D28D9]/10 text-[#6D28D9] dark:bg-[#A78BFA]/15 dark:text-[#A78BFA]',
  indigo: 'bg-[#4338CA]/10 text-[#4338CA] dark:bg-[#818CF8]/15 dark:text-[#818CF8]',
  mint: 'bg-[#10B981]/10 text-[#059669] dark:bg-[#34D399]/15 dark:text-[#34D399]',
  coral: 'bg-[#F97360]/12 text-[#EA580C] dark:bg-[#FB8A78]/15 dark:text-[#FB8A78]',
  warning: 'bg-[#D97706]/10 text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]',
  danger: 'bg-[#DC2626]/10 text-[#DC2626] dark:bg-[#EF4444]/15 dark:text-[#EF4444]',
  info: 'bg-[#2563EB]/10 text-[#2563EB] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]',
};

export function KpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'primary',
  to,
  onClick,
}: KpiCardProps) {
  const inner = (
    <div
      className={cn(
        'card-surface group flex h-full flex-col justify-between p-4 transition-all',
        (to || onClick) && 'cursor-pointer hover:border-[var(--primary)]/50 hover:shadow-md'
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
        <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', TONE_MAP[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-2.5 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="font-num truncate text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            {value}
          </div>
          {sublabel && (
            <div className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">{sublabel}</div>
          )}
        </div>
        {(to || onClick) && (
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)] opacity-0 transition-opacity group-hover:opacity-100" />
        )}
      </div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-xl">
        {inner}
      </Link>
    );
  }
  return inner;
}
