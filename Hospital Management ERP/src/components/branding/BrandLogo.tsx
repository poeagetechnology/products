import React, { useState } from 'react';
import { cn } from '@/utils/cn';

const OFFICIAL_LOGO_FALLBACK = '/logo.png';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
  surface?: 'light' | 'dark';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  className,
  surface = 'dark',
}) => {
  const [src, setSrc] = useState('/logo.png');

  return (
    <div
      className={cn(
        'inline-flex items-center justify-center rounded-md px-1.5 py-1 shrink-0',
        surface === 'dark' ? 'bg-white/95' : 'bg-white border border-border',
        compact ? 'h-9 w-9' : 'h-10 max-w-[140px]',
        className
      )}
    >
      <img
        src={src}
        alt="Poeage Official Logo"
        onError={() => {
          if (src !== OFFICIAL_LOGO_FALLBACK) setSrc(OFFICIAL_LOGO_FALLBACK);
        }}
        className="h-full w-auto max-w-full object-contain select-none"
      />
    </div>
  );
};

export const PoweredByPoeage: React.FC<{ className?: string; lightText?: boolean }> = ({
  className,
  lightText = false,
}) => (
  <span
    className={cn(
      'text-[11px] leading-tight',
      lightText ? 'text-slate-300' : 'text-muted-foreground',
      className
    )}
  >
    Powered by{' '}
    <a
      href="https://poeagetechnology.com"
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'font-semibold underline-offset-2 hover:underline',
        lightText ? 'text-[#42C0BF]' : 'text-primary'
      )}
    >
      Poeage
    </a>
  </span>
);

export const DemoEnvironmentNotice: React.FC<{ compact?: boolean; className?: string }> = ({
  compact = false,
  className,
}) => (
  <div
    role="note"
    aria-label="Demonstration Environment Notice"
    className={cn(
      'flex items-center gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-1.5 text-xs text-foreground',
      compact && 'py-1 text-[11px]',
      className
    )}
  >
    <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
    <span>Demonstration environment — fictional records only. Not intended for clinical use.</span>
  </div>
);
