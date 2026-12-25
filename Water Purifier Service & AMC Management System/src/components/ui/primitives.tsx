import * as React from 'react';
import { cn } from '@/utils/cn';
import { formatINR, formatDate } from '@/utils/format';
import type { Paise, PriorityLevel } from '@/types/entities';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Eye,
  MinusCircle,
  Inbox,
} from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<string, string> = {
      primary: 'bg-primary text-primary-foreground hover:opacity-90 shadow-sm',
      secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
      outline: 'border border-border bg-card text-foreground hover:bg-secondary',
      ghost: 'text-foreground hover:bg-secondary',
      danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C] shadow-sm',
    };
    const sizes: Record<string, string> = {
      sm: 'h-8 px-3 text-xs rounded-[6px]',
      md: 'h-9 px-3.5 text-sm rounded-[8px]',
      lg: 'h-10 px-5 text-sm rounded-[8px]',
      icon: 'h-8 w-8 rounded-[8px] p-0',
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-[8px] border border-border bg-card px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-[76px] w-full rounded-[8px] border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-[8px] border border-border bg-card px-2.5 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('text-[13px] font-medium text-foreground mb-1 block', className)} {...props} />;
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-[12px] border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgba(16,44,62,0.04)]', className)}
      {...props}
    />
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = (status || '').toLowerCase();
  let tone = 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700';
  let Icon = MinusCircle;

  if (
    ['completed', 'paid', 'active', 'resolved', 'installed', 'won', 'approved', 'posted', 'fully received', 'received', 'present', 'replacement recorded', 'claim resolved', 'converted', 'reviewed'].some(
      (k) => s.includes(k)
    ) &&
    !s.includes('partially') &&
    !s.includes('pending') &&
    !s.includes('awaiting')
  ) {
    tone = 'bg-emerald-50 text-[#15803D] border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800';
    Icon = CheckCircle2;
  } else if (
    ['scheduled', 'in progress', 'assigned', 'confirmed', 'ordered', 'in transit', 'issued', 'delivered', 'stock reserved', 'equipment ready', 'upcoming', 'contacted', 'new', 'appointment scheduled', 'on job'].some(
      (k) => s.includes(k)
    )
  ) {
    tone = 'bg-blue-50 text-[#2563EB] border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800';
    Icon = Clock;
  } else if (
    ['pending', 'expiring', 'due', 'partially', 'awaiting', 'negotiation', 'rescheduled', 'follow-up', 'half day', 'leave', 'paused', 'deferred', 'low stock', 'open'].some(
      (k) => s.includes(k)
    )
  ) {
    tone = 'bg-amber-50 text-[#B45309] border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800';
    Icon = AlertTriangle;
  } else if (
    ['overdue', 'expired', 'critical', 'cancelled', 'rejected', 'lost', 'voided', 'absent', 'unpaid', 'removed', 'out of stock'].some(
      (k) => s.includes(k)
    )
  ) {
    tone = 'bg-red-50 text-[#DC2626] border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800';
    Icon = XCircle;
  } else if (['review', 'claim', 'under service', 'replacement pending', 'under review', 'requested'].some((k) => s.includes(k))) {
    tone = 'bg-violet-50 text-[#7C3AED] border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800';
    Icon = Eye;
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        tone,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: PriorityLevel | string }) {
  const map: Record<string, string> = {
    Urgent: 'bg-red-50 text-[#DC2626] border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
    High: 'bg-amber-50 text-[#B45309] border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    Normal: 'bg-blue-50 text-[#2563EB] border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
    Low: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium', map[priority] || map.Normal)}>
      {priority}
    </span>
  );
}

export function CurrencyDisplay({ paise, className }: { paise: Paise | undefined | null; className?: string }) {
  return <span className={cn('tabular-nums font-medium', className)}>{formatINR(paise)}</span>;
}

export function DateDisplay({ date, className }: { date?: string | null; className?: string }) {
  return <span className={cn('tabular-nums', className)}>{formatDate(date)}</span>;
}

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
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-[24px] sm:text-[26px] font-heading font-semibold text-foreground leading-tight">
            {title}
          </h1>
          {badge}
        </div>
        {description && <p className="text-[13px] text-muted-foreground mt-0.5">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title = 'No records found',
  description = 'Try adjusting your filters or create a new record.',
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-[12px] border border-dashed border-border bg-card">
      <div className="h-11 w-11 rounded-full bg-secondary flex items-center justify-center text-primary mb-3">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="text-xs text-muted-foreground mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = 'ocean',
  onClick,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  tone?: 'ocean' | 'aqua' | 'emerald' | 'amber' | 'red' | 'violet';
  onClick?: () => void;
}) {
  const tones: Record<string, string> = {
    ocean: 'bg-[#EAF4F8] text-[#145C78] dark:bg-[#1D3949] dark:text-[#62CEE3]',
    aqua: 'bg-[#DDF5F3] text-[#0B9DAD] dark:bg-[#153A44] dark:text-[#41D6C3]',
    emerald: 'bg-emerald-50 text-[#15803D] dark:bg-emerald-950/50 dark:text-emerald-300',
    amber: 'bg-amber-50 text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300',
    red: 'bg-red-50 text-[#DC2626] dark:bg-red-950/50 dark:text-red-300',
    violet: 'bg-violet-50 text-[#7C3AED] dark:bg-violet-950/50 dark:text-violet-300',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'text-left rounded-[12px] border border-border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-sm w-full',
        onClick ? 'cursor-pointer' : 'cursor-default'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[12px] font-medium text-muted-foreground truncate">{label}</div>
          <div className="text-[26px] font-heading font-semibold text-foreground tabular-nums leading-tight mt-1">
            {value}
          </div>
          {sub && <div className="text-[11px] text-muted-foreground mt-1 truncate">{sub}</div>}
        </div>
        <div className={cn('h-9 w-9 rounded-[8px] flex items-center justify-center shrink-0', tones[tone])}>
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </div>
      </div>
    </button>
  );
}
