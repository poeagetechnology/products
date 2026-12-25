import React from 'react';
import { X, AlertCircle, CheckCircle2, Clock, PauseCircle, XCircle, Info } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'bronze';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<string, string> = {
      primary: 'bg-primary text-white hover:bg-primary-hover shadow-sm',
      secondary: 'bg-secondary text-foreground hover:opacity-90 border border-border',
      outline: 'bg-transparent border border-border text-foreground hover:bg-secondary',
      ghost: 'bg-transparent text-foreground hover:bg-secondary',
      danger: 'bg-[var(--error)] text-white hover:opacity-90',
      bronze: 'bg-bronze text-white hover:opacity-90 shadow-sm',
    };
    const sizes: Record<string, string> = {
      sm: 'h-8 px-3 text-xs rounded-btn',
      md: 'h-9 px-4 text-sm rounded-btn',
      lg: 'h-11 px-5 text-sm rounded-btn',
      icon: 'h-9 w-9 p-0 rounded-btn justify-center',
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('bg-card border border-border rounded-card shadow-soft', className)}
      {...props}
    />
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-input border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'h-9 w-full rounded-input border border-border bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = 'Select';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full rounded-input border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';

export function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[13px] font-medium text-foreground">
        {label}
        {required && <span className="text-[var(--error)] ml-0.5">*</span>}
      </span>
      {children}
      {error && <span className="block text-xs text-[var(--error)]">{error}</span>}
    </label>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = (status || '').toLowerCase();
  let tone = 'bg-secondary text-foreground border-border';
  let IconCmp: React.ComponentType<{ className?: string }> = Info;

  if (
    ['active', 'paid', 'paid recorded', 'completed', 'approved', 'present', 'renewed', 'received', 'accepted', 'achieved', 'in stock', 'available', 'resolved', 'closed', 'posted', 'applied', 'settled', 'logged', 'on duty'].some((k) => s === k)
  ) {
    tone = 'bg-success-bg text-success border-success/20';
    IconCmp = CheckCircle2;
  } else if (
    ['expired', 'cancelled', 'rejected', 'overdue', 'absent', 'out of stock', 'no-show', 'void', 'reversed', 'damaged', 'rework required', 'not renewing'].some((k) => s === k)
  ) {
    tone = 'bg-error-bg text-error border-error/20';
    IconCmp = XCircle;
  } else if (
    ['frozen', 'in transit', 'scheduled', 'scheduled activation', 'in progress', 'in service', 'assigned', 'checked in', 'discussion', 'renewal discussion', 'under review', 'partially paid', 'partially used', 'partially received', 'draft', 'open', 'planned'].some((k) => s.includes(k))
  ) {
    tone = 'bg-info-bg text-info border-info/20';
    IconCmp = s.includes('frozen') ? PauseCircle : Clock;
  } else if (
    ['pending', 'expiring', 'near expiry', 'low stock', 'late', 'half-day', 'waiting', 'partial', 'quarantined', 'needs attention', 'service due', 'requested', 'submitted', 'on leave', 'follow-up required', 'high', 'break', 'leave conflict'].some((k) => s.includes(k))
  ) {
    tone = 'bg-warning-bg text-warning border-warning/20';
    IconCmp = AlertCircle;
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 text-[11.5px] font-medium rounded-full border whitespace-nowrap',
        tone,
        className,
      )}
    >
      <IconCmp className="w-3 h-3 shrink-0" />
      {status}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  icon,
  tone = 'primary',
  onClick,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: React.ReactNode;
  tone?: 'primary' | 'bronze' | 'success' | 'warning' | 'error' | 'info';
  onClick?: () => void;
}) {
  const toneClass: Record<string, string> = {
    primary: 'bg-primary/10 text-primary',
    bronze: 'bg-bronze-bg text-bronze',
    success: 'bg-success-bg text-success',
    warning: 'bg-warning-bg text-warning',
    error: 'bg-error-bg text-error',
    info: 'bg-info-bg text-info',
  };
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      className={cn(
        'bg-card border border-border rounded-card p-4 shadow-soft transition-all',
        onClick && 'cursor-pointer hover:border-primary/40 hover:shadow-elevated',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12.5px] font-medium text-muted-foreground leading-snug">{label}</span>
        {icon && <div className={cn('p-2 rounded-lg shrink-0', toneClass[tone])}>{icon}</div>}
      </div>
      <div className="mt-2 font-heading text-2xl sm:text-[28px] font-semibold tracking-tight text-foreground tabular-nums">
        {value}
      </div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
      <div>
        <h1 className="font-heading text-2xl sm:text-[26px] font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        {description && <p className="text-sm text-muted-foreground mt-0.5">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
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
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center mb-3 text-muted-foreground">
        <Info className="w-5 h-5" />
      </div>
      <p className="font-heading text-sm font-semibold text-foreground">{title}</p>
      {description && <p className="text-xs text-muted-foreground mt-1 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  if (!open) return null;
  const maxW: Record<string, string> = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full bg-card border border-border rounded-card shadow-elevated max-h-[90vh] flex flex-col overflow-hidden',
          maxW[size],
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border">
          <div>
            <h2 className="font-heading text-base font-semibold text-foreground">{title}</h2>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ key: string; label: string; count?: number }>;
  active: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="flex items-center gap-1 border-b border-border overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={cn(
            'px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5',
            active === t.key
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {t.label}
          {typeof t.count === 'number' && (
            <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-secondary text-muted-foreground tabular-nums">
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
