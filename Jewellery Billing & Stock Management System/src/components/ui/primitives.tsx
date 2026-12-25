import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X, Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { BrandLogo } from '@/components/branding/BrandLogo';

/* ==================== BUTTON ==================== */
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border',
        outline: 'border border-border bg-card hover:bg-secondary/70 text-foreground',
        ghost: 'hover:bg-secondary/70 text-foreground',
        danger: 'bg-[var(--poeage-danger)] text-white hover:opacity-90',
        success: 'bg-[var(--poeage-success)] text-white hover:opacity-90',
        gold: 'bg-[var(--poeage-gold)] text-white hover:opacity-90',
      },
      size: {
        default: 'h-9 px-3.5 py-2',
        sm: 'h-8 px-2.5 text-xs',
        lg: 'h-10 px-5 text-sm',
        icon: 'h-9 w-9 p-0',
        'icon-sm': 'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  )
);
Button.displayName = 'Button';

/* ==================== CARD ==================== */
export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn(
      'rounded-xl border border-border bg-card text-card-foreground shadow-card',
      className
    )}
    {...props}
  />
);

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => <div className={cn('flex items-center justify-between gap-3 px-5 py-4 border-b border-border/70', className)} {...props} />;

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  className,
  ...props
}) => <h3 className={cn('font-heading text-[15px] font-semibold tracking-tight text-foreground', className)} {...props} />;

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => <div className={cn('p-5', className)} {...props} />;

/* ==================== BADGE ==================== */
export type BadgeTone =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'reserved'
  | 'transit'
  | 'archived'
  | 'gold';

const BADGE_TONES: Record<BadgeTone, string> = {
  default: 'bg-secondary text-secondary-foreground border-border',
  primary: 'bg-primary/10 text-primary border-primary/25',
  success: 'bg-[#16734A]/10 text-[#16734A] dark:text-[#4ADE80] border-[#16734A]/25',
  warning: 'bg-[#A56916]/10 text-[#A56916] dark:text-[#FBBF24] border-[#A56916]/25',
  danger: 'bg-[#BE3945]/10 text-[#BE3945] dark:text-[#F87171] border-[#BE3945]/25',
  info: 'bg-[#275F9D]/10 text-[#275F9D] dark:text-[#60A5FA] border-[#275F9D]/25',
  reserved: 'bg-[#7754A1]/10 text-[#7754A1] dark:text-[#C084FC] border-[#7754A1]/25',
  transit: 'bg-[#226D87]/10 text-[#226D87] dark:text-[#38BDF8] border-[#226D87]/25',
  archived: 'bg-[#74717A]/10 text-[#74717A] dark:text-[#A1A1AA] border-[#74717A]/25',
  gold: 'bg-[#B58A43]/15 text-[#7A5920] dark:text-[#D8B775] border-[#B58A43]/30',
};

export const Badge: React.FC<React.HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }> = ({
  className,
  tone = 'default',
  ...props
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap',
      BADGE_TONES[tone],
      className
    )}
    {...props}
  />
);

export function statusToBadgeTone(status: string): BadgeTone {
  const s = status.toUpperCase();
  if (['AVAILABLE', 'PAID', 'COMPLETED', 'APPROVED', 'RECEIVED', 'FINALISED', 'DELIVERED', 'ACTIVE', 'RECONCILED', 'STOCK_REGISTERED', 'CREDIT_AVAILABLE', 'CLOSED', 'FULLY_RECEIVED', 'ACCEPTED', 'READY_FOR_DELIVERY', 'READY_FOR_COLLECTION'].includes(s)) return 'success';
  if (['PENDING', 'PENDING_APPROVAL', 'PENDING_INSPECTION', 'PARTIALLY_PAID', 'PARTIALLY_RECEIVED', 'PARTIALLY_ALLOCATED', 'PARTIALLY_RETURNED', 'IN_PROGRESS', 'IN_PRODUCTION', 'QUALITY_CHECK', 'QUALITY_INSPECTION', 'OPEN', 'ISSUED', 'UNDER_INSPECTION', 'ESTIMATE_PENDING', 'VARIANCE_REVIEW', 'AWAITING_APPROVAL', 'EVALUATED'].includes(s)) return 'warning';
  if (['SOLD', 'CONVERTED', 'DESIGN_APPROVED', 'MATERIAL_ALLOCATED', 'CONFIRMED'].includes(s)) return 'info';
  if (['RESERVED', 'HOLD', 'ON_HOLD'].includes(s)) return 'reserved';
  if (['IN_TRANSIT', 'DISPATCHED'].includes(s)) return 'transit';
  if (['DAMAGED', 'UNPAID', 'REJECTED', 'CANCELLED', 'VOIDED', 'EXPIRED', 'QUARANTINED', 'DISCREPANCY', 'LOW_STOCK', 'OVERDUE', 'FULLY_RETURNED'].includes(s)) return 'danger';
  if (['ARCHIVED', 'DRAFT', 'RELEASED'].includes(s)) return 'archived';
  return 'default';
}

