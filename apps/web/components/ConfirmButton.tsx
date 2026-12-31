'use client'

import { useEffect, useRef, useState } from 'react'

type Props = {
  label: string
  question: string
  confirmLabel: string
  onConfirm: () => void
  pending?: boolean
}

// A destructive action asks once, in place, before running.
export default function ConfirmButton({ label, question, confirmLabel, onConfirm, pending = false }: Props) {
  const [asking, setAsking] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (asking) cancelRef.current?.focus()
  }, [asking])

  if (!asking) {
    return (
      <button type="button" className="text-btn is-danger" disabled={pending} onClick={() => setAsking(true)}>{label}</button>
    )
  }
  return (
    <div className="notice w-full">
      <p role="alert">{question}</p>
      <div className="row mt-3">
        <button type="button" className="btn is-small" onClick={() => { setAsking(false); onConfirm() }}>{confirmLabel}</button>
        <button ref={cancelRef} type="button" className="btn is-small is-quiet" onClick={() => setAsking(false)}>No, dejar</button>
      </div>
    </div>
  )
}
