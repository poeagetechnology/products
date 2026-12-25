import React from 'react';
import { cn } from '@/utils/cn';

export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg' | 'icon';
  }
>(({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
  const variants = {
    primary: 'bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm',
    secondary: 'bg-surface-secondary text-foreground hover:bg-border/60 border border-border',
    outline: 'border border-border bg-surface text-foreground hover:bg-surface-secondary',
    ghost: 'hover:bg-surface-secondary text-foreground',
    danger: 'bg-danger text-white hover:opacity-90 shadow-sm',
  };
  const sizes = {
    sm: 'h-8 px-3 text-xs rounded-[7px]',
    md: 'h-9 px-4 text-sm rounded-[7px]',
    lg: 'h-10 px-5 text-sm rounded-[7px]',
    icon: 'h-9 w-9 rounded-[7px] p-0 flex items-center justify-center',
  };
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
});
Button.displayName = 'Button';

export const Card = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      'bg-surface border border-border rounded-[10px] shadow-[0_1px_2px_rgba(38,33,42,0.04)]',
      className
    )}
    {...props}
  />
);

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'w-full h-9 px-3 text-sm bg-surface border border-border rounded-[7px] text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'w-full h-9 px-3 text-sm bg-surface border border-border rounded-[7px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary disabled:opacity-50',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full min-h-[76px] px-3 py-2 text-sm bg-surface border border-border rounded-[7px] text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Label = ({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label className={cn('block text-[13px] font-medium text-foreground-secondary mb-1', className)} {...props} />
);

const STATUS_STYLES: Record<string, string> = {
  // Success
  Active: 'bg-success/12 text-success border-success/25',
  Available: 'bg-success/12 text-success border-success/25',
  Confirmed: 'bg-success/12 text-success border-success/25',
  Completed: 'bg-success/12 text-success border-success/25',
  Paid: 'bg-success/12 text-success border-success/25',
  'Paid Recorded': 'bg-success/12 text-success border-success/25',
  Approved: 'bg-success/12 text-success border-success/25',
  Fulfilled: 'bg-success/12 text-success border-success/25',
  'Fully Allocated': 'bg-success/12 text-success border-success/25',
  'Handed Over': 'bg-success/12 text-success border-success/25',
  Returned: 'bg-success/12 text-success border-success/25',
  Present: 'bg-success/12 text-success border-success/25',
  'In Stock': 'bg-success/12 text-success border-success/25',
  Settled: 'bg-success/12 text-success border-success/25',
  Converted: 'bg-success/12 text-success border-success/25',
  Received: 'bg-success/12 text-success border-success/25',
  Delivered: 'bg-success/12 text-success border-success/25',
  'Refund Recorded': 'bg-success/12 text-success border-success/25',
  Refunded: 'bg-info/12 text-info border-info/25',
  // Info
  'Function in Progress': 'bg-info/12 text-info border-info/25',
  'In Progress': 'bg-info/12 text-info border-info/25',
  'Checked In': 'bg-info/12 text-info border-info/25',
  'Checked Out': 'bg-info/12 text-info border-info/25',
  Issued: 'bg-info/12 text-info border-info/25',
  Scheduled: 'bg-info/12 text-info border-info/25',
  Reserved: 'bg-info/12 text-info border-info/25',
  Held: 'bg-info/12 text-info border-info/25',
  Ready: 'bg-info/12 text-info border-info/25',
  'Ready for Handover': 'bg-info/12 text-info border-info/25',
  'Shared Manually': 'bg-info/12 text-info border-info/25',
  New: 'bg-info/12 text-info border-info/25',
  Contacted: 'bg-info/12 text-info border-info/25',
  // Warning
  'Tentative Hold': 'bg-warning/12 text-warning border-warning/25',
  'Active Hold': 'bg-warning/12 text-warning border-warning/25',
  'Partially Paid': 'bg-warning/12 text-warning border-warning/25',
  'Partially Returned': 'bg-warning/12 text-warning border-warning/25',
  'Partially Fulfilled': 'bg-warning/12 text-warning border-warning/25',
  Pending: 'bg-warning/12 text-warning border-warning/25',
  'Pending Review': 'bg-warning/12 text-warning border-warning/25',
  'Inspection Pending': 'bg-warning/12 text-warning border-warning/25',
  'Settlement Pending': 'bg-warning/12 text-warning border-warning/25',
  Requested: 'bg-warning/12 text-warning border-warning/25',
  'Low Stock': 'bg-warning/12 text-warning border-warning/25',
  Late: 'bg-warning/12 text-warning border-warning/25',
  Cleaning: 'bg-warning/12 text-warning border-warning/25',
  'Awaiting Advance': 'bg-warning/12 text-warning border-warning/25',
  'Follow-Up Pending': 'bg-warning/12 text-warning border-warning/25',
  'On Leave': 'bg-warning/12 text-warning border-warning/25',
  // Danger
  Overdue: 'bg-danger/12 text-danger border-danger/25',
  Cancelled: 'bg-danger/12 text-danger border-danger/25',
  Expired: 'bg-danger/12 text-danger border-danger/25',
  Unpaid: 'bg-danger/12 text-danger border-danger/25',
  Absent: 'bg-danger/12 text-danger border-danger/25',
  Rejected: 'bg-danger/12 text-danger border-danger/25',
  Void: 'bg-danger/12 text-danger border-danger/25',
  Lost: 'bg-danger/12 text-danger border-danger/25',
  Blocked: 'bg-danger/12 text-danger border-danger/25',
  'Maintenance Block': 'bg-danger/12 text-danger border-danger/25',
  'Confirmed Booking Conflict': 'bg-danger/12 text-danger border-danger/25',
  'Out of Stock': 'bg-danger/12 text-danger border-danger/25',
};

