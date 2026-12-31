'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { personQuery } from 'shared'
import Face from '@/components/Face'
import FriendButton from '@/components/FriendButton'
import ShareActions from '@/components/ShareActions'
import Sheet from '@/components/Sheet'
import { NO_CONNECTION } from '@/lib/use-form-action'
import { searchPeople, type FoundPerson } from './actions'

const WAIT_MS = 250

// Finds people while typing. Whoever isn't here yet gets invited with your own link.
export default function PeopleSearch({ inviteUrl }: { inviteUrl: string }) {
  const [text, setText] = useState('')
  const [found, setFound] = useState<{ query: string; people: FoundPerson[] } | null>(null)
  const [error, setError] = useState('')
  const [inviting, setInviting] = useState(false)
  const latest = useRef('')
  const query = personQuery(text)

  useEffect(() => {
    latest.current = query
    setError('')
    if (query.length < 2) { setFound(null); return }
    const timer = setTimeout(async () => {
      try {
        const people = await searchPeople(query)
        // An older, slower answer must not replace a newer one.
        if (latest.current === query) setFound({ query, people })
      } catch {
        if (latest.current === query) setError(NO_CONNECTION)
      }
    }, WAIT_MS)
    return () => clearTimeout(timer)
  }, [query])

  return (
    <section className="mb-12" style={{ maxWidth: 720 }}>
      <form role="search" onSubmit={e => e.preventDefault()}>
        <label htmlFor="buscar" className="label">Buscá a alguien por su nombre o usuario</label>
        <input id="buscar" type="search" className="input" autoComplete="off" autoCapitalize="words" enterKeyHint="search"
          value={text} onChange={e => setText(e.target.value)} />
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <p role="status" className="sr-only">
        {found && (found.people.length === 0 ? 'Sin resultados' : `${found.people.length} ${found.people.length === 1 ? 'resultado' : 'resultados'}`)}
      </p>

      {found && found.people.length > 0 && (
        <ul className="rows mt-4">
          {found.people.map(p => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 pb-1">
              <Link href={`/${encodeURIComponent(p.username)}`} className="line flex-1" style={{ minWidth: 190 }}>
                <Face name={p.name} src={p.avatar} />
                <span className="grow">{p.name}<span className="muted">@{p.username}</span></span>
              </Link>
              <FriendButton short personId={p.id} name={p.name} friendship={p.friendship} />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 muted">
        {found?.people.length === 0 ? `No encontramos a “${found.query}”. ` : '¿No tiene cuenta? '}
        <button type="button" className="text-btn text-ink" onClick={() => setInviting(true)}>Mandale una invitación</button>
      </p>

      {inviting && (
        <Sheet label="Invitar a alguien" onClose={() => setInviting(false)}>
          <h2 className="t-sub sheet-title">Invitá a alguien</h2>
          <p className="mb-5 muted">Con este link ve tu lista y te puede agregar. Después lo aceptás acá.</p>
          <ShareActions url={inviteUrl} label="Link para invitar" title="Mi lista en regala.me" message="Hola, acá está mi lista de regalos. Agregame y hacé la tuya, así sé qué regalarte:" />
        </Sheet>
      )}
    </section>
  )
}
