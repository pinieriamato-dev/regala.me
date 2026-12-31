import Link from 'next/link'
import type { ReactNode } from 'react'
import Entry from '@/components/Entry'

// 404 and errors: what happened and the one thing to do next.
export default function SystemPage({ title, text, onRetry }: { title: string; text: ReactNode; onRetry?: () => void }) {
  return (
    <Entry paper="rayas">
      <h1 className="t-title">{title}</h1>
      <p className="t-lead mt-4 mb-7">{text}</p>
      <div className="row flex-wrap">
        {onRetry && <button type="button" onClick={onRetry} className="btn">Probar de nuevo</button>}
        <Link href="/" className={onRetry ? 'btn is-quiet' : 'btn'}>Ir al inicio</Link>
      </div>
    </Entry>
  )
}
