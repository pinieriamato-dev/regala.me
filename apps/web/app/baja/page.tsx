import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Entry from '@/components/Entry'
import { unsubscribe } from '@/lib/mail-prefs'

export const metadata: Metadata = { title: 'Avisos de cumpleaños | regala.me', robots: { index: false }, referrer: 'no-referrer' }

type Props = { searchParams: Promise<{ u?: string; t?: string; listo?: string }> }

// A button and not a plain visit: mail scanners open every link.
export default async function UnsubscribePage({ searchParams }: Props) {
  const { u = '', t = '', listo } = await searchParams

  async function stop() {
    'use server'
    const ok = await unsubscribe(String(u), String(t))
    redirect(`/baja?listo=${ok ? 'si' : 'no'}`)
  }

  return (
    <Entry>
      {listo === 'si' ? (
        <>
          <h1 className="t-title">Listo</h1>
          <p className="t-lead mt-4">No te mandamos más avisos de cumpleaños. Si cambiás de idea, los prendés desde tu perfil.</p>
        </>
      ) : listo ? (
        <>
          <h1 className="t-title">No pudimos</h1>
          <p className="t-lead mt-4">El link está cortado. También los podés apagar desde tu perfil.</p>
        </>
      ) : (
        <>
          <h1 className="t-title mb-7">¿No querés más avisos de cumpleaños?</h1>
          <form action={stop}><button type="submit" className="btn is-wide">No me avisen más</button></form>
        </>
      )}
    </Entry>
  )
}
