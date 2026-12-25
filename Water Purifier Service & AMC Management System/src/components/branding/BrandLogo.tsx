import { useState } from 'react';
import { BRAND } from '@/config/brand';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  inverted?: boolean;
}

export function BrandLogo({ className = '', size = 'md', showText = false, inverted = false }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.logoLocal);

  const heightClass = size === 'sm' ? 'h-7' : size === 'lg' ? 'h-12' : 'h-9';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src={src}
        alt={BRAND.companyName}
        onError={() => {
          if (src !== BRAND.logoRemote) setSrc(BRAND.logoRemote);
        }}
        className={`${heightClass} w-auto max-w-[120px] object-contain shrink-0`}
        draggable={false}
      />
      {showText && (
        <div className="min-w-0 leading-tight">
          <div className={`font-heading font-semibold text-sm truncate ${inverted ? 'text-white' : 'text-foreground'}`}>
            {BRAND.shortName}
          </div>
          <div className={`text-[10px] truncate ${inverted ? 'text-sidebar-muted' : 'text-muted-foreground'}`}>
            Water Service &amp; AMC
          </div>
        </div>
      )}
    </div>
  );
}

export function DeveloperCredit({ className = '', inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={`text-[11px] ${inverted ? 'text-sidebar-muted' : 'text-muted-foreground'} ${className}`}>
      Powered by{' '}
      <a
        href={BRAND.website}
        target="_blank"
        rel="noopener noreferrer"
        className={`font-medium underline-offset-2 hover:underline ${
          inverted ? 'text-[#62CEE3]' : 'text-primary'
        }`}
      >
        {BRAND.companyName}
      </a>
    </span>
  );
}
