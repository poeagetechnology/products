import { useState } from 'react';
import { BRANDING } from '@/config/branding';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  withFrame?: boolean;
}

const SIZE_MAP = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16',
};

export function BrandLogo({ className, size = 'md', withFrame = true }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRANDING.localLogoPath);

  const img = (
    <img
      src={src}
      alt={`${BRANDING.companyName} official logo`}
      onError={() => {
        if (src !== BRANDING.fallbackLogoUrl) setSrc(BRANDING.fallbackLogoUrl);
      }}
      className={cn('object-contain select-none shrink-0', SIZE_MAP[size], !withFrame && className)}
      draggable={false}
    />
  );

  if (!withFrame) return img;

  return (
    <div
      className={cn(
        'inline-flex items-center justify-center rounded-lg bg-white p-1 shadow-sm border border-black/5 shrink-0',
        className
      )}
    >
      {img}
    </div>
  );
}

export function PoweredByPoeage({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <div className={cn('text-[11px] leading-tight', inverted ? 'text-sidebar-muted' : 'text-muted-foreground', className)}>
      Powered by{' '}
      <a
        href={BRANDING.companyWebsite}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-medium underline-offset-2 hover:underline transition-colors',
          inverted ? 'text-champagne hover:text-white' : 'text-primary hover:text-primary-hover'
        )}
      >
        {BRANDING.companyName}
      </a>
    </div>
  );
}

export function DemoEnvironmentNotice({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'no-print flex items-center justify-center gap-2 border-b border-champagne/25 bg-champagne/10 px-3 py-1 text-[11px] font-medium text-foreground/85',
        className
      )}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-champagne" aria-hidden="true" />
      <span>{BRANDING.demoNotice}</span>
    </div>
  );
}
