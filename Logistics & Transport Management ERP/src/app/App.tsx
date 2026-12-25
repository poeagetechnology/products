import { useEffect, useState } from 'react'
import { RouterProvider } from 'react-router-dom'
import { Toaster } from 'sonner'
import { router } from '@/app/router'
import { seedDatabaseIfEmpty } from '@/database/seed/seedData'
import { BrandLogo } from '@/components/branding/BrandLogo'
import { DeveloperCredit } from '@/components/branding/DeveloperCredit'

export function App() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    seedDatabaseIfEmpty()
      .then(() => {
        if (active) setReady(true)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to initialize local database.')
      })
    return () => {
      active = false
    }
  }, [])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F3F6F9] text-[#162638]">
        <div className="max-w-md w-full poeage-card p-6 text-center space-y-3">
          <BrandLogo variant="print" className="justify-center" />
          <h1 className="font-display text-xl font-bold text-[#C74343]">Database Error</h1>
          <p className="text-[13px] text-[#53697B]">{error}</p>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#17283B] text-white p-6">
        <BrandLogo variant="icon" imgClassName="h-14 w-14" />
        <div className="text-center space-y-1">
          <div className="font-display text-2xl font-bold tracking-tight">Poeage FreightFlow</div>
          <div className="text-[12px] text-[#AFC0CF]">
            Initialising local freight control tower &amp; demonstration database…
          </div>
        </div>
        <div className="w-48 h-1 rounded-full bg-white/15 overflow-hidden">
          <div className="h-full w-2/3 bg-[#C95618] rounded-full animate-pulse" />
        </div>
        <DeveloperCredit subtle={false} className="mt-4 text-[#9BB0C5]" />
      </div>
    )
  }

  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton />
    </>
  )
}
