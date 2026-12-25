import { useState } from 'react';
import { BRAND } from '@/constants/ngo';
import { cn } from '@/utils/format';

export function BrandLogo({ className = 'h-8 w-8' }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-lg bg-[#166534] font-heading font-bold text-white shadow-sm',
          className
        )}
        aria-label="Poeage"
      >
        L1
      </div>
    );
  }
  return (
    <img
      src={BRAND.logoUrl}
      alt="Poeage Official Logo"
      className={cn('object-contain', className)}
      onError={() => setFailed(true)}
    />
  );
}

export function BrandCredit({ className }: { className?: string }) {
  return (
    <span className={cn('text-xs font-semibold tracking-wide', className)}>
      <span className="poeage-gradient-text">{BRAND.creditPrefix}</span>
      <a
        href={BRAND.website}
        target="_blank"
        rel="noopener noreferrer"
        className="poeage-gradient-text underline-offset-2 hover:underline"
      >
        {BRAND.companyName}
      </a>
    </span>
  );
}
