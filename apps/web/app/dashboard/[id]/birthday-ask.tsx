'use client'

import { saveBirthday } from '@/app/dashboard/actions'
import { Field } from '@/components/Field'
import { useFormAction } from '@/lib/use-form-action'
import { useSettle } from '@/lib/use-settle'
import { useEffect } from 'react'

// Shown on "Mi lista" until the person says when their birthday is.
export default function BirthdayAsk() {
  const { state, form, pending } = useFormAction(saveBirthday)
  const settle = useSettle()
  useEffect(() => { if (state?.saved) settle() }, [state, settle])

  return (
    <form {...form} className="notice mt-7">
      <Field label="¿Cuándo cumplís?" error={state?.error} hint="Así tus amigos se enteran a tiempo. Ven el día y el mes, no el año.">
        <input name="birthday" type="date" className="input" required autoComplete="bday" />
      </Field>
      <button type="submit" className="btn is-small mt-3" disabled={pending}>{pending ? 'Guardando…' : 'Guardar'}</button>
    </form>
  )
}
