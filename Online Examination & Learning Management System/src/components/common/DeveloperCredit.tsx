import React from 'react';
import { BRAND_CONFIG } from '@/config/brand';
import { cn } from '@/utils';

interface DeveloperCreditProps {
  className?: string;
  compact?: boolean;
}

export const DeveloperCredit: React.FC<DeveloperCreditProps> = ({ className, compact }) => {
  return (
    <p className={cn('text-[11px] font-medium text-muted-foreground select-none', compact && 'text-[10px]', className)}>
      <span>Crafted By </span>
      <a
        href={BRAND_CONFIG.developerWebsite}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-primary rounded-sm"
        style={{
          backgroundImage: BRAND_CONFIG.developerCreditGradient,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        {BRAND_CONFIG.developerName}
      </a>
    </p>
  );
};
