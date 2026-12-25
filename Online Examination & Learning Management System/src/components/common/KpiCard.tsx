import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/utils';

interface KpiCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
  to?: string;
  className?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtext,
  icon: Icon,
  iconColor = 'text-primary bg-primary/10',
  to,
  className,
}) => {
  const content = (
    <div
      className={cn(
        'group rounded-lg border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-sm',
        to && 'cursor-pointer',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground truncate">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-foreground">
            {value}
          </p>
        </div>
        <div className={cn('rounded-md p-2 shrink-0', iconColor)}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {(subtext || to) && (
        <div className="mt-2.5 flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="truncate">{subtext ?? 'View records'}</span>
          {to && (
            <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 text-primary transition-opacity shrink-0" />
          )}
        </div>
      )}
    </div>
  );

  if (to) {
    return <Link to={to} className="block focus:outline-none focus:ring-2 focus:ring-primary rounded-lg">{content}</Link>;
  }
  return content;
};
