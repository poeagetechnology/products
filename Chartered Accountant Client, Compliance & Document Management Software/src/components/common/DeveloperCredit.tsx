import { BRANDING } from '@/constants/branding';
import { cn } from '@/utils/cn';

interface DeveloperCreditProps {
  className?: string;
}

export function DeveloperCredit({ className }: DeveloperCreditProps) {
  return (
    <span className={cn('text-xs font-semibold tracking-tight', className)}>
      <span
        style={{
          background: BRANDING.gradientCss,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}
      >
        {BRANDING.creditPrefix}
      </span>
      <a
        href={BRANDING.website}
        target="_blank"
        rel="noopener noreferrer"
        className="hover:underline focus:outline-none focus:ring-1 focus:ring-ring rounded"
        style={{
          background: BRANDING.gradientCss,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}
      >
        {BRANDING.creditLinkText}
      </a>
    </span>
  );
}
