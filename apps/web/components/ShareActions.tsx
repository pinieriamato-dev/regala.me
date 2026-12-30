'use client'

import { useEffect, useRef, useState } from 'react'

type Props = {
  url: string
  title: string
  // What goes before the link in a message.
  message: string
  label?: string
  onShare?: () => void
}

// Copy the link, send it by WhatsApp or open the phone's own share sheet.
export default function ShareActions({ url, title, message, label = 'Link de tu lista', onShare }: Props) {
  const [copied, setCopied] = useState(false)
  const [canShare, setCanShare] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Checked after mount so the server render and the first client render match.
  useEffect(() => {
    setCanShare('share' in navigator)
  }, [])

  const copy = async () => {
    onShare?.()
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      inputRef.current?.select()
    }
  }

  const share = async () => {
    onShare?.()
    try {
      await navigator.share({ title, text: message, url })
    } catch {
      // The user closed the share sheet.
    }
  }

  return (
    <div className="grid gap-3">
      <input ref={inputRef} readOnly value={url} aria-label={label} className="input" onFocus={e => e.currentTarget.select()} />
      <button type="button" onClick={copy} className="btn is-wide">{copied ? 'Link copiado' : 'Copiar link'}</button>
      <div className="flex flex-wrap justify-center gap-x-6">
        <a href={`https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={onShare} className="text-btn inline-flex items-center">
          Mandar por WhatsApp
        </a>
        {canShare && <button type="button" onClick={share} className="text-btn">Más opciones</button>}
      </div>
      <span role="status" className="sr-only">{copied ? 'Link copiado' : ''}</span>
    </div>
  )
}
