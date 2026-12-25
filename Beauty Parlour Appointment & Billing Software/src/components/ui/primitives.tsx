import React from 'react';
import { cn } from '@/utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants = {
      primary: 'bg-primary text-white dark:text-[#19151C] hover:bg-primary-hover shadow-xs',
      secondary: 'bg-secondary text-white dark:text-[#19151C] hover:opacity-90',
      outline: 'border border-border bg-card text-text hover:bg-surface',
      ghost: 'bg-transparent text-text-secondary hover:bg-surface hover:text-text',
      danger: 'bg-error text-white dark:text-[#19151C] hover:opacity-90',
      success: 'bg-success text-white dark:text-[#19151C] hover:opacity-90',
    };
    const sizes = {
      sm: 'h-8 px-3 text-xs gap-1.5',
      md: 'h-9 px-4 text-sm gap-2',
      lg: 'h-11 px-5 text-sm gap-2',
      icon: 'h-9 w-9 p-0',
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center rounded-lg font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 whitespace-nowrap',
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

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn('rounded-xl border border-border bg-card text-text shadow-[0_1px_2px_rgba(42,32,41,0.04)]', className)}
    {...props}
  />
);

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-lg border border-border bg-card px-3 text-sm text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'h-9 w-full rounded-lg border border-border bg-card px-3 text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Select.displayName = 'Select';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full rounded-lg border border-border bg-card p-3 text-sm text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';

export const Label: React.FC<React.LabelHTMLAttributes<HTMLLabelElement>> = ({ className, ...props }) => (
  <label className={cn('text-xs font-semibold text-text-secondary mb-1.5 block', className)} {...props} />
);

type BadgeTone = 'success' | 'info' | 'warning' | 'error' | 'primary' | 'neutral' | 'lavender';

const TONE_MAP: Record<BadgeTone, string> = {
  success: 'bg-success/12 text-success border-success/25',
  info: 'bg-info/12 text-info border-info/25',
  warning: 'bg-warning/12 text-warning border-warning/25',
  error: 'bg-error/12 text-error border-error/25',
  primary: 'bg-primary/12 text-primary border-primary/25',
  lavender: 'bg-lavender/12 text-lavender border-lavender/25',
  neutral: 'bg-surface text-text-secondary border-border',
};

export function getStatusTone(status: string): BadgeTone {
  const s = status.toLowerCase();
  if (['active', 'completed', 'paid', 'confirmed', 'approved', 'accepted', 'closed', 'present', 'available', 'allocated', 'paid recorded', 'paid out', 'converted', 'reviewed', 'resolved', 'vip', 'received'].includes(s)) {
    return 'success';
  }
  if (['in service', 'in progress', 'arrived', 'called', 'assigned', 'scheduled', 'trial scheduled', 'ordered manually', 'dispatched', 'partially paid', 'partially redeemed', 'partially received', 'deposit paid', 'new', 'contacted', 'ready', 'shared manually', 'recorded'].includes(s)) {
    return 'info';
  }
  if (['waiting', 'tentative', 'requested', 'pending', 'pending approval', 'draft', 'low stock', 'near expiry', 'expiring soon', 'late', 'submitted', 'under review', 'awaiting advance', 'negotiation', 'follow-up pending', 'cleaning', 'reserved'].includes(s)) {
    return 'warning';
  }
  if (['cancelled', 'no-show', 'expired', 'out of stock', 'overdue', 'void', 'rejected', 'lost', 'absent', 'quarantined', 'inactive', 'archived', 'left without service', 'reversed', 'unpaid'].includes(s)) {
    return 'error';
  }
  return 'neutral';
}

export const Badge: React.FC<{ children: React.ReactNode; tone?: BadgeTone; className?: string }> = ({
  children,
  tone,
  className,
}) => {
  const resolved = tone ?? (typeof children === 'string' ? getStatusTone(children) : 'neutral');
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_MAP[resolved],
        className,
      )}
    >
      {children}
    </span>
  );
};

export const PageHeader: React.FC<{
  title: string;
  description?: string;
  actions?: React.ReactNode;
}> = ({ title, description, actions }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h1 className="text-2xl font-bold text-text">{title}</h1>
      {description && <p className="mt-1 text-sm text-text-secondary">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const KpiCard: React.FC<{
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  tone?: BadgeTone;
  onClick?: () => void;
}> = ({ label, value, sublabel, icon, tone = 'primary', onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      'group rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/40 hover:shadow-sm w-full',
      onClick ? 'cursor-pointer' : 'cursor-default',
    )}
  >
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-xs font-medium text-text-secondary truncate">{label}</p>
        <p className="mt-2 text-2xl sm:text-[26px] font-bold text-text tabular-nums leading-tight">{value}</p>
        {sublabel && <p className="mt-1 text-xs text-text-muted truncate">{sublabel}</p>}
      </div>
      <div className={cn('rounded-lg p-2.5 shrink-0 border', TONE_MAP[tone])}>{icon}</div>
    </div>
  </button>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, onClose, title, description, size = 'md', children }) => {
  if (!open) return null;
  const maxW = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
  }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/45 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cn('relative z-10 w-full rounded-xl border border-border bg-card shadow-xl max-h-[90vh] flex flex-col', maxW)}
      >
        <div className="flex items-start justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-text">{title}</h2>
            {description && <p className="text-xs text-text-secondary mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface hover:text-text cursor-pointer"
          >
            ✕
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface/40 px-6 py-12 text-center">
    {icon && <div className="mb-3 rounded-full bg-soft-accent p-3 text-primary">{icon}</div>}
    <p className="text-sm font-semibold text-text">{title}</p>
    {description && <p className="mt-1 max-w-md text-xs text-text-secondary">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
