import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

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
          <h1 className="font-heading text-[26px] sm:text-[28px] font-bold tracking-tight text-foreground leading-tight">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="text-[13px] text-muted-foreground mt-0.5">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>
      )}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  to,
  accent = 'amber',
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  to?: string;
  accent?: 'amber' | 'green' | 'blue' | 'red' | 'slate';
}) {
  const accentStyles = {
    amber: 'bg-[#FEF3C7] text-[#B45309] dark:bg-[#35280D] dark:text-[#F4B740]',
    green: 'bg-[#E6F4EE] text-[#16835D] dark:bg-[#132E24] dark:text-[#58C995]',
    blue: 'bg-[#EBF3FB] text-[#2878C2] dark:bg-[#14293E] dark:text-[#76B4F2]',
    red: 'bg-[#FCEBED] text-[#C63D4C] dark:bg-[#361A1E] dark:text-[#F17D89]',
    slate: 'bg-[#EEF2F7] text-[#243247] dark:bg-[#253240] dark:text-[#A9B7C8]',
  }[accent];

  const content = (
    <div
      className={cn(
        'group rounded-lg border border-border bg-card p-4 shadow-card transition-all',
        to && 'hover:border-primary/50 hover:shadow-elevated cursor-pointer'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-muted-foreground truncate">{label}</p>
          <p className="mt-1.5 font-heading text-[26px] font-bold leading-none text-foreground tabular-nums">
            {value}
          </p>
          {sublabel && (
            <p className="mt-1.5 text-[11px] text-muted-foreground truncate">{sublabel}</p>
          )}
        </div>
        <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-md', accentStyles)}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
      </div>
    </div>
  );

  if (to) return <Link to={to} className="block">{content}</Link>;
  return content;
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('rounded-lg border border-border bg-card shadow-card', className)}>
      {children}
    </div>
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
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-heading text-[16px] font-semibold text-foreground">{title}</h3>
      <p className="text-[13px] text-muted-foreground max-w-sm mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}) {
  const variants = {
    primary: 'bg-primary text-primary-foreground hover:bg-[#B45309] dark:hover:bg-[#E5A62B] shadow-sm',
    secondary: 'bg-secondary text-secondary-foreground hover:opacity-90',
    outline: 'border border-border bg-card text-foreground hover:bg-muted',
    ghost: 'text-foreground hover:bg-muted',
    danger: 'bg-[#C63D4C] text-white hover:bg-[#A8323F]',
  };
  const sizes = {
    sm: 'h-8 px-2.5 text-[12px] rounded-[7px]',
    md: 'h-9 px-3.5 text-[13px] rounded-[8px]',
    lg: 'h-10 px-4 text-[14px] rounded-[8px]',
    icon: 'h-9 w-9 rounded-[8px]',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-1.5 font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
