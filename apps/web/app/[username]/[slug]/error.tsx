'use client'

import { useEffect } from 'react'
import { reportCrash } from '@/lib/beacon'
import SystemPage from '@/components/SystemPage'

export default function GifterError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportCrash(error), [error])
  return <SystemPage title="No pudimos abrir esta lista" text="Probá de nuevo en un momento." onRetry={reset} />
}
