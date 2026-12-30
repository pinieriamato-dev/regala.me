'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Field } from '@/components/Field'
import { createAmigoGroup } from '@/app/dashboard/amigo/actions'
import type { AmigoResult } from '@/app/dashboard/amigo/actions'
import { useFormAction } from '@/lib/use-form-action'

export default function NewGroupForm() {
  const router = useRouter()
  const { state, form, pending } = useFormAction<AmigoResult>(createAmigoGroup)

  useEffect(() => {
    if (state && 'redirectTo' in state) router.push(state.redirectTo)
  }, [state, router])

  const busy = pending || (!!state && 'redirectTo' in state)

  return (
    <form {...form} className="stack">
      <Field label="Quiénes juegan" error={state && 'error' in state ? state.error : null} hint="Después te damos el link para invitarlos.">
        <input name="name" className="input" required maxLength={80} autoComplete="off" autoCapitalize="sentences" placeholder="Los de la oficina" />
      </Field>
      <button type="submit" className="btn is-wide" disabled={busy}>{busy ? 'Creando…' : 'Crear el sorteo'}</button>
    </form>
  )
}
