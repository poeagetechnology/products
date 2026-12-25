import React from 'react';
import { cn } from '@/utils/cn';
import { X, AlertTriangle, Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<string, string> = {
      primary: 'bg-primary text-white hover:bg-primary-hover shadow-sm',
      secondary: 'bg-surface-secondary text-foreground hover:opacity-90 border border-border',
      outline: 'bg-surface text-foreground border border-border hover:bg-surface-secondary/60',
      ghost: 'bg-transparent text-foreground hover:bg-surface-secondary/70',
      danger: 'bg-danger text-white hover:opacity-90 shadow-sm',
      accent: 'bg-accent text-white hover:opacity-90 shadow-sm',
    };
    const sizes: Record<string, string> = {
      sm: 'h-8 px-3 text-xs rounded-btn',
      md: 'h-9 px-4 text-sm rounded-btn',
      lg: 'h-10 px-5 text-sm rounded-btn',
      icon: 'h-9 w-9 p-0 rounded-btn',
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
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
    className={cn(
      'rounded-card border border-border bg-surface shadow-card text-foreground',
      className,
    )}
    {...props}
  />
);

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('flex items-center justify-between gap-3 px-5 py-4 border-b border-border', className)} {...props} />
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({ className, ...props }) => (
  <h3 className={cn('font-heading text-[16px] font-semibold leading-tight text-foreground', className)} {...props} />
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('p-5', className)} {...props} />
);

export const Label: React.FC<React.LabelHTMLAttributes<HTMLLabelElement>> = ({ className, ...props }) => (
  <label
    className={cn('mb-1 block text-xs font-medium text-muted-foreground', className)}
    {...props}
  />
);

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-input border border-border bg-surface px-3 text-sm text-foreground placeholder:text-subtle-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full rounded-input border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-subtle-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'h-9 w-full rounded-input border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = 'Select';

const STATUS_STYLE_MAP: Record<string, string> = {
  // Positive
  Confirmed: 'bg-success/12 text-success border-success/25',
  'Confirmed — Demo': 'bg-success/12 text-success border-success/25',
  'Booking Confirmed': 'bg-success/12 text-success border-success/25',
  Completed: 'bg-success/12 text-success border-success/25',
  Paid: 'bg-success/12 text-success border-success/25',
  'Paid — Demo': 'bg-success/12 text-success border-success/25',
  'Recorded — Demo': 'bg-success/12 text-success border-success/25',
  'Recorded Paid — Demo': 'bg-success/12 text-success border-success/25',
  Approved: 'bg-success/12 text-success border-success/25',
  Active: 'bg-success/12 text-success border-success/25',
  Available: 'bg-success/12 text-success border-success/25',
  Present: 'bg-success/12 text-success border-success/25',
  Resolved: 'bg-success/12 text-success border-success/25',
  'Accepted — Demo': 'bg-success/12 text-success border-success/25',
  'Issued — Demo': 'bg-success/12 text-success border-success/25',
  'Ready for Departure': 'bg-success/12 text-success border-success/25',
  Ready: 'bg-success/12 text-success border-success/25',
  Converted: 'bg-success/12 text-success border-success/25',
  'Converted to Booking': 'bg-success/12 text-success border-success/25',

  // Info
  'New Lead': 'bg-info/12 text-info border-info/25',
  Contacted: 'bg-info/12 text-info border-info/25',
  Qualified: 'bg-info/12 text-info border-info/25',
  'Requirements Collected': 'bg-info/12 text-info border-info/25',
  'Itinerary Preparing': 'bg-info/12 text-info border-info/25',
  'Quotation Ready': 'bg-info/12 text-info border-info/25',
  'Quotation Sent — Demo': 'bg-info/12 text-info border-info/25',
  'Shared — Demo': 'bg-info/12 text-info border-info/25',
  Open: 'bg-info/12 text-info border-info/25',
  'Open for Booking — Demo': 'bg-info/12 text-info border-info/25',
  Issued: 'bg-info/12 text-info border-info/25',
  Scheduled: 'bg-info/12 text-info border-info/25',
  Upcoming: 'bg-info/12 text-info border-info/25',
  'In Progress': 'bg-info/12 text-info border-info/25',
  'Arrangements in Progress': 'bg-info/12 text-info border-info/25',
  Assigned: 'bg-info/12 text-info border-info/25',
  Prepared: 'bg-info/12 text-info border-info/25',
  'Reviewed — Demo': 'bg-info/12 text-info border-info/25',
  'Received — Demo': 'bg-info/12 text-info border-info/25',
  Planning: 'bg-info/12 text-info border-info/25',
  Normal: 'bg-info/12 text-info border-info/25',

  // Warning
  Negotiation: 'bg-warning/15 text-warning border-warning/30',
  Pending: 'bg-warning/15 text-warning border-warning/30',
  'Pending Deposit': 'bg-warning/15 text-warning border-warning/30',
  'Pending Approval': 'bg-warning/15 text-warning border-warning/30',
  'Approval Required': 'bg-warning/15 text-warning border-warning/30',
  'Awaiting Confirmation': 'bg-warning/15 text-warning border-warning/30',
  'Partially Paid': 'bg-warning/15 text-warning border-warning/30',
  Due: 'bg-warning/15 text-warning border-warning/30',
  Tentative: 'bg-warning/15 text-warning border-warning/30',
  'Under Review': 'bg-warning/15 text-warning border-warning/30',
  Requested: 'bg-warning/15 text-warning border-warning/30',
  'Requested — Demo': 'bg-warning/15 text-warning border-warning/30',
  'On Leave': 'bg-warning/15 text-warning border-warning/30',
  'Fully Booked': 'bg-warning/15 text-warning border-warning/30',
  Draft: 'bg-surface-secondary text-muted-foreground border-border',
  Low: 'bg-surface-secondary text-muted-foreground border-border',

  // Danger
  Lost: 'bg-danger/12 text-danger border-danger/25',
  Overdue: 'bg-danger/12 text-danger border-danger/25',
  Cancelled: 'bg-danger/12 text-danger border-danger/25',
  Rejected: 'bg-danger/12 text-danger border-danger/25',
  Expired: 'bg-danger/12 text-danger border-danger/25',
  'Declined — Demo': 'bg-danger/12 text-danger border-danger/25',
  High: 'bg-danger/12 text-danger border-danger/25',
  Archived: 'bg-surface-secondary text-subtle-foreground border-border',
};

