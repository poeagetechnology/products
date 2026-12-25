import { cn } from '@/utils/cn';

interface DeveloperCreditProps {
  className?: string;
  inverted?: boolean;
}

export function DeveloperCredit({ className, inverted = false }: DeveloperCreditProps) {
  return (
    <p
      className={cn(
        'text-[11px] leading-tight',
        inverted ? 'text-sidebar-muted' : 'text-muted-foreground',
        className
      )}
    >
      Powered by{' '}
      <a
        href="https://poeagetechnology.com"
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-semibold underline-offset-2 hover:underline transition-colors',
          inverted ? 'text-[#69DDD0] hover:text-white' : 'text-primary hover:text-primary-hover'
        )}
      >
        Poeage
      </a>
    </p>
  );
}
