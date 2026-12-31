'use client'

import SystemPage from '@/components/SystemPage'

export default function GifterError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <SystemPage title="No pudimos abrir esta lista" text="Probá de nuevo en un momento." onRetry={reset} />
}
