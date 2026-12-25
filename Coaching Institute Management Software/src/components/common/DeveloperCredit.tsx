import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface DeveloperCreditProps {
  className?: string;
  compact?: boolean;
}

export function DeveloperCredit({ className, compact }: DeveloperCreditProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)]',
        compact ? 'justify-center' : 'justify-start',
        className
      )}
    >
      <span className="developer-credit-gradient font-semibold">
        {compact ? 'By ' : BRAND.creditPrefix}
        <a
          href={BRAND.developerWebsite}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-transparent underline-offset-2 transition-colors hover:decoration-current"
          aria-label="Visit Poeage website"
        >
          {BRAND.developerName}
        </a>
      </span>
    </div>
  );
}
