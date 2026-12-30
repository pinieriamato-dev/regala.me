'use client'

import { useState, useTransition } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { acceptFriendRequest, removeFriendship, sendFriendRequest, type FriendResult } from '@/app/dashboard/amigos/actions'
import type { Friendship } from '@/lib/friends'
import { NO_CONNECTION } from '@/lib/use-form-action'
import { useSettle } from '@/lib/use-settle'

type Props = { personId: string; name: string; friendship: Friendship; short?: boolean }

// Add, accept, cancel or remove someone, whatever applies. Remount it (key) when the server says something new.
export default function FriendButton({ personId, name, friendship: initial, short = false }: Props) {
  const [friendship, setFriendship] = useState(initial)
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const settle = useSettle()
  const { id, status } = friendship

  const run = (action: () => Promise<FriendResult>) => startTransition(async () => {
    setError('')
    try {
      const res = await action()
      if ('error' in res) setError(res.error)
      else { setFriendship(res.friendship); setAsking(false) }
    } catch (e) {
      unstable_rethrow(e)
      setError(NO_CONNECTION)
    }
    settle()
  })

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {status === 'none' && (
          <button type="button" className="btn is-small" disabled={pending} aria-label={`Agregar a ${name}`} onClick={() => run(() => sendFriendRequest(personId))}>
            {pending ? 'Agregando…' : short ? 'Agregar' : 'Agregar a mis amigos'}
          </button>
        )}
        {status === 'received' && (
          <>
            <button type="button" className="btn is-small" disabled={pending} aria-label={`Aceptar a ${name}`} onClick={() => run(() => acceptFriendRequest(id!))}>Aceptar</button>
            <button type="button" className="text-btn" disabled={pending} aria-label={`Rechazar a ${name}`} onClick={() => run(() => removeFriendship(id!))}>No, gracias</button>
          </>
        )}
        {status === 'sent' && (
          <>
            <span className="muted">Falta que acepte</span>
            <button type="button" className="text-btn" disabled={pending} aria-label={`Cancelar el pedido a ${name}`} onClick={() => run(() => removeFriendship(id!))}>Cancelar</button>
          </>
        )}
        {status === 'friends' && (
          <>
            <span className="muted">{asking ? `¿Sacar a ${name} de tus amigos?` : 'Son amigos'}</span>
            {asking && <button type="button" className="text-btn is-danger" disabled={pending} onClick={() => run(() => removeFriendship(id!))}>Sacar</button>}
            {!short && <button type="button" className="text-btn" disabled={pending} onClick={() => setAsking(a => !a)}>{asking ? 'No, dejar' : 'Quitar'}</button>}
          </>
        )}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  )
}
