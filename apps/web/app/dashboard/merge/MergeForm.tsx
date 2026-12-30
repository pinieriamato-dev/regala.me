'use client'

import { useState, useTransition } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { NO_CONNECTION } from '@/lib/use-form-action'
import { mergeWishlists } from '@/app/dashboard/actions'
import { Field } from '@/components/Field'

export type ListSummary = { id: string; title: string; is_default: boolean; items: { id: string }[] }

export default function MergeForm({ lists }: { lists: ListSummary[] }) {
  const [sourceId, setSourceId] = useState('')
  const [targetId, setTargetId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const source = lists.find(l => l.id === sourceId)
  const target = lists.find(l => l.id === targetId)
  const count = source?.items.length ?? 0

  const merge = (e: React.FormEvent) => {
    e.preventDefault()
    if (!source || !target) return
    setError(null)
    startTransition(async () => {
      // On success the action redirects to the merged list, so we only come back here on failure.
      try {
        const res = await mergeWishlists(source.id, target.id)
        if (res?.error) setError(res.error)
      } catch (e) {
        unstable_rethrow(e)
        setError(NO_CONNECTION)
      }
    })
  }

  return (
    <form onSubmit={merge} className="stack">
      <Field label="Pasar los regalos de">
        <select className="input" required value={sourceId} onChange={(e) => { setSourceId(e.target.value); if (e.target.value === targetId) setTargetId('') }}>
          <option value="" disabled>Elegí una lista</option>
          {/* The main list can't be dissolved. */}
          {lists.filter(l => !l.is_default).map(l => <option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
      </Field>
      <Field label="A esta otra">
        <select className="input" required value={targetId} onChange={e => setTargetId(e.target.value)}>
          <option value="" disabled>Elegí una lista</option>
          {lists.filter(l => l.id !== sourceId).map(l => <option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
      </Field>
      {source && target && (
        <p className="notice">
          {count === 0 ? `${source.title} está vacía` : count === 1 ? `El regalo de ${source.title} pasa a ${target.title}` : `Los ${count} regalos de ${source.title} pasan a ${target.title}`}.
          {' '}Después {source.title} se borra y su link deja de andar.
        </p>
      )}
      {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
      <button type="submit" className="btn is-wide" disabled={!source || !target || pending}>{pending ? 'Juntando…' : 'Juntar las listas'}</button>
    </form>
  )
}
