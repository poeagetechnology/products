import React from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { getInitials } from '@/utils/format';

export function PageHeader({
  title,
  description,
  actions,
  badge,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold font-heading text-foreground">{title}</h1>
          {badge}
        </div>
        {description && <p className="text-sm text-muted-foreground mt-0.5">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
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
    <div className={cn('bg-card text-card-foreground border rounded-xl shadow-sm', className)}>
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  accentColor = 'teal',
  onClick,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  accentColor?: 'teal' | 'lavender' | 'apricot' | 'sunshine' | 'success' | 'warning' | 'danger' | 'info';
  onClick?: () => void;
}) {
  const accentMap = {
    teal: 'bg-[#277D76]/12 text-[#277D76] dark:bg-[#6DD0B8]/15 dark:text-[#6DD0B8]',
    lavender: 'bg-[#8875C7]/12 text-[#8875C7] dark:text-[#B8AAE8]',
    apricot: 'bg-[#F2B78D]/25 text-[#9A4E22] dark:text-[#F2B78D]',
    sunshine: 'bg-[#E8C76C]/25 text-[#7A5B0C] dark:text-[#E8C76C]',
    success: 'bg-green-600/12 text-green-700 dark:text-green-400',
    warning: 'bg-amber-600/12 text-amber-700 dark:text-amber-400',
    danger: 'bg-red-600/12 text-red-700 dark:text-red-400',
    info: 'bg-blue-600/12 text-blue-700 dark:text-blue-400',
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-card border rounded-xl p-4 shadow-sm flex items-start justify-between gap-3 transition-all',
        onClick && 'cursor-pointer hover:border-primary/50 hover:shadow-md'
      )}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold font-heading text-foreground mt-1 tabular-nums">{value}</p>
        {sublabel && <p className="text-xs text-muted-foreground mt-1 truncate">{sublabel}</p>}
      </div>
      <div className={cn('p-2.5 rounded-lg shrink-0', accentMap[accentColor])}>{icon}</div>
    </div>
  );
}

const STATUS_VARIANTS: Record<string, string> = {
  active: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  checked_in: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  present: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  paid: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  published: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  approved: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  granted: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  confirmed: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  acknowledged: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  in_stock: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  checked_out: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  scheduled: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  on_site: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  billed: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  upcoming: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  late_arrival: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  partial: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  pending: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  pending_review: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  under_review: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  submitted: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  not_arrived: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  waiting: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  low_stock: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  absent: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  overdue: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  revoked: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  expired: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  withdrawn: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  denied: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  out_of_stock: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  unpaid: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  used: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const cls = STATUS_VARIANTS[status] ?? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  const text = label ?? status.replace(/_/g, ' ');
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize whitespace-nowrap', cls)}>
      {text}
    </span>
  );
}

export function ChildAvatar({
  name,
  color = '#277D76',
  size = 'md',
}: {
  name: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
  };
  return (
    <div
      className={cn(
        'rounded-full flex items-center justify-center font-heading font-bold text-white shrink-0 select-none',
        sizes[size]
      )}
      style={{ backgroundColor: color }}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 border border-dashed rounded-xl bg-muted/30">
      {icon && <div className="text-muted-foreground mb-3">{icon}</div>}
      <p className="font-heading font-semibold text-foreground">{title}</p>
      {description && <p className="text-sm text-muted-foreground mt-1 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function DemoPrivacyBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-lg border border-amber-300/70 bg-amber-50/90 text-amber-900 dark:bg-amber-950/40 dark:border-amber-700/60 dark:text-amber-200',
        compact ? 'px-3 py-1.5 text-[11px]' : 'px-3.5 py-2.5 text-xs'
      )}
    >
      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
      <p className="leading-snug">
        <span className="font-semibold">Frontend Demonstration Only:</span> Uses fictional records stored locally in
        your browser (IndexedDB). Not for live child tracking, real safeguarding enforcement, verified handover identity,
        or real payments. Always follow real centre policies.
      </p>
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
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants = {
    primary: 'bg-primary text-primary-foreground hover:opacity-90 shadow-sm',
    secondary: 'bg-secondary text-secondary-foreground hover:opacity-90 shadow-sm',
    outline: 'border border-border bg-card text-foreground hover:bg-muted',
    ghost: 'text-foreground hover:bg-muted',
    danger: 'bg-destructive text-destructive-foreground hover:opacity-90 shadow-sm',
  };
  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-3.5 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-ring/40',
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

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px] animate-fade-in">
      <div className={cn('bg-card text-card-foreground border rounded-xl shadow-xl w-full max-h-[90vh] flex flex-col', maxWidth)}>
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b">
          <div>
            <h2 className="text-base font-bold font-heading">{title}</h2>
            {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function FormField({
  label,
  required,
  error,
  children,
  hint,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-foreground">
        {label} {required && <span className="text-destructive">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}

export const inputCls =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 disabled:opacity-60';