/* ==================== FORM CONTROLS ==================== */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-md border border-input bg-card px-3 py-1.5 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-9 w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-[13px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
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
      'flex min-h-[72px] w-full rounded-md border border-input bg-card px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Label: React.FC<React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }> = ({
  className,
  children,
  required,
  ...props
}) => (
  <label
    className={cn('block text-[12px] font-medium text-foreground/90 mb-1', className)}
    {...props}
  >
    {children}
    {required && <span className="text-[var(--poeage-danger)] ml-0.5">*</span>}
  </label>
);

/* ==================== DIALOG / MODAL ==================== */
export const Modal: React.FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}> = ({ open, onOpenChange, title, description, children, size = 'md' }) => {
  const widthMap = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
  };
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] animate-in fade-in" />
        <DialogPrimitive.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card shadow-elevated focus:outline-none max-h-[90vh] flex flex-col',
            widthMap[size]
          )}
        >
          <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border shrink-0">
            <div>
              <DialogPrimitive.Title className="font-heading text-base font-bold text-foreground">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="text-xs text-muted-foreground mt-0.5">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          </div>
          <div className="overflow-y-auto p-5 flex-1">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

/* ==================== PAGE HEADER ==================== */
export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}> = ({ title, subtitle, actions, badge }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
    <div className="min-w-0">
      <div className="flex items-center gap-2.5 flex-wrap">
        <h1 className="font-heading text-[24px] sm:text-[26px] font-bold tracking-tight text-foreground leading-tight">
          {title}
        </h1>
        {badge}
      </div>
      {subtitle && <p className="text-[13px] text-muted-foreground mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
  </div>
);

/* ==================== KPI / STAT CARD ==================== */
export const StatCard: React.FC<{
  label: string;
  value: string;
  sublabel?: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'primary' | 'gold' | 'success' | 'warning' | 'danger';
  onClick?: () => void;
}> = ({ label, value, sublabel, icon, tone = 'default', onClick }) => {
  const accentBar = {
    default: 'border-l-border',
    primary: 'border-l-primary',
    gold: 'border-l-[var(--poeage-gold)]',
    success: 'border-l-[var(--poeage-success)]',
    warning: 'border-l-[var(--poeage-warning)]',
    danger: 'border-l-[var(--poeage-danger)]',
  }[tone];

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      className={cn(
        'rounded-xl border border-border border-l-[3px] bg-card p-4 shadow-card transition-all',
        accentBar,
        onClick && 'cursor-pointer hover:shadow-elevated hover:border-primary/40'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium text-muted-foreground">{label}</span>
        {icon && <span className="text-muted-foreground/80 shrink-0">{icon}</span>}
      </div>
      <div className="mt-2 font-heading text-[22px] sm:text-[24px] font-bold tracking-tight text-foreground tabular-nums leading-tight">
        {value}
      </div>
      {sublabel && <div className="mt-1 text-[11px] text-muted-foreground truncate">{sublabel}</div>}
    </div>
  );
};

/* ==================== EMPTY STATE ==================== */
export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4">
    {icon && (
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        {icon}
      </div>
    )}
    <h4 className="font-heading text-sm font-semibold text-foreground">{title}</h4>
    {description && <p className="mt-1 text-xs text-muted-foreground max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/* ==================== LOADING SCREEN ==================== */
export const LoadingScreen: React.FC<{ message?: string }> = ({
  message = 'Initialising Poeage Jewellery workspace…',
}) => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-6">
    <BrandLogo size="lg" />
    <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin text-primary" />
      <span>{message}</span>
    </div>
    <p className="mt-2 text-[11px] text-muted-foreground/80">
      Setting up local IndexedDB demonstration records — no external server required.
    </p>
  </div>
);
