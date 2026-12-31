'use client'

import { saveGuestWish } from '@/app/dashboard/amigo/actions'
import { Field } from '@/components/Field'
import { useFormAction } from '@/lib/use-form-action'

export default function WishForm({ token, wish }: { token: string; wish: string }) {
  const { state, form, pending } = useFormAction(saveGuestWish)
  return (
    <form {...form}>
      <input type="hidden" name="token" value={token} />
      <Field label="Qué te gustaría que te regalen" error={state?.error} hint="Lo ve solo quien te toque.">
        <textarea name="wish" className="input" maxLength={500} autoComplete="off" defaultValue={wish} />
      </Field>
      <button type="submit" className="btn is-small is-quiet mt-3" disabled={pending}>{pending ? 'Guardando…' : 'Guardar'}</button>
      <span role="status" className="ml-4 muted">{state?.saved && !pending ? 'Guardado' : ''}</span>
    </form>
  )
}
