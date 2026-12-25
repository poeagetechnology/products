import React, { useState } from 'react';
import { BRANDING } from '@/config/branding';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  withBackdrop?: boolean;
  alt?: string;
}

const SIZE_MAP = {
  xs: 'h-6 max-w-[96px]',
  sm: 'h-8 max-w-[120px]',
  md: 'h-9 max-w-[150px]',
  lg: 'h-12 max-w-[200px]',
  xl: 'h-16 max-w-[260px]',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className,
  size = 'md',
  withBackdrop = true,
  alt = `${BRANDING.companyName} official logo`,
}) => {
  const [src, setSrc] = useState<string>(BRANDING.logoLocalPath);

  const img = (
    <img
      src={src}
      alt={alt}
      onError={() => {
        if (src !== BRANDING.logoRemoteUrl) {
          setSrc(BRANDING.logoRemoteUrl);
        }
      }}
      className={cn(
        'w-auto object-contain select-none',
        SIZE_MAP[size],
        className
      )}
    />
  );

  if (!withBackdrop) return img;

  return (
    <span className="inline-flex items-center justify-center rounded-md bg-white px-1.5 py-1 shadow-xs">
      {img}
    </span>
  );
};
