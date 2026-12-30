'use client'

import { updatePassword } from '@/app/auth/actions'
import Entry from '@/components/Entry'
import { Field } from '@/components/Field'
import { useFormAction } from '@/lib/use-form-action'

export default function ResetPasswordForm() {
  const { state, form, pending } = useFormAction(updatePassword)

  return (
    <Entry>
      <h1 className="t-title mb-7">Elegí tu contraseña nueva</h1>
      <form {...form} className="stack">
        <Field label="Contraseña nueva" hint="Al menos 6 caracteres, con letras y números.">
          <input className="input" type="password" name="password" autoComplete="new-password" minLength={6} required />
        </Field>
        <Field label="Otra vez, para confirmar" error={state?.error}>
          <input className="input" type="password" name="confirm" autoComplete="new-password" minLength={6} required />
        </Field>
        <button className="btn is-wide" type="submit" disabled={pending}>{pending ? 'Guardando…' : 'Guardar'}</button>
      </form>
    </Entry>
  )
}
