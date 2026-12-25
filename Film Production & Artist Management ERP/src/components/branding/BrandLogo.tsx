import { useState } from 'react';
import { BRANDING } from '@/lib/branding';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ className, size = 'md' }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRANDING.localLogoPath);
  const sizeClass = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';

  return (
    <div
      className={cn(
        'shrink-0 flex items-center justify-center rounded-lg bg-[#191D23] p-1 border border-white/10',
        sizeClass,
        className
      )}
    >
      <img
        src={src}
        alt="Poeage official logo"
        className="h-full w-full object-contain"
        onError={() => {
          if (src !== BRANDING.logoUrl) {
            setSrc(BRANDING.logoUrl);
          }
        }}
      />
    </div>
  );
}

export function PoweredByPoeage({ className }: { className?: string }) {
  return (
    <p className={cn('text-[11px] text-muted-foreground', className)}>
      Powered by{' '}
      <a
        href={BRANDING.companyWebsite}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[#22C8F4] hover:underline font-medium"
      >
        {BRANDING.companyName}
      </a>
    </p>
  );
}

export function DemoEnvironmentNotice({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'text-[11px] text-muted-foreground bg-secondary/60 border border-border rounded-md px-2.5 py-1 flex items-center gap-2',
        className
      )}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-gold shrink-0" />
      <span className="truncate">{BRANDING.demoNotice}</span>
    </div>
  );
}
