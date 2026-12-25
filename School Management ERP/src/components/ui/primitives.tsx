import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { X } from 'lucide-react';

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}) {
  const variants = {
    primary: 'bg-[#4338CA] hover:bg-[#3730A3] text-white shadow-sm dark:bg-[#6366F1] dark:hover:bg-[#4F46E5]',
    secondary: 'bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#172033] dark:bg-[#1E293B] dark:hover:bg-[#334155] dark:text-[#F1F5F9]',
    outline: 'border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#162033] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] text-[#172033] dark:text-[#F1F5F9]',
    ghost: 'hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1]',
    danger: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white',
    success: 'bg-[#059669] hover:bg-[#047857] text-white',
  };
  const sizes = {
    sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
    md: 'h-10 px-4 text-sm rounded-lg gap-2',
    lg: 'h-11 px-5 text-sm rounded-xl gap-2',
    icon: 'h-9 w-9 rounded-lg justify-center',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#4338CA]/40 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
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

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'bg-white dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#334155] rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = status.toLowerCase();
  let cls = 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  if (
    ['active', 'paid', 'present', 'approved', 'published', 'completed', 'issued', 'verified', 'selected', 'admitted', 'pass', 'resolved', 'confirmed', 'available', 'checked out', 'excellent', 'good', 'converted', 'returned'].some((k) => s === k)
  ) {
    cls = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60';
  } else if (
    ['pending', 'partially paid', 'partial', 'late', 'half day', 'submitted', 'under review', 'scheduled', 'in progress', 'required', 'waiting', 'waitlisted', 'follow-up scheduled', 'draft', 'open', 'requested', 'assigned', 'approved leave', 'ordered', 'fair', 'needs review', 'pending approval', 'documents pending', 'interview scheduled', 'test scheduled', 'checked in', 'expected', 'contacted', 'interested', 'campus visit scheduled'].some((k) => s === k)
  ) {
    cls = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60';
  } else if (
    ['absent', 'overdue', 'rejected', 'cancelled', 'unpaid', 'damaged', 'lost', 'withdrawn', 'revoked', 'urgent', 'high', 'needs repair', 'incomplete', 'reversed', 'retired'].some((k) => s === k)
  ) {
    cls = 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/60';
  } else if (['new', 'info', 'planned', 'simulated', 'graduated', 'promoted'].some((k) => s === k)) {
    cls = 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60';
  }
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-full border whitespace-nowrap', cls, className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-10 w-full rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-3 text-sm text-[#172033] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]',
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-10 w-full rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-3 text-sm text-[#172033] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-3 text-sm text-[#172033] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]',
        className
      )}
      {...props}
    />
  );
}

export function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
        {label} {required && <span className="text-[#DC2626]">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-[#DC2626]">{error}</p>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  badge,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#172033] dark:text-[#F1F5F9]">{title}</h1>
          {badge}
        </div>
        {description && <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'indigo',
  onClick,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: ReactNode;
  tone?: 'indigo' | 'emerald' | 'amber' | 'blue' | 'rose' | 'slate';
  onClick?: () => void;
}) {
  const tones = {
    indigo: 'bg-indigo-50 text-[#4338CA] dark:bg-indigo-950/60 dark:text-indigo-300',
    emerald: 'bg-emerald-50 text-[#059669] dark:bg-emerald-950/60 dark:text-emerald-300',
    amber: 'bg-amber-50 text-[#D97706] dark:bg-amber-950/60 dark:text-amber-300',
    blue: 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300',
    rose: 'bg-rose-50 text-[#DC2626] dark:bg-rose-950/60 dark:text-rose-300',
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  };
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      className={cn(
        'bg-white dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-4 transition-all',
        onClick && 'cursor-pointer hover:border-[#4338CA]/50 hover:shadow-sm'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] truncate">{label}</p>
          <p className="text-2xl font-bold tracking-tight text-[#172033] dark:text-[#F1F5F9] mt-1 font-heading">{value}</p>
          {sublabel && <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1 truncate">{sublabel}</p>}
        </div>
        <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center shrink-0', tones[tone])}>{icon}</div>
      </div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  if (!open) return null;
  const maxW = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]">
      <div
        className={cn(
          'w-full bg-white dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#334155] rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden',
          maxW
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-start justify-between px-5 py-4 border-b border-[#E2E8F0] dark:border-[#334155]">
          <div>
            <h2 className="text-lg font-bold text-[#172033] dark:text-[#F1F5F9]">{title}</h2>
            {description && <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">{description}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close dialog">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      <div className="h-12 w-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-[#64748B] flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[#172033] dark:text-[#F1F5F9]">{title}</h3>
      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function DemoBanner({ message }: { message: string }) {
  return (
    <div className="mb-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
      <span className="font-semibold uppercase tracking-wide text-[10px] px-1.5 py-0.5 rounded bg-amber-200/70 dark:bg-amber-900/70">Demo</span>
      <span>{message}</span>
    </div>
  );
}
