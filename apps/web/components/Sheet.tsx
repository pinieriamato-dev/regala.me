'use client'

import { useLayoutEffect, useRef, type ReactNode } from 'react'

type Props = {
  label: string
  onClose: () => void
  // Two columns on wide screens: the photo and what to do with it.
  photo?: boolean
  children: ReactNode
}

// A modal panel on the native <dialog>: focus trap, Esc and focus return come from the browser.
// Mount it to open it, unmount it to close it.
export default function Sheet({ label, onClose, photo = false, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={label}
      tabIndex={-1}
      autoFocus
      className={photo ? 'sheet has-photo' : 'sheet'}
      onCancel={(e) => {
        // A cancelled file picker inside the sheet also fires "cancel" and bubbles up here.
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        onClose()
      }}
      // The backdrop belongs to the dialog, so a click outside the content lands on the dialog itself.
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return
        const box = e.currentTarget.getBoundingClientRect()
        const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom
        if (!inside) onClose()
      }}
    >
      <button type="button" className="sheet-close" aria-label="Cerrar" onClick={onClose}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M5 5l12 12M17 5L5 17" />
        </svg>
      </button>
      {children}
    </dialog>
  )
}
