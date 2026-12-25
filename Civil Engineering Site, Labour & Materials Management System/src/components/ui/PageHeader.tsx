import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, description, badge, actions, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3.5 mb-4',
        className,
      )}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="font-heading text-xl font-bold tracking-tight text-text">{title}</h1>
          {badge && (
            <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary border border-primary/20">
              {badge}
            </span>
          )}
        </div>
        {description && <p className="mt-0.5 text-xs sm:text-sm text-text-secondary">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}
