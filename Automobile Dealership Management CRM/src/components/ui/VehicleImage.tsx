import { useState } from 'react';
import { Car } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VehicleImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export function VehicleImage({ src, alt, className }: VehicleImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-surface text-muted-foreground',
          className
        )}
        role="img"
        aria-label={alt}
      >
        <Car className="h-7 w-7 opacity-45" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn('object-cover bg-surface', className)}
    />
  );
}
