import { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function Logo({ className, size = 'md' }: LogoProps) {
  const [src, setSrc] = useState<string>(BRAND.developerLogoLocal);
  const [failed, setFailed] = useState(false);

  const dims = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-12 w-12' : 'h-8 w-8';

  if (failed) {
    return (
      <div
        className={cn(
          'flex shrink-0 items-center justify-center rounded-lg bg-[#31204F] text-xs font-extrabold text-white',
          dims,
          className
        )}
        aria-label={BRAND.developerName}
      >
        L1
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={BRAND.developerName}
      onError={() => {
        if (src === BRAND.developerLogoLocal) {
          setSrc(BRAND.developerLogoUrl);
        } else {
          setFailed(true);
        }
      }}
      className={cn('shrink-0 rounded-lg object-contain', dims, className)}
    />
  );
}
