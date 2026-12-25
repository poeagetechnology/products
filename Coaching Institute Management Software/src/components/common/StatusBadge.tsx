import { cn } from '@/utils/cn';

const STATUS_STYLES: Record<string, string> = {
  // Success
  active: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  paid: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  completed: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  approved: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  published: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  present: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  issued: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  resolved: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  converted: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  'admission confirmed': 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  admitted: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  evaluated: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  attended: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  available: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  recorded: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  'course completed': 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',

  // Warning
  'partially paid': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  pending: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/20',
  late: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'on hold': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'on leave': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'under review': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  due: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  medium: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  moderate: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'in progress': 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/20',
  maintenance: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'contact pending': 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20',

  // Danger
  overdue: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/20',
  absent: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/20',
  rejected: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/20',
  cancelled: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/20',
  lost: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/20',
  withdrawn: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/20',
  high: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/20',
  difficult: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/20',
  reversed: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/20',

  // Info / Indigo
  scheduled: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/20',
  upcoming: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/20',
  open: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/20',
  'open for admission': 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
  alumni: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
  interested: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
  'new enquiry': 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/20',
  'approved leave': 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/20',
  easy: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  full: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/20',

  // Neutral
  draft: 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/20',
  inactive: 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/20',
  archived: 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/20',
  low: 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/20',
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const key = (status || '').toLowerCase();
  const style = STATUS_STYLES[key] ?? 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/20';
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4',
        style,
        className
      )}
    >
      {status}
    </span>
  );
}
