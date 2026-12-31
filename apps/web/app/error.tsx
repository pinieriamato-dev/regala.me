'use client'

import { useEffect } from 'react'
import { reportCrash } from '@/lib/beacon'
import SystemPage from '@/components/SystemPage'

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportCrash(error), [error])
  return <SystemPage title="Algo falló" text="No pudimos cargar la página. Probá de nuevo en un momento." onRetry={reset} />
}
