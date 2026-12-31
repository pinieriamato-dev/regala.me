import { createServerSupabase } from '@/lib/supabase/server'
import { decodeParam } from '@/lib/params'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Entry from '@/components/Entry'
import PageView from '@/components/PageView'
import { guestCookie } from '@/lib/amigo'
import GuestForm from './guest-form'
import JoinForm from './JoinForm'

// Invite page for the amigo invisible draw. Reads the code per request, never prerendered.
export const dynamic = 'force-dynamic'

export const metadata = { title: 'Amigo invisible | regala.me', robots: { index: false } }

type Props = { params: Promise<{ code: string }> }

type Preview = { id: string; name: string; drawn: boolean; member_count: number; is_member: boolean }

export default async function JoinAmigoPage({ params }: Props) {
  const { code: rawCode } = await params
  const code = decodeParam(rawCode)

  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()

  const shell = (title: string, children: React.ReactNode) => (
    <Entry paper="confites">
      <h1 className="t-title">{title}</h1>
      {children}
    </Entry>
  )

  // Already playing from this browser, before or after the draw.
  const token = (await cookies()).get(guestCookie(code))?.value
  if (!user && token) {
    const { data: place } = await supabase.rpc('sa_guest_view', { p_token: token })
    if (place) redirect(`/sorteo/${token}`)
  }

  const { data, error } = await supabase.rpc('sa_preview_invite', { p_invite_code: code })
  if (error || !data) {
    return shell('No encontramos ese sorteo', <p className="t-lead mt-4">Puede que el link esté cortado. Pedile a quien te invitó que te lo pase de nuevo.</p>)
  }

  const preview = data as Preview
  const entered = preview.member_count > 0 && ` Ya ${preview.member_count === 1 ? 'entró 1 persona' : `entraron ${preview.member_count} personas`}.`
  if (preview.is_member) redirect(`/dashboard/amigo/${preview.id}`)

  if (preview.drawn) {
    return shell('Ya se sorteó', <p className="t-lead mt-4">{preview.name} ya hizo el sorteo y no puede entrar nadie más.</p>)
  }

  if (!user) {
    const next = `/unirse/${encodeURIComponent(code)}`
    return shell(preview.name, (
      <>
        <PageView page="sorteo" />
        <p className="t-lead mt-4 mb-7">Es un amigo invisible.{entered} No hace falta tener cuenta.</p>
        <GuestForm code={code} />
        <p className="mt-6 text-center"><Link href={`/auth?next=${encodeURIComponent(next)}`} className="text-btn inline-flex items-center">Tengo cuenta, entrar con mi lista</Link></p>
      </>
    ))
  }

  const { data: profile } = await supabase.from('profiles').select('display_name').eq('id', user.id).single()
  const defaultName = profile?.display_name ?? user.email?.split('@')[0] ?? ''

  return shell(preview.name, (
    <>
      <p className="t-lead mt-4 mb-7">
        Es un amigo invisible.{entered}
      </p>
      <JoinForm code={code} defaultName={defaultName} />
    </>
  ))
}