export const StatusBadge = ({ status, className }: { status: string; className?: string }) => (
  <span
    className={cn(
      'inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full border whitespace-nowrap',
      STATUS_STYLES[status] ?? 'bg-surface-secondary text-foreground-secondary border-border',
      className
    )}
  >
    {status}
  </span>
);

export const Modal = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  wide?: boolean;
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'bg-surface border border-border rounded-[12px] shadow-2xl w-full max-h-[90vh] flex flex-col overflow-hidden',
          wide ? 'max-w-4xl' : 'max-w-xl'
        )}
      >
        <div className="flex items-start justify-between px-5 py-4 border-b border-border bg-surface-secondary/40">
          <div>
            <h3 className="text-base font-bold text-foreground">{title}</h3>
            {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-muted hover:text-foreground px-2 py-1 rounded hover:bg-surface-secondary text-lg leading-none"
          >
            ×
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const PageHeader = ({
  title,
  description,
  actions,
  badge,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
    <div>
      <div className="flex items-center gap-2.5 flex-wrap">
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">{title}</h1>
        {badge}
      </div>
      {description && <p className="text-sm text-foreground-secondary mt-0.5">{description}</p>}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
  </div>
);

export const EmptyState = ({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) => (
  <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
    <div className="w-12 h-12 rounded-full bg-gold-bg flex items-center justify-center mb-3">
      <Icon className="w-6 h-6 text-gold" />
    </div>
    <h4 className="text-sm font-semibold text-foreground">{title}</h4>
    {description && <p className="text-xs text-muted mt-1 max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const KpiCard = ({
  label,
  value,
  subtext,
  icon: Icon,
  accent = 'primary',
  onClick,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ComponentType<{ className?: string }>;
  accent?: 'primary' | 'gold' | 'success' | 'info' | 'warning' | 'danger';
  onClick?: () => void;
}) => {
  const accentBg = {
    primary: 'bg-primary/10 text-primary',
    gold: 'bg-gold-bg text-gold',
    success: 'bg-success/10 text-success',
    info: 'bg-info/10 text-info',
    warning: 'bg-warning/10 text-warning',
    danger: 'bg-danger/10 text-danger',
  }[accent];
  return (
    <Card
      onClick={onClick}
      className={cn(
        'p-4 flex flex-col justify-between gap-2 transition-all',
        onClick && 'cursor-pointer hover:border-primary/40 hover:shadow-md'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-foreground-secondary leading-snug">{label}</span>
        {Icon && (
          <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', accentBg)}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div>
        <div className="text-xl sm:text-[23px] font-bold text-foreground tabular-nums tracking-tight">{value}</div>
        {subtext && <div className="text-[11px] text-muted mt-0.5">{subtext}</div>}
      </div>
    </Card>
  );
};
