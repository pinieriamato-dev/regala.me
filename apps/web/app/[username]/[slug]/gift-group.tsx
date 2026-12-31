'use client'

import { useCallback, useEffect, useState, useTransition } from 'react'
import { formatPrice, type Item } from 'shared'
import ShareActions from '@/components/ShareActions'
import { NO_CONNECTION } from '@/lib/use-form-action'
import type { Group } from '@/lib/gifts'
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
  group: Group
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
export default function GiftGroup({ item, token, price, currency, ownerName, closed, group, demo, undoPending, onUndo, onClosed, onForget, onLoaded }: Props) {
  const { names, size } = group
  const [members, setMembers] = useState<GroupMember[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [link, setLink] = useState('')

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
  // What each one pays: as many as they said while it's open, as many as they are once it's closed.
  const sharers = closed ? members.length : Math.max(size ?? 0, members.length, 2)
  const missing = sharers - members.length
  const each = price && ` Entre ${sharers} son $${formatPrice(Math.ceil(price / sharers), currency)} cada uno.`

  return (
    <div className={closed ? 'mt-5' : undefined}>
      {others.length === 0 ? (
        <p>Ya se ve que buscás {missing > 1 ? `a ${missing} más` : 'con quién compartirlo'}. {ownerName} no se entera.{each}</p>
      ) : (
        <p>Son {list.format(['vos', ...others.map(m => m.name)])}.{!closed && missing > 0 && ` ${missing > 1 ? `Faltan ${missing}` : 'Falta uno'}.`}{each}</p>
      )}
      {!closed && !demo && link && (
        <div className="mt-4">
          <ShareActions url={link} label="Link de este regalo" title={item.title}
            message={`¿Le regalamos esto a ${ownerName} entre ${sharers}? ${item.title}:`} />
        </div>
      )}
      <div className="mt-1 flex flex-wrap justify-center gap-x-6">
        {others.length > 0 && !closed && (
          <button type="button" className="text-btn" disabled={pending} onClick={() => setClosed(true)}>{pending ? 'Envolviendo…' : 'Ya estamos todos'}</button>
        )}
        {closed && <button type="button" className="text-btn" disabled={pending} onClick={() => setClosed(false)}>Falta alguien más</button>}
        <button type="button" className="text-btn" disabled={undoPending} onClick={onUndo}>{undoPending ? 'Saliendo…' : 'No puedo, salirme'}</button>
      </div>
    </div>
  )
}
