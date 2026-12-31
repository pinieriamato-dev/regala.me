'use client'

import { useState } from 'react'
import { drawAmigoGroup, type AmigoResult } from '@/app/dashboard/amigo/actions'
import { useFormAction } from '@/lib/use-form-action'

export default function DrawButton({ groupId, canDraw, participants }: { groupId: string; canDraw: boolean; participants: number }) {
  const { state, form, pending } = useFormAction<AmigoResult>(drawAmigoGroup)
  // The draw is irreversible, so the first click only asks.
  const [asking, setAsking] = useState(false)

  return (
    <form {...form}>
      <input type="hidden" name="group_id" value={groupId} />
      {asking ? (
        <div className="notice">
          <p role="alert">Son {participants}. Después de sortear no puede entrar nadie más ni se puede repetir.</p>
          <div className="row mt-3">
            <button type="submit" className="btn is-small" disabled={pending}>{pending ? 'Sorteando…' : 'Sortear'}</button>
            {/* Focus lands on the safe answer. */}
            <button type="button" autoFocus className="btn is-small is-quiet" disabled={pending} onClick={() => setAsking(false)}>Todavía no</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn is-wide" disabled={!canDraw} onClick={() => setAsking(true)}>Sortear</button>
      )}
      {!canDraw && <p className="hint text-center">Tienen que ser al menos 3.</p>}
      {state && 'error' in state && <p role="alert" className="error">{state.error}</p>}
    </form>
  )
}
