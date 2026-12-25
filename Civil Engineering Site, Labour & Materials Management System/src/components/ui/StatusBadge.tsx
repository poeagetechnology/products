import { STATUS_TONE } from '../../config/theme';
import { cn } from '../../utils/cn';
import { titleCaseStatus } from '../../utils/format';

interface StatusBadgeProps {
  status: string;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const key = status.toLowerCase().replace(/\s+/g, '_');
  const tone =
    STATUS_TONE[key] ??
    'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20';

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        tone,
        className,
      )}
    >
      {label ?? titleCaseStatus(status)}
    </span>
  );
}
