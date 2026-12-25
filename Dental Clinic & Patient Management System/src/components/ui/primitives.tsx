import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

// Button
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary: 'bg-primary text-white hover:bg-primary-hover shadow-sm',
      secondary: 'bg-secondary text-white hover:opacity-90 shadow-sm',
      outline: 'border border-border bg-surface text-text-primary hover:bg-surface-secondary',
      ghost: 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary',
      danger: 'bg-danger text-white hover:opacity-90 shadow-sm',
      success: 'bg-success text-white hover:opacity-90 shadow-sm',
    };
    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      xs: 'h-7 px-2.5 text-xs rounded-md',
      sm: 'h-8 px-3 text-xs rounded-button',
      md: 'h-9 px-3.5 text-sm rounded-button',
      lg: 'h-10 px-4 text-sm rounded-button',
      icon: 'h-9 w-9 rounded-button',
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 font-medium transition-colors whitespace-nowrap disabled:pointer-events-none disabled:opacity-50',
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

// Input
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-input border border-border bg-surface px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted transition-colors focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

// Select native styled for reliability & accessibility
export const NativeSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-9 w-full rounded-input border border-border bg-surface px-3 py-1.5 text-sm text-text-primary transition-colors focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
NativeSelect.displayName = 'NativeSelect';

// Textarea
export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[80px] w-full rounded-input border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none disabled:opacity-60',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

// Label
export const Label: React.FC<React.LabelHTMLAttributes<HTMLLabelElement>> = ({
  className,
  ...props
}) => (
  <label
    className={cn('block text-xs font-semibold text-text-secondary mb-1', className)}
    {...props}
  />
);

// Card
export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn('rounded-card border border-border bg-surface shadow-soft', className)}
    {...props}
  />
);

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => (
  <div
    className={cn('flex items-center justify-between gap-2 border-b border-border/70 px-5 py-3.5', className)}
    {...props}
  />
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  className,
  ...props
}) => (
  <h3
    className={cn('font-heading text-[15px] font-bold tracking-tight text-text-primary', className)}
    {...props}
  />
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => <div className={cn('p-5', className)} {...props} />;

// Badge & StatusBadge
export const Badge: React.FC<
  React.HTMLAttributes<HTMLSpanElement> & {
    tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'secondary';
  }
> = ({ className, tone = 'neutral', ...props }) => {
  const tones = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    primary: 'bg-primary/12 text-primary border-primary/25',
    secondary: 'bg-secondary/12 text-secondary border-secondary/25',
    success: 'bg-success/12 text-success border-success/25',
    warning: 'bg-warning/14 text-warning border-warning/30',
    danger: 'bg-danger/12 text-danger border-danger/25',
    info: 'bg-info/12 text-info border-info/25',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        tones[tone],
        className
      )}
      {...props}
    />
  );
};

export function getStatusTone(status?: string): 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'secondary' {
  const s = (status || '').toLowerCase();
  if (
    s.includes('paid') && !s.includes('partial') ||
    s.includes('complete') ||
    s.includes('available') ||
    s.includes('active') ||
    s.includes('approved') ||
    s.includes('received') ||
    s.includes('settled') ||
    s.includes('resolved') ||
    s.includes('present') ||
    s.includes('confirmed')
  ) {
    if (s.includes('partially')) return 'warning';
    return 'success';
  }
  if (
    s.includes('overdue') ||
    s.includes('cancel') ||
    s.includes('reject') ||
    s.includes('no show') ||
    s.includes('expired') ||
    s.includes('out of service') ||
    s.includes('absent') ||
    s.includes('declined')
  ) {
    return 'danger';
  }
  if (
    s.includes('pending') ||
    s.includes('waiting') ||
    s.includes('partial') ||
    s.includes('due') ||
    s.includes('turnover') ||
    s.includes('maintenance') ||
    s.includes('review') ||
    s.includes('adjustment') ||
    s.includes('half day')
  ) {
    return 'warning';
  }
  if (
    s.includes('progress') ||
    s.includes('consultation') ||
    s.includes('treatment') ||
    s.includes('occupied') ||
    s.includes('checked in') ||
    s.includes('sent') ||
    s.includes('ordered') ||
    s.includes('scheduled') ||
    s.includes('reserved') ||
    s.includes('accepted')
  ) {
    return 'info';
  }
  return 'neutral';
}

export const StatusBadge: React.FC<{ status?: string; className?: string }> = ({ status, className }) => (
  <Badge tone={getStatusTone(status)} className={className}>
    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
    {status || '—'}
  </Badge>
);

// Dialog
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { size?: 'sm' | 'md' | 'lg' | 'xl' | 'full' }
>(({ className, children, size = 'md', ...props }, ref) => {
  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-6xl',
  };
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[1px]" />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          'fixed left-1/2 top-1/2 z-50 w-[calc(100%-24px)] -translate-x-1/2 -translate-y-1/2 rounded-dialog border border-border bg-surface shadow-elevated max-h-[90vh] flex flex-col overflow-hidden focus:outline-none',
          sizes[size],
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          className="absolute right-3.5 top-3.5 rounded-md p-1 text-text-muted hover:bg-surface-secondary hover:text-text-primary"
          aria-label="Close dialog"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});
DialogContent.displayName = 'DialogContent';

export const DialogHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('border-b border-border px-5 py-4 pr-12', className)} {...props} />
);

export const DialogTitle: React.FC<React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>> = ({
  className,
  ...props
}) => (
  <DialogPrimitive.Title
    className={cn('font-heading text-lg font-bold text-text-primary', className)}
    {...props}
  />
);

export const DialogBody: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('overflow-y-auto px-5 py-4 flex-1', className)} {...props} />
);

export const DialogFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn('flex items-center justify-end gap-2 border-t border-border bg-surface-secondary/40 px-5 py-3', className)}
    {...props}
  />
);

// PageHeader
export const PageHeader: React.FC<{
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}> = ({ title, description, actions, badge }) => (
  <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-heading text-[24px] sm:text-[26px] font-bold tracking-tight text-text-primary leading-tight">
          {title}
        </h1>
        {badge}
      </div>
      {description && <p className="mt-1 text-[13.5px] text-text-secondary">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

// EmptyState
export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-border bg-surface/60 px-6 py-12 text-center">
    {icon && (
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-secondary text-primary">
        {icon}
      </div>
    )}
    <h4 className="font-heading text-base font-bold text-text-primary">{title}</h4>
    <p className="mt-1 max-w-md text-sm text-text-secondary">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

// KPI Stat Card
export const StatCard: React.FC<{
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  tone?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';
  onClick?: () => void;
}> = ({ label, value, sublabel, icon, tone = 'primary', onClick }) => {
  const toneCls = {
    primary: 'bg-primary/10 text-primary',
    secondary: 'bg-secondary/10 text-secondary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/12 text-warning',
    danger: 'bg-danger/10 text-danger',
    info: 'bg-info/10 text-info',
  }[tone];

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick(); } : undefined}
      className={cn(
        'rounded-card border border-border bg-surface p-4 shadow-soft transition-all',
        onClick && 'cursor-pointer hover:border-primary/45 hover:bg-surface-secondary/35'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-semibold text-text-secondary">{label}</span>
        {icon && (
          <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', toneCls)}>
            {icon}
          </div>
        )}
      </div>
      <div className="mt-2 font-heading text-[24px] font-bold tracking-tight text-text-primary tabular-nums leading-none">
        {value}
      </div>
      {sublabel && <div className="mt-1.5 text-[11.5px] text-text-muted">{sublabel}</div>}
    </div>
  );
};
