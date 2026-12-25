import React from 'react';
import { cn } from '@/utils/cn';
import type { ConditionGrade } from '@/types/models';
import { X, Info } from 'lucide-react';

/* ---------- Button ---------- */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary: 'bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm',
      secondary: 'bg-secondary text-secondary-foreground hover:opacity-90',
      outline: 'border border-border bg-card text-foreground hover:bg-surface-secondary',
      ghost: 'text-foreground hover:bg-surface-secondary',
      danger: 'bg-[#C84242] text-white hover:bg-[#b03636] shadow-sm',
      accent: 'bg-accent text-accent-foreground hover:opacity-90 shadow-sm',
    };
    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      xs: 'h-7 px-2.5 text-[11px] rounded-md gap-1',
      sm: 'h-8 px-3 text-xs rounded-md gap-1.5',
      md: 'h-9 px-3.5 text-[13px] rounded-md gap-2',
      lg: 'h-10 px-5 text-sm rounded-lg gap-2',
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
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

/* ---------- Form Controls ---------- */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-md border border-input bg-card px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'h-9 w-full rounded-md border border-input bg-card px-2.5 text-[13px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'min-h-[80px] w-full rounded-md border border-input bg-card px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export function Field({
  label,
  required,
  error,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('block space-y-1', className)}>
      <span className="text-xs font-medium text-foreground">
        {label}
        {required && <span className="text-[#C84242] ml-0.5">*</span>}
      </span>
      {children}
      {error && <span className="text-[11px] text-[#C84242] block">{error}</span>}
    </label>
  );
}

/* ---------- Card ---------- */
export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-card text-card-foreground shadow-card',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/* ---------- KpiCard ---------- */
export function KpiCard({
  label,
  value,
  sublabel,
  icon,
  trend,
  accentColor,
  onClick,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  trend?: string;
  accentColor?: string;
  onClick?: () => void;
}) {
  return (
    <Card
      onClick={onClick}
      className={cn(
        'p-4 flex flex-col gap-2 transition-all duration-150',
        onClick && 'cursor-pointer hover:border-primary/40 hover:shadow-elevated'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11.5px] font-medium text-muted-foreground leading-snug">{label}</span>
        {icon && (
          <div
            className="h-8 w-8 rounded-md flex items-center justify-center shrink-0"
            style={{
              backgroundColor: accentColor ? `${accentColor}1A` : 'hsl(var(--surface-secondary))',
              color: accentColor || 'hsl(var(--primary))',
            }}
          >
            {icon}
          </div>
        )}
      </div>
      <div className="text-2xl xl:text-[26px] font-heading font-bold tracking-tight tabular-nums text-foreground">
        {value}
      </div>
      {(sublabel || trend) && (
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="truncate">{sublabel}</span>
          {trend && <span className="font-semibold text-[#16834D] dark:text-[#69DDD0] shrink-0">{trend}</span>}
        </div>
      )}
    </Card>
  );
}

/* ---------- Badges ---------- */
export function Badge({
  children,
  className,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      style={style}
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap border border-transparent',
        className
      )}
    >
      {children}
    </span>
  );
}

