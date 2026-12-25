import { BrandLogo } from './BrandLogo';
import { DeveloperCredit } from './DeveloperCredit';
import { BRANDING } from '@/constants/branding';

export function LoadingScreen({ message = 'Initializing local CA practice database...' }: { message?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
      <BrandLogo size="lg" className="mb-4" />
      <h1 className="font-heading text-xl font-bold text-foreground">{BRANDING.shortName}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{message}</p>
      <div className="mt-5 h-1.5 w-56 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-tealbrand" />
      </div>
      <div className="mt-6">
        <DeveloperCredit />
      </div>
    </div>
  );
}
