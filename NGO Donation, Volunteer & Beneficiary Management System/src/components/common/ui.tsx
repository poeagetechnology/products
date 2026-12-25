import React from 'react';
import { cn } from '@/utils/format';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

export function PageHeader({
  title,
  subtitle,
  actions,
  badge,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  badge?: string;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            {title}
          </h1>
          {badge && (
            <span className="rounded-full bg-[#166534]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#166534] dark:bg-emerald-500/20 dark:text-emerald-300">
              {badge}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  trend,
  onClick,
  accent = 'green',
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ComponentType<{ className?: string }>;
  trend?: { value: string; positive?: boolean };
  onClick?: () => void;
  accent?: 'green' | 'teal' | 'amber' | 'sky' | 'rose';
}) {
  const accentMap = {
    green: 'bg-[#166534]/10 text-[#166534] dark:bg-emerald-500/15 dark:text-emerald-300',
    teal: 'bg-[#115E59]/10 text-[#115E59] dark:bg-teal-500/15 dark:text-teal-300',
    amber: 'bg-[#D97706]/10 text-[#D97706] dark:bg-amber-500/15 dark:text-amber-300',
    sky: 'bg-[#0284C7]/10 text-[#0284C7] dark:bg-sky-500/15 dark:text-sky-300',
    rose: 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex w-full flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-all',
        onClick && 'cursor-pointer hover:border-[#166534]/40 hover:shadow-sm'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
        {Icon && (
          <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', accentMap[accent])}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <div className="mt-2 font-heading text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
        {value}
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        {sublabel && <span className="truncate text-xs text-[var(--text-secondary)]">{sublabel}</span>}
        {trend && (
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold tabular-nums',
              trend.positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            )}
          >
            {trend.positive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
            {trend.value}
          </span>
        )}
      </div>
    </button>
  );
}

const STATUS_STYLES: Record<string, string> = {
  // Success / Green
  confirmed: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  active: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  approved: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  completed: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  delivered: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  issued: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  paid: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  posted: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  fulfilled: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  present: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  achieved: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  'on track': 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  'payment recorded': 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  received: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  stocked: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  resolved: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  recurring: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/20',
  // Pending / Amber
  pending: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'pending confirmation': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'pending approval': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'renewal due': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'reporting due': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  waitlisted: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  paused: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'on hold': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'partially fulfilled': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'partially delivered': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'partially received': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  // Danger / Rose
  overdue: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/20',
  expired: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/20',
  rejected: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/20',
  cancelled: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/20',
  refunded: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/20',
  failed: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/20',
  delayed: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/20',
  'at risk': 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/20',
  revoked: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/20',
  blocked: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/20',
  // Blue / Review
  'under review': 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/20',
  'in progress': 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/20',
  submitted: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/20',
  scheduled: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/20',
  'human review': 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/20',
  open: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/20',
  new: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/20',
  restricted: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
};

export function StatusBadge({ status }: { status: string }) {
  const cls =
    STATUS_STYLES[status?.toLowerCase()] ??
    'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20';
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium',
        cls
      )}
    >
      {status}
    </span>
  );
}

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-[var(--border)] bg-[var(--surface)]',
        className
      )}
    >
      {children}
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
  size?: 'sm' | 'md' | 'icon';
}) {
  const variants = {
    primary: 'bg-[#166534] text-white hover:bg-[#14532d] dark:bg-emerald-600 dark:hover:bg-emerald-500',
    secondary: 'bg-[#115E59] text-white hover:bg-[#0f4c48]',
    outline:
      'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]',
    ghost: 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
  };
  const sizes = {
    sm: 'h-8 px-2.5 text-xs gap-1.5',
    md: 'h-9 px-3.5 text-sm gap-2',
    icon: 'h-9 w-9 p-0',
  };
  return (
    <button
      type={props.type ?? 'button'}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534]/50 disabled:cursor-not-allowed disabled:opacity-50',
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

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[#166534] focus:outline-none focus:ring-2 focus:ring-[#166534]/20 disabled:opacity-60',
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--text-primary)] focus:border-[#166534] focus:outline-none focus:ring-2 focus:ring-[#166534]/20',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[#166534] focus:outline-none focus:ring-2 focus:ring-[#166534]/20',
        className
      )}
      {...props}
    />
  );
}

export function Label({
  children,
  required,
  className,
}: {
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}) {
  return (
    <label className={cn('mb-1 block text-xs font-medium text-[var(--text-secondary)]', className)}>
      {children}
      {required && <span className="ml-0.5 text-rose-500">*</span>}
    </label>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] py-12 px-4 text-center">
      <p className="font-heading text-base font-semibold text-[var(--text-primary)]">{title}</p>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = 'lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  size?: 'md' | 'lg' | 'xl';
}) {
  if (!open) return null;
  const maxW = size === 'md' ? 'max-w-lg' : size === 'xl' ? 'max-w-4xl' : 'max-w-2xl';
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={cn(
          'max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl',
          maxW
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5 py-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-[var(--text-primary)]">{title}</h2>
            {description && (
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
