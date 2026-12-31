'use client'

import { useState, useTransition } from 'react'
import { removeAmigoMember } from '@/app/dashboard/amigo/actions'
import ConfirmButton from '@/components/ConfirmButton'
import { NO_CONNECTION } from '@/lib/use-form-action'
import { useSettle } from '@/lib/use-settle'

export default function RemoveMember({ memberId, groupId, name }: { memberId: string; groupId: string; name: string }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const settle = useSettle()
  return (
    <>
      <ConfirmButton label="Sacar" question={`¿Sacás a ${name} del sorteo?`} confirmLabel="Sacar" pending={pending}
        onConfirm={() => startTransition(async () => {
          const res = await removeAmigoMember(memberId, groupId).catch(() => ({ error: NO_CONNECTION }))
          setError(res.error ?? '')
          settle()
        })} />
      {error && <p role="alert" className="error">{error}</p>}
    </>
  )
}
