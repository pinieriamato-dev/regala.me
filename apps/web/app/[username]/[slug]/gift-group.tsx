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
  names: string[]
  demo: boolean
  undoPending: boolean
  onUndo: () => void
  onClosed: (closed: boolean, names: string[]) => void
  onForget: () => void
  // Whether this gift turned out to be shared. Only asked for when it's already wrapped.
  onLoaded?: (grouped: boolean) => void
}

const list = new Intl.ListFormat('es', { type: 'conjunction' })

// What the people sharing a gift see: who else is in, the link to invite someone, and "Ya estamos todos".
export default function GiftGroup({ item, token, price, currency, ownerName, closed, names, demo, undoPending, onUndo, onClosed, onForget, onLoaded }: Props) {
  const [members, setMembers] = useState<GroupMember[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [link, setLink] = useState('')
  // A group can be any size: with two or more in, the link is one tap away.
  const [inviting, setInviting] = useState(false)

  const load = useCallback(async () => {
    if (demo) {
      return { members: names.map((name, i) => ({ name, me: i === names.length - 1 })) }
    }
    return getGroup(item.id, token).catch(() => ({ error: NO_CONNECTION, members: undefined }))
    // Read again when someone joins or leaves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, item.id, token, names.join()])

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
    onClosed(next, members.map(m => m.name))
  })
  const sharing = !closed && (others.length === 0 || (inviting && !demo))

  return (
    <div className={closed ? 'mt-5' : undefined}>
      {others.length === 0 ? (
        <p>Ya se ve que buscás con quién compartirlo. Pueden ser dos o más: mandales el link. {ownerName} no se entera.</p>
      ) : (
        <p>
          Son {list.format(['vos', ...others.map(m => m.name)])}.
          {price && ` $${formatPrice(Math.ceil(price / members.length), currency)} cada uno.`}
        </p>
      )}
      {sharing && !demo && link && (
        <div className="mt-4">
          <ShareActions url={link} label="Link de este regalo" title={item.title}
            message={`¿Le regalamos esto a ${ownerName} entre varios? ${item.title}:`} />
        </div>
      )}
      {!sharing && !closed && (
        <button type="button" className="btn is-wide mt-4" disabled={pending} onClick={() => setClosed(true)}>
          {pending ? 'Envolviendo…' : 'Ya estamos todos'}
        </button>
      )}
      <div className="mt-1 flex flex-wrap justify-center gap-x-6">
        {others.length > 0 && !closed && !demo && (inviting
          ? <button type="button" className="text-btn" disabled={pending} onClick={() => setClosed(true)}>{pending ? 'Envolviendo…' : 'Ya estamos todos'}</button>
          : <button type="button" className="text-btn" onClick={() => setInviting(true)}>Invitar a alguien más</button>)}
        {closed && <button type="button" className="text-btn" disabled={pending} onClick={() => setClosed(false)}>Falta alguien más</button>}
        <button type="button" className="text-btn" disabled={undoPending} onClick={onUndo}>{undoPending ? 'Saliendo…' : 'No puedo, salirme'}</button>
      </div>
    </div>
  )
}
