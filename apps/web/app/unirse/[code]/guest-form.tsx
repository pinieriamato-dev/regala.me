'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Field } from '@/components/Field'
import { joinAsGuest, type AmigoResult } from '@/app/dashboard/amigo/actions'
import { useFormAction } from '@/lib/use-form-action'

export default function GuestForm({ code }: { code: string }) {
  const router = useRouter()
  const { state, form, pending } = useFormAction<AmigoResult>(joinAsGuest)
  useEffect(() => {
    if (state && 'redirectTo' in state) router.push(state.redirectTo)
  }, [state, router])
  const busy = pending || (!!state && 'redirectTo' in state)

  return (
    <form {...form} className="stack">
      <input type="hidden" name="code" value={code} />
      <Field label="Tu nombre" error={state && 'error' in state ? state.error : null}>
        <input name="display_name" className="input" required minLength={2} maxLength={60} autoComplete="name" autoCapitalize="words" />
      </Field>
      <Field label="Qué te gustaría que te regalen" hint="Lo ve solo quien te toque. Lo podés cambiar después.">
        <textarea name="wish" className="input" maxLength={500} autoComplete="off" placeholder="Un libro, medias, algo para el mate" />
      </Field>
      <button type="submit" className="btn is-wide" disabled={busy}>{busy ? 'Entrando…' : 'Entrar al sorteo'}</button>
    </form>
  )
}