export const StatusBadge: React.FC<{ status: string; className?: string }> = ({
  status,
  className,
}) => {
  const tone =
    STATUS_STYLE_MAP[status] || 'bg-surface-secondary text-muted-foreground border-border';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
        tone,
        className,
      )}
    >
      {status}
    </span>
  );
};

export const Badge: React.FC<
  React.HTMLAttributes<HTMLSpanElement> & { variant?: 'default' | 'primary' | 'accent' | 'outline' }
> = ({ className, variant = 'default', ...props }) => {
  const styles = {
    default: 'bg-surface-secondary text-foreground',
    primary: 'bg-primary/12 text-primary',
    accent: 'bg-accent/15 text-accent',
    outline: 'border border-border text-muted-foreground',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        styles[variant],
        className,
      )}
      {...props}
    />
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'md', children, footer }) => {
  if (!open) return null;
  const maxW = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
    full: 'max-w-6xl',
  }[size];
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 sm:p-5 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          'flex max-h-[92vh] w-full flex-col rounded-dialog border border-border bg-surface shadow-elevated',
          maxW,
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="font-heading text-lg font-semibold text-foreground">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-secondary hover:text-foreground"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3.5 bg-surface-secondary/30 rounded-b-dialog">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'danger' | 'primary';
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  variant = 'danger',
}) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    size="sm"
    footer={
      <>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={variant}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </>
    }
  >
    <div className="flex items-start gap-3">
      <div className="rounded-full bg-danger/10 p-2 text-danger shrink-0">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
    </div>
  </Modal>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-border bg-surface/50 px-6 py-12 text-center">
    {icon && <div className="mb-3 rounded-full bg-surface-secondary p-3 text-primary">{icon}</div>}
    <h4 className="font-heading text-base font-semibold text-foreground">{title}</h4>
    <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const LoadingSpinner: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-12 gap-2.5 text-muted-foreground">
    <Loader2 className="h-6 w-6 animate-spin text-primary" />
    <span className="text-sm">{label}</span>
  </div>
);

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  badges?: React.ReactNode;
}> = ({ title, subtitle, actions, badges }) => (
  <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="font-heading text-[24px] sm:text-[28px] font-bold leading-tight text-foreground">
          {title}
        </h1>
        {badges}
      </div>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'accent' | 'info';
  onClick?: () => void;
}> = ({ label, value, hint, icon, tone = 'primary', onClick }) => {
  const toneClasses = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/12 text-success',
    warning: 'bg-warning/15 text-warning',
    danger: 'bg-danger/12 text-danger',
    accent: 'bg-accent/15 text-accent',
    info: 'bg-info/12 text-info',
  }[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'w-full rounded-card border border-border bg-surface p-4 text-left shadow-card transition-all',
        onClick ? 'hover:border-primary/40 hover:shadow-elevated cursor-pointer' : 'cursor-default',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-muted-foreground truncate">{label}</div>
          <div className="mt-1.5 font-heading text-[24px] sm:text-[26px] font-bold leading-none text-foreground tabular-nums">
            {value}
          </div>
          {hint && <div className="mt-1.5 text-[11px] text-subtle-foreground truncate">{hint}</div>}
        </div>
        {icon && <div className={cn('rounded-lg p-2.5 shrink-0', toneClasses)}>{icon}</div>}
      </div>
    </button>
  );
};

export const Tabs: React.FC<{
  tabs: { id: string; label: string; count?: number }[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}> = ({ tabs, activeTab, onChange, className }) => (
  <div
    className={cn(
      'flex items-center gap-1 overflow-x-auto border-b border-border pb-px',
      className,
    )}
    role="tablist"
  >
    {tabs.map((tab) => {
      const active = tab.id === activeTab;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(tab.id)}
          className={cn(
            'inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
            active
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          <span>{tab.label}</span>
          {tab.count !== undefined && (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                active ? 'bg-primary/15 text-primary' : 'bg-surface-secondary text-muted-foreground',
              )}
            >
              {tab.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);
