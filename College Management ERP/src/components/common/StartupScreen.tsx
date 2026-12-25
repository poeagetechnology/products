import { BRAND } from '@/config/brand'
import { BrandLogo } from './BrandLogo'
import { DeveloperCredit } from './DeveloperCredit'
import { Loader2 } from 'lucide-react'

interface StartupScreenProps {
  message?: string
  error?: string
}

export function StartupScreen({ message = 'Initializing local academic database...', error }: StartupScreenProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F7FB] dark:bg-[#0B1220] px-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <BrandLogo size="lg" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#193B60] dark:text-white">
            {BRAND.productShortName}
          </h1>
          <p className="mt-1 text-xs font-medium text-[#60738A] dark:text-[#A3B3C7]">
            {BRAND.productTagline}
          </p>
        </div>

        {error ? (
          <div className="mt-4 max-w-md rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
            <p className="font-semibold">Database Initialization Issue</p>
            <p className="mt-1">{error}</p>
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs text-[var(--text-secondary)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
            {message}
          </div>
        )}
      </div>

      <div className="fixed bottom-6">
        <DeveloperCredit compact />
      </div>
    </div>
  )
}
