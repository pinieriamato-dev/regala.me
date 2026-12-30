'use client'

import { startTransition, useActionState } from 'react'
import { unstable_rethrow } from 'next/navigation'

export const NO_CONNECTION = 'No se pudo conectar. Probá de nuevo.'

// Forms that call a Server Action. Two differences with <form action={…}>:
// - React clears the fields of a form action even when the server answers with an error. Here they stay.
// - A lost connection becomes a message in the form instead of replacing the page with the error screen.
// Spread `form` on the <form>. `method: post` keeps the fields out of the URL if someone submits before the page is ready.
export function useFormAction<S>(action: (prev: S | null, fd: FormData) => Promise<S | null>) {
  const [state, dispatch, pending] = useActionState<S | null, FormData>(async (prev, fd) => {
    try {
      return await action(prev as S | null, fd)
    } catch (e) {
      unstable_rethrow(e) // redirects travel as errors
      return { error: NO_CONNECTION } as S
    }
  }, null)
  const send = (fd: FormData) => startTransition(() => dispatch(fd))
  const form = {
    method: 'post' as const,
    onSubmit: (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      send(new FormData(e.currentTarget))
    },
  }
  return { state, send, form, pending }
}
