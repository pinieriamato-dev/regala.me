'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Field } from '@/components/Field'
import { joinAmigoGroup } from '@/app/dashboard/amigo/actions'
import type { AmigoResult } from '@/app/dashboard/amigo/actions'
import { useFormAction } from '@/lib/use-form-action'

export default function JoinForm({ code, defaultName }: { code: string; defaultName: string }) {
  const router = useRouter()
  const { state, form, pending } = useFormAction<AmigoResult>(joinAmigoGroup)

  useEffect(() => {
    if (state && 'redirectTo' in state) router.push(state.redirectTo)
  }, [state, router])

  const busy = pending || (!!state && 'redirectTo' in state)

  return (
    <form {...form} className="stack">
      <input type="hidden" name="code" value={code} />
      <Field label="Tu nombre" error={state && 'error' in state ? state.error : null} hint="Te hacemos una lista vacía para que cargues lo que querés. La ve quien te regale.">
        <input name="display_name" className="input" required minLength={2} maxLength={60} autoComplete="name" defaultValue={defaultName} />
      </Field>
      <button type="submit" className="btn is-wide" disabled={busy}>{busy ? 'Entrando…' : 'Entrar al sorteo'}</button>
    </form>
  )
}
