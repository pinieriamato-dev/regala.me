import { cloneElement, useId, type ReactElement, type ReactNode } from 'react'

type Props = {
  label: string
  hint?: ReactNode
  error?: string | null
  children: ReactElement
}

// Connects a visible label, hint and error to one control, so screen readers
// announce the field name and its messages together with the input.
export function Field({ label, hint, error, children }: Props) {
  const id = useId()
  const hintId = hint && !error ? `${id}-hint` : undefined
  const errId = error ? `${id}-err` : undefined

  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': errId ?? hintId,
      })}
      {hintId && <p id={hintId} className="hint">{hint}</p>}
      {error && <p id={errId} role="alert" className="error shake">{error}</p>}
    </div>
  )
}
