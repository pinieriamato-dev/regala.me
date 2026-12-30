'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

type Props = { name: string; username: string | null; slug: string | null }

// The result stays wrapped until the person taps, so nobody nearby sees the name by accident.
export default function RevealAssignment({ name, username, slug }: Props) {
  const [phase, setPhase] = useState<'wrapped' | 'opening' | 'open'>('wrapped')
  const nameRef = useRef<HTMLDivElement>(null)

  // Move focus to the name once it's visible, so screen readers and keyboards land on the result.
  useEffect(() => {
    if (phase === 'open') nameRef.current?.focus()
  }, [phase])

  if (phase === 'wrapped') {
    return (
      <button type="button" className="gift" onClick={() => setPhase('opening')}>
        <span className="wrapped paper p-confites"><span className="tag is-title">Tocá para ver a quién le regalás</span></span>
      </button>
    )
  }

  return (
    <>
      <div className="gift">
        <div ref={nameRef} tabIndex={-1} role="status" style={{ outline: 'none' }}>
          <p className="muted">Le regalás a</p>
          <p className="t-title mt-1">{name}</p>
        </div>
        {phase === 'opening' && (
          <span aria-hidden="true" className="wrapped paper p-confites is-opening"
            onAnimationEnd={(e) => { if (e.target === e.currentTarget) setPhase('open') }} />
        )}
      </div>
      <p className="mt-4 mb-4 muted">Solo vos ves esto.</p>
      {username && slug
        ? <Link href={`/${encodeURIComponent(username)}/${slug}`} className="btn is-wide">Ver su lista</Link>
        : <p>{name} todavía no tiene lista.</p>}
    </>
  )
}
