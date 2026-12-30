'use client'

import SystemPage from '@/components/SystemPage'

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <SystemPage title="Algo falló" text="No pudimos cargar la página. Probá de nuevo en un momento." onRetry={reset} />
}
