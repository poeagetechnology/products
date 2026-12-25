import React from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface DeveloperCreditProps {
  className?: string;
  inverted?: boolean;
}

export function DeveloperCredit({ className, inverted = false }: DeveloperCreditProps) {
  return (
    <p className={cn('text-[11px]', inverted ? 'text-[#B6C5AC]' : 'text-text-muted', className)}>
      Powered by{' '}
      <a
        href={BRAND.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-semibold underline-offset-2 hover:underline transition-colors',
          inverted ? 'text-[#22C8F4] hover:text-white' : 'text-[#0025E9] hover:text-[#0005FB] dark:text-[#22C8F4]',
        )}
      >
        {BRAND.companyName}
      </a>
    </p>
  );
}
