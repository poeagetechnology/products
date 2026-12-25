import { BRAND_CONFIG } from '@/config/brand';
import { cn } from '@/utils/cn';

interface DeveloperCreditProps {
  className?: string;
  compact?: boolean;
}

export function DeveloperCredit({ className, compact }: DeveloperCreditProps) {
  return (
    <div
      className={cn(
        'text-xs font-medium flex items-center gap-1 select-none',
        compact ? 'text-[11px]' : 'text-xs',
        className
      )}
    >
      <span
        style={{
          background: BRAND_CONFIG.developerCreditGradient,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        Crafted By{' '}
      </span>
      <a
        href={BRAND_CONFIG.developerWebsite}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold underline-offset-2 hover:underline transition-opacity hover:opacity-90"
        style={{
          background: BRAND_CONFIG.developerCreditGradient,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        {BRAND_CONFIG.developerName}
      </a>
    </div>
  );
}
