import { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  inverted?: boolean;
}

export function BrandLogo({ className, size = 'md', showText = true, inverted = false }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.logoLocal);

  const imgSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';

  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      <img
        src={src}
        alt={BRAND.companyName}
        onError={() => {
          if (src !== BRAND.logoFallback) setSrc(BRAND.logoFallback);
        }}
        className={cn(imgSize, 'shrink-0 object-contain rounded-sm bg-white/95 p-0.5')}
        draggable={false}
      />
      {showText && (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              'font-heading font-bold tracking-tight truncate',
              size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-[15px]',
              inverted ? 'text-white' : 'text-foreground'
            )}
          >
            {BRAND.shortName}
          </div>
          <div
            className={cn(
              'text-[10px] uppercase tracking-wider truncate',
              inverted ? 'text-slate-300' : 'text-muted-foreground'
            )}
          >
            Industrial ERP
          </div>
        </div>
      )}
    </div>
  );
}

export function DeveloperCredit({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn('text-[11px]', inverted ? 'text-slate-400' : 'text-muted-foreground', className)}>
      Powered by{' '}
      <a
        href={BRAND.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-medium underline-offset-2 hover:underline transition-colors',
          inverted ? 'text-orange-300 hover:text-orange-200' : 'text-primary hover:text-accent'
        )}
      >
        {BRAND.companyName}
      </a>
    </span>
  );
}
