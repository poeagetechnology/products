import React, { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className, size = 'md' }) => {
  const [src, setSrc] = useState<string>(BRAND.logoLocal);
  const sizes = {
    sm: 'h-7 w-auto',
    md: 'h-9 w-auto',
    lg: 'h-12 w-auto',
    xl: 'h-16 w-auto',
  };
  return (
    <img
      src={src}
      alt={BRAND.companyName}
      onError={() => {
        if (src !== BRAND.logoFallback) setSrc(BRAND.logoFallback);
      }}
      className={cn(sizes[size], 'object-contain select-none shrink-0', className)}
    />
  );
};

export const PoweredByFooter: React.FC<{ className?: string; light?: boolean }> = ({ className, light }) => (
  <span className={cn('text-xs', light ? 'text-[#CBBDCC]' : 'text-text-muted', className)}>
    Powered by{' '}
    <a
      href={BRAND.website}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'font-semibold underline-offset-2 hover:underline',
        light ? 'text-[#FFF1F6]' : 'text-primary',
      )}
    >
      {BRAND.companyName}
    </a>
  </span>
);
