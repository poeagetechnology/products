import { useEffect, useState } from 'react'
import { Toaster } from 'sonner'
import { ensureSeeded } from '@/database/seed'
import { StartupScreen } from '@/components/common/StartupScreen'
import { AppRouter } from './router'

export function App() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | undefined>()

  useEffect(() => {
    let mounted = true
    ensureSeeded(false)
      .then(() => {
        if (mounted) setReady(true)
      })
      .catch((err) => {
        if (mounted) {
          setError(
            err instanceof Error
              ? `Could not initialize local IndexedDB storage: ${err.message}. Please ensure browser storage is enabled and refresh.`
              : 'Failed to initialize local IndexedDB database.',
          )
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  if (!ready) {
    return <StartupScreen error={error} />
  }

  return (
    <>
      <AppRouter />
      <Toaster richColors position="top-right" closeButton />
    </>
  )
}

export default App
