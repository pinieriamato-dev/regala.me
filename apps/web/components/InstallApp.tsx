'use client'

import { useEffect, useState } from 'react'

type InstallEvent = Event & { prompt: () => Promise<unknown> }

// Only where the browser offers it (Android and desktop Chrome). Installed, regala.me shows up when sharing a
// product from another app: see share_target in app/manifest.ts.
export default function InstallApp() {
  const [event, setEvent] = useState<InstallEvent | null>(null)
  useEffect(() => {
    const keep = (e: Event) => { e.preventDefault(); setEvent(e as InstallEvent) }
    window.addEventListener('beforeinstallprompt', keep)
    return () => window.removeEventListener('beforeinstallprompt', keep)
  }, [])
  if (!event) return null
  return (
    <div className="mt-8">
      <button type="button" className="text-btn" onClick={() => { event.prompt(); setEvent(null) }}>Instalar regala.me</button>
      <p className="muted">Después tocás “Compartir” en Mercado Libre u otra tienda y el regalo se carga acá.</p>
    </div>
  )
}
