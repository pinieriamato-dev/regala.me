'use client'

import { useState } from 'react'

export default function KeepLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  const keep = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {}
  }
  return (
    <>
      <button type="button" className="btn is-wide" onClick={keep}>{copied ? 'Link copiado' : 'Copiar mi link'}</button>
      <p className="hint">Es solo tuyo: con ese link se ve a quién te tocó.</p>
      <span role="status" className="sr-only">{copied ? 'Link copiado' : ''}</span>
    </>
  )
}
