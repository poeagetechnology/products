import React from 'react';
import { BRAND_CONFIG } from '@/config/brand';
import { DeveloperCredit } from '@/components/common/DeveloperCredit';

export const SplashScreen: React.FC<{ message?: string }> = ({ message = 'Initializing local learning & examination database...' }) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background p-6 text-center">
      <div className="flex flex-col items-center gap-4 max-w-sm">
        <img
          src={BRAND_CONFIG.developerLogoUrl}
          alt={BRAND_CONFIG.developerName}
          className="h-14 w-auto object-contain"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">
            {BRAND_CONFIG.productShortName}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">{BRAND_CONFIG.productTagline}</p>
        </div>
        <div className="h-1.5 w-48 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-primary" />
        </div>
        <p className="text-xs text-muted-foreground">{message}</p>
        <DeveloperCredit className="mt-4" />
      </div>
    </div>
  );
};
