import React from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface DeveloperCreditProps {
  className?: string;
  inverted?: boolean;
}

export const DeveloperCredit: React.FC<DeveloperCreditProps> = ({ className, inverted = false }) => {
  return (
    <span
      className={cn(
        'text-[11px] leading-none whitespace-nowrap',
        inverted ? 'text-sidebar-muted' : 'text-muted-foreground',
        className
      )}
    >
      Powered by{' '}
      <a
        href={BRAND.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-semibold underline-offset-2 hover:underline transition-colors',
          inverted ? 'text-[#22C8F4] hover:text-white' : 'text-[#0025E9] hover:opacity-80'
        )}
      >
        {BRAND.developer}
      </a>
    </span>
  );
};
