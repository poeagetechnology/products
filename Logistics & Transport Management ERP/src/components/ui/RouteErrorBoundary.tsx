import { useRouteError, isRouteErrorResponse, useNavigate } from 'react-router-dom'
import { AlertTriangle, Home, RotateCw } from 'lucide-react'
import { BrandLogo } from '@/components/branding/BrandLogo'
import { DeveloperCredit } from '@/components/branding/DeveloperCredit'

export function RouteErrorBoundary() {
  const error = useRouteError()
  const navigate = useNavigate()

  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'An unexpected application error occurred.'

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full poeage-card p-6 text-center space-y-4">
        <div className="flex justify-center">
          <BrandLogo variant="print" />
        </div>
        <div className="mx-auto w-12 h-12 rounded-full bg-[#C74343]/12 text-[#C74343] flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--color-text)]">
            Something went wrong
          </h1>
          <p className="mt-1.5 text-[13px] text-[var(--color-text-secondary)] break-words">
            {message}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-surface)] text-[13px] font-medium cursor-pointer"
          >
            <RotateCw className="w-4 h-4" /> Reload
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-[#C95618] hover:bg-[#A84412] text-white text-[13px] font-medium cursor-pointer"
          >
            <Home className="w-4 h-4" /> Dashboard
          </button>
        </div>
        <div className="pt-2 border-t border-[var(--color-border)]">
          <DeveloperCredit />
        </div>
      </div>
    </div>
  )
}
