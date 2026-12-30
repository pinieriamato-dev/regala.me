'use client'

import { useCallback, useEffect, useState, useTransition } from 'react'
import { formatPrice, type Item } from 'shared'
import ShareActions from '@/components/ShareActions'
import { NO_CONNECTION } from '@/lib/use-form-action'
import { closeGroup, getGroup, type GroupMember } from './actions'

type Props = {
  item: Item
  token: string
  price: number | null
  currency: string
  ownerName: string
  // Complete: the gift is wrapped for everyone else.
  closed: boolean
  // Changes when someone joins or leaves, and the list is read again.
  people: number
  demo: boolean
  undoPending: boolean
  onUndo: () => void
  onClosed: (closed: boolean, people: number) => void
  onForget: () => void
  // Whether this gift turned out to be shared. Only asked for when it's already wrapped.
  onLoaded?: (grouped: boolean) => void
}

const list = new Intl.ListFormat('es', { type: 'conjunction' })

// What the people sharing a gift see: who else is in, how to write to them, and "Ya estamos todos".
export default function GiftGroup({ item, token, price, currency, ownerName, closed, people, demo, undoPending, onUndo, onClosed, onForget, onLoaded }: Props) {
  const [members, setMembers] = useState<GroupMember[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [link, setLink] = useState('')

  const load = useCallback(async () => {
    if (demo) {
      const others = Array.from({ length: people - 1 }, () => ({ name: 'Caro', phone: null, me: false }))
      return { members: closed ? [] : [...others, { name: 'Vos', phone: null, me: true }] }
    }
    return getGroup(item.id, token).catch(() => ({ error: NO_CONNECTION, members: undefined }))
  }, [demo, item.id, token, people, closed])

  useEffect(() => {
    let current = true
    load().then(res => {
      if (!current) return
      setError(res.error ?? null)
      if (!res.members) return
      setMembers(res.members)
      onLoaded?.(res.members.length > 0)
      if (!closed && res.members.length === 0) onForget()
    })
    return () => { current = false }
    // The callbacks change on every render of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, closed])

  useEffect(() => {
    const url = new URL(window.location.href)
    url.search = ''
    url.hash = ''
    url.searchParams.set('regalo', item.id)
    setLink(url.toString())
  }, [item.id])

  if (error) return <p role="alert" className="error">{error}</p>
  if (!members) return closed ? null : <p className="muted">Cargando…</p>
  // Taken by one person: nothing to show about a group.
  if (members.length === 0) return null

  const others = members.filter(m => !m.me)
  const setClosed = (next: boolean) => startTransition(async () => {
    if (!demo) {
      const res = await closeGroup(item.id, token, next).catch(() => ({ error: NO_CONNECTION }))
      if (res.error) { setError(res.error); return }
    }
    onClosed(next, members.length)
  })
  const leave = (
    <button type="button" className="text-btn" disabled={undoPending} onClick={onUndo}>{undoPending ? 'Saliendo…' : 'No puedo, salirme'}</button>
  )

  if (others.length === 0) {
    return (
      <div role="status">
        <p>Ya se ve que buscás con quién compartirlo. Si conocés a alguien, mandale el link. {ownerName} no se entera.</p>
        {!demo && link && (
          <div className="mt-4">
            <ShareActions url={link} label="Link de este regalo" title={item.title}
              message={`¿Le regalamos esto a ${ownerName} entre los dos? ${item.title}:`} />
          </div>
        )}
        <div className="mt-2 flex justify-center">{leave}</div>
      </div>
    )
  }

  return (
    <div className={closed ? 'mt-5' : undefined}>
      <p>
        Son vos y {list.format(others.map(m => m.name))}.
        {price && ` $${formatPrice(Math.ceil(price / members.length), currency)} cada uno.`}
      </p>
      <ul className="mt-2">
        {others.map((m, i) => m.phone && (
          <li key={i}>
            <a className="text-btn inline-flex items-center" target="_blank" rel="noopener noreferrer"
              href={`https://wa.me/${m.phone}?text=${encodeURIComponent(`Hola ${m.name}, soy ${members.find(x => x.me)?.name ?? ''}. Compartimos el regalo de ${ownerName}: ${item.title}.`)}`}>
              Escribirle a {m.name}
            </a>
          </li>
        ))}
      </ul>
      {closed ? (
        <div className="flex flex-wrap gap-x-6">
          <button type="button" className="text-btn" disabled={pending} onClick={() => setClosed(false)}>Falta alguien más</button>
          {leave}
        </div>
      ) : (
        <>
          <button type="button" className="btn is-wide mt-4" disabled={pending} onClick={() => setClosed(true)}>
            {pending ? 'Envolviendo…' : 'Ya estamos todos'}
          </button>
          <div className="mt-1 flex justify-center">{leave}</div>
        </>
      )}
    </div>
  )
}
