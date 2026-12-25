import React from 'react';
import { cn, statusTone } from '@/utils/format';
import { X } from 'lucide-react';

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'default' | 'status' | 'mono' | 'accent' | 'navy';
  className?: string;
}> = ({ children, variant = 'default', className }) => {
  if (variant === 'status') {
    const tone = statusTone(typeof children === 'string' ? children : '');
    return (
      <span
        className={cn(
          'inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium border whitespace-nowrap',
          tone.bg,
          tone.text,
          tone.border,
          className,
        )}
      >
        {children}
      </span>
    );
  }
  if (variant === 'mono') {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded px-1.5 py-0.5 font-mono-tech text-[11px] bg-[var(--surface-alt)] text-[var(--text-primary)] border border-[var(--border)] whitespace-nowrap',
          className,
        )}
      >
        {children}
      </span>
    );
  }
  if (variant === 'accent') {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/25 whitespace-nowrap',
          className,
        )}
      >
        {children}
      </span>
    );
  }
  if (variant === 'navy') {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium bg-[#243b53] text-white whitespace-nowrap',
          className,
        )}
      >
        {children}
      </span>
    );
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium bg-[var(--surface-alt)] text-[var(--text-secondary)] border border-[var(--border)] whitespace-nowrap',
        className,
      )}
    >
      {children}
    </span>
  );
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger' | 'outline';
    size?: 'sm' | 'md' | 'icon';
  }
> = ({ variant = 'secondary', size = 'md', className, type = 'button', ...props }) => {
  const base =
    'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/50 disabled:opacity-50 disabled:pointer-events-none cursor-pointer whitespace-nowrap';
  const variants = {
    primary: 'bg-[#243b53] text-white hover:bg-[#172b3d] dark:bg-[#a9c5de] dark:text-[#111820] dark:hover:bg-[#91b3d2]',
    accent: 'bg-[#b85c38] text-white hover:bg-[#9c4c2d]',
    secondary: 'bg-[var(--surface-alt)] text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--border-strong)]',
    outline: 'bg-transparent text-[var(--text-primary)] border border-[var(--border)] hover:bg-[var(--surface-alt)]',
    ghost: 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] hover:text-[var(--text-primary)]',
    danger: 'bg-[#b54545] text-white hover:bg-[#973737]',
  };
  const sizes = {
    sm: 'h-8 px-2.5 text-xs',
    md: 'h-9 px-3.5 text-xs sm:text-sm',
    icon: 'h-8 w-8 p-0',
  };
  return <button type={type} className={cn(base, variants[variant], sizes[size], className)} {...props} />;
};

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn(
      'rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-[0_1px_2px_rgba(23,33,43,0.04)]',
      className,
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
      'flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35 focus-visible:border-[var(--primary)] disabled:opacity-50',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35 focus-visible:border-[var(--primary)] disabled:opacity-50',
      className,
    )}
    {...props}
  />
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[80px] w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/35 focus-visible:border-[var(--primary)] disabled:opacity-50',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Label: React.FC<React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }> = ({
  children,
  required,
  className,
  ...props
}) => (
  <label
    className={cn('block text-xs font-medium text-[var(--text-secondary)] mb-1', className)}
    {...props}
  >
    {children}
    {required && <span className="text-[#b54545] ml-0.5">*</span>}
  </label>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'lg', children }) => {
  if (!open) return null;
  const maxW = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
    full: 'max-w-[96vw]',
  }[size];
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-3 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-2xl flex flex-col max-h-[92vh]',
          maxW,
        )}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-[var(--border)]">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
            {subtitle && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close modal">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
      </div>
    </div>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  badge?: string;
  actions?: React.ReactNode;
  disclaimer?: string;
}> = ({ title, subtitle, badge, actions, disclaimer }) => (
  <div className="mb-4">
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {title}
          </h1>
          {badge && <Badge variant="accent">{badge}</Badge>}
        </div>
        {subtitle && (
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
    {disclaimer && (
      <div className="mt-2.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-800 dark:text-amber-300">
        {disclaimer}
      </div>
    )}
  </div>
);

export const KPICard: React.FC<{
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  accent?: 'navy' | 'terracotta' | 'success' | 'warning' | 'danger' | 'info';
  onClick?: () => void;
}> = ({ label, value, sublabel, icon, accent = 'navy', onClick }) => {
  const borderAccent = {
    navy: 'border-t-[#243b53] dark:border-t-[#a9c5de]',
    terracotta: 'border-t-[#b85c38]',
    success: 'border-t-[#36775e]',
    warning: 'border-t-[#b7812c]',
    danger: 'border-t-[#b54545]',
    info: 'border-t-[#3675a9]',
  }[accent];
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'text-left w-full rounded-lg border border-[var(--border)] border-t-2 bg-[var(--surface)] p-3.5 transition-all hover:shadow-md hover:border-[var(--border-strong)]',
        borderAccent,
        onClick ? 'cursor-pointer' : 'cursor-default',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
          {label}
        </span>
        {icon && <span className="text-[var(--text-secondary)] shrink-0">{icon}</span>}
      </div>
      <div className="mt-1.5 text-xl font-bold tabular-nums text-[var(--text-primary)] font-display">
        {value}
      </div>
      {sublabel && (
        <div className="mt-1 text-[11px] text-[var(--text-secondary)] truncate">{sublabel}</div>
      )}
    </button>
  );
};
