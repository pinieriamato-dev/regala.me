'use client'

import { useState, useTransition } from 'react'
import { addItem, saveInterests } from '@/app/dashboard/actions'
import InterestChips from '@/components/InterestChips'
import { ideasFor, type InterestId } from '@/lib/ideas'
import { NO_CONNECTION } from '@/lib/use-form-action'

const SHOWN = 6

type Props = { listId: string; interests: InterestId[]; have: string[]; onAdded: () => void }

// Things to ask for, from what the person likes. The interests are saved: whoever visits the list sees them too.
export default function Suggestions({ listId, interests: saved, have, onAdded }: Props) {
  const [interests, setInterests] = useState(saved)
  const [skipped, setSkipped] = useState<string[]>([])
  const [adding, setAdding] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [, startTransition] = useTransition()

  const taken = new Set([...have, ...skipped].map(t => t.toLowerCase()))
  const ideas = interests.length ? ideasFor(interests).filter(i => !taken.has(i.title.toLowerCase())) : []

  const pick = (next: InterestId[]) => {
    setInterests(next)
    setSkipped([])
    startTransition(async () => { await saveInterests(next).catch(() => {}) })
  }

  const add = async (title: string) => {
    setAdding(title)
    setError('')
    const fd = new FormData()
    fd.set('title', title)
    for (const field of ['description', 'price', 'url', 'image_url']) fd.set(field, '')
    fd.set('priority', '1')
    fd.set('source', 'idea')
    try {
      const res = await addItem(listId, fd)
      if (res?.error) setError(res.error)
      else { setSkipped(prev => [...prev, title]); onAdded() }
    } catch {
      setError(NO_CONNECTION)
    } finally {
      setAdding(null)
    }
  }

  return (
    <>
      <InterestChips label="Qué te gusta" value={interests} onChange={pick} />
      {ideas.length > 0 && (
        <ul className="rows mt-6">
          {ideas.slice(0, SHOWN).map(({ title }) => (
            <li key={title} className="line">
              <span className="grow">{title}</span>
              <button type="button" className="btn is-small is-quiet" disabled={adding !== null} aria-label={`Sumar ${title}`} onClick={() => add(title)}>
                {adding === title ? 'Sumando…' : 'Sumar'}
              </button>
            </li>
          ))}
        </ul>
      )}
      {ideas.length > SHOWN && (
        <button type="button" className="text-btn mt-3" onClick={() => setSkipped(prev => [...prev, ...ideas.slice(0, SHOWN).map(i => i.title)])}>Otras ideas</button>
      )}
      {error && <p role="alert" className="error">{error}</p>}
    </>
  )
}