const STATUS_STYLE_MAP: Record<string, string> = {
  'Ready for Sale': 'bg-[#167D73]/12 text-[#167D73] border-[#167D73]/25 dark:text-[#69DDD0]',
  'Ready for Photography': 'bg-[#167D73]/10 text-[#167D73] border-[#167D73]/20',
  'Sold': 'bg-[#287C50]/12 text-[#287C50] border-[#287C50]/25 dark:text-[#5FD195]',
  'Paid': 'bg-[#16834D]/12 text-[#16834D] border-[#16834D]/25 dark:text-[#5FD195]',
  'Approved': 'bg-[#16834D]/12 text-[#16834D] border-[#16834D]/25 dark:text-[#5FD195]',
  'Completed': 'bg-[#16834D]/12 text-[#16834D] border-[#16834D]/25 dark:text-[#5FD195]',
  'Completed — Demo': 'bg-[#16834D]/12 text-[#16834D] border-[#16834D]/25 dark:text-[#5FD195]',
  'Delivered': 'bg-[#287C50]/12 text-[#287C50] border-[#287C50]/25 dark:text-[#5FD195]',
  'Accepted': 'bg-[#16834D]/12 text-[#16834D] border-[#16834D]/25',
  'Converted': 'bg-[#16834D]/12 text-[#16834D] border-[#16834D]/25',
  'Acquired': 'bg-[#087E79]/12 text-[#087E79] border-[#087E79]/25 dark:text-[#69DDD0]',
  'Active': 'bg-[#087E79]/12 text-[#087E79] border-[#087E79]/25 dark:text-[#69DDD0]',
  'Listed': 'bg-[#167D73]/12 text-[#167D73] border-[#167D73]/25',
  'Marked Published — Demo': 'bg-[#167D73]/12 text-[#167D73] border-[#167D73]/25',
  'Under Refurbishment': 'bg-[#B66F2E]/12 text-[#B66F2E] border-[#B66F2E]/25 dark:text-[#DCA77D]',
  'Awaiting Refurbishment': 'bg-[#B66F2E]/10 text-[#B66F2E] border-[#B66F2E]/20',
  'In Progress': 'bg-[#B66F2E]/12 text-[#B66F2E] border-[#B66F2E]/25 dark:text-[#DCA77D]',
  'Awaiting Parts': 'bg-[#A97018]/12 text-[#A97018] border-[#A97018]/25 dark:text-[#E5B869]',
  'Under Inspection': 'bg-[#8560B1]/12 text-[#8560B1] border-[#8560B1]/25 dark:text-[#C4A5EB]',
  'Awaiting Inspection': 'bg-[#8560B1]/10 text-[#8560B1] border-[#8560B1]/20',
  'Awaiting Quality Review': 'bg-[#8560B1]/12 text-[#8560B1] border-[#8560B1]/25',
  'Quality Review': 'bg-[#8560B1]/12 text-[#8560B1] border-[#8560B1]/25',
  'Reserved': 'bg-[#8A64AD]/12 text-[#8A64AD] border-[#8A64AD]/25 dark:text-[#C8A8EA]',
  'In Transit': 'bg-[#247B92]/12 text-[#247B92] border-[#247B92]/25 dark:text-[#78C7DB]',
  'Scheduled': 'bg-[#3268A8]/12 text-[#3268A8] border-[#3268A8]/25 dark:text-[#84B3E8]',
  'Issued': 'bg-[#3268A8]/12 text-[#3268A8] border-[#3268A8]/25 dark:text-[#84B3E8]',
  'Processing — Demo': 'bg-[#3268A8]/12 text-[#3268A8] border-[#3268A8]/25',
  'Negotiation': 'bg-[#A97018]/12 text-[#A97018] border-[#A97018]/25 dark:text-[#E5B869]',
  'Pending': 'bg-[#A97018]/12 text-[#A97018] border-[#A97018]/25 dark:text-[#E5B869]',
  'Pending Approval': 'bg-[#A97018]/12 text-[#A97018] border-[#A97018]/25 dark:text-[#E5B869]',
  'Awaiting Approval': 'bg-[#A97018]/12 text-[#A97018] border-[#A97018]/25 dark:text-[#E5B869]',
  'Partially Paid': 'bg-[#A97018]/12 text-[#A97018] border-[#A97018]/25',
  'Settlement Pending': 'bg-[#A97018]/12 text-[#A97018] border-[#A97018]/25',
  'Documentation Pending': 'bg-[#A97018]/12 text-[#A97018] border-[#A97018]/25',
  'High': 'bg-[#C84242]/12 text-[#C84242] border-[#C84242]/25',
  'Rejected': 'bg-[#C84242]/12 text-[#C84242] border-[#C84242]/25',
  'Cancelled': 'bg-[#C84242]/12 text-[#C84242] border-[#C84242]/25',
  'Lost': 'bg-[#C84242]/12 text-[#C84242] border-[#C84242]/25',
  'Unpaid': 'bg-[#C84242]/12 text-[#C84242] border-[#C84242]/25',
  'Quarantined': 'bg-[#C84242]/12 text-[#C84242] border-[#C84242]/25',
  'Open': 'bg-[#3268A8]/12 text-[#3268A8] border-[#3268A8]/25',
  'Closed': 'bg-surface-secondary text-muted-foreground border-border',
};

export function StatusBadge({ status }: { status: string }) {
  const cls =
    STATUS_STYLE_MAP[status] || 'bg-surface-secondary text-foreground border-border';
  return <Badge className={cls}>{status}</Badge>;
}

export function GradeBadge({ grade }: { grade: ConditionGrade }) {
  const styles: Record<ConditionGrade, string> = {
    A: 'bg-[#16834D]/12 text-[#16834D] border-[#16834D]/25 dark:text-[#5FD195]',
    B: 'bg-[#087E79]/12 text-[#087E79] border-[#087E79]/25 dark:text-[#69DDD0]',
    C: 'bg-[#A97018]/12 text-[#A97018] border-[#A97018]/25 dark:text-[#E5B869]',
    D: 'bg-[#C84242]/12 text-[#C84242] border-[#C84242]/25',
    Incomplete: 'bg-surface-secondary text-muted-foreground border-border',
  };
  return (
    <Badge className={styles[grade]}>
      {grade === 'Incomplete' ? 'Incomplete' : `Grade ${grade}`}
    </Badge>
  );
}

/* ---------- Page Header ---------- */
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
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-[22px] sm:text-[26px] font-heading font-bold tracking-tight text-foreground leading-tight">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="text-[13px] text-muted-foreground mt-0.5 max-w-3xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

/* ---------- Modal ---------- */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-2xl',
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-[1px] animate-page-enter"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          'w-full rounded-xl border border-border bg-card shadow-elevated max-h-[90vh] flex flex-col overflow-hidden',
          maxWidth
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border shrink-0">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">{title}</h2>
            {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="h-8 w-8 rounded-md flex items-center justify-center text-muted-foreground hover:bg-surface-secondary hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Empty State ---------- */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      {icon && (
        <div className="h-12 w-12 rounded-xl bg-surface-secondary flex items-center justify-center text-muted-foreground mb-3">
          {icon}
        </div>
      )}
      <h3 className="font-heading font-semibold text-sm text-foreground">{title}</h3>
      <p className="text-xs text-muted-foreground mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ---------- Demo Disclaimer Banner ---------- */
export function DemoNotice({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-accent/25 bg-accent/5 px-3 py-2 text-[11.5px] text-muted-foreground mb-4">
      <Info className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
      <span>{text}</span>
    </div>
  );
}
