'use client'

import { useEffect } from 'react'
import { reportCrash } from '@/lib/beacon'

// Replaces the root layout when it crashes, so it must render its own <html> and <body> and can't use its styles.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportCrash(error), [error])
  return (
    <html lang="es-AR">
      <body style={{ margin: 0, background: '#fff', color: '#1B1722', fontFamily: 'system-ui, sans-serif', fontSize: 17, lineHeight: 1.4 }}>
        <main id="main" style={{ maxWidth: 420, margin: '0 auto', padding: '20vh 20px' }}>
          <h1 style={{ fontSize: 42, lineHeight: 1, letterSpacing: '-.02em', margin: '0 0 16px' }}>Algo falló</h1>
          <p style={{ margin: '0 0 28px' }}>No pudimos cargar la página. Probá de nuevo en un momento.</p>
          <button type="button" onClick={reset} style={{ minHeight: 52, padding: '10px 22px', background: '#1B1722', color: '#fff', border: 0, borderRadius: 14, font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>
            Probar de nuevo
          </button>
        </main>
      </body>
    </html>
  )
}
