import { createServerSupabase } from '@/lib/supabase/server'
import { decodeParam } from '@/lib/params'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Entry from '@/components/Entry'
import PageView from '@/components/PageView'
import { signupHref } from '@/lib/signup-source'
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

  if (!user) {
    const next = `/unirse/${encodeURIComponent(code)}`
    return shell('Te invitaron a un amigo invisible', (
      <>
        <PageView page="sorteo" />
        <p className="t-lead mt-4 mb-7">Entrá con tu cuenta y te traemos de vuelta acá. Si no tenés, la hacés en un minuto.</p>
        <div className="grid gap-3">
          <Link href={signupHref('sorteo', next)} className="btn">Crear mi cuenta</Link>
          <Link href={`/auth?next=${encodeURIComponent(next)}`} className="btn is-quiet">Ya tengo cuenta</Link>
        </div>
      </>
    ))
  }

  const { data, error } = await supabase.rpc('sa_preview_invite', { p_invite_code: code })
  if (error || !data) {
    return shell('No encontramos ese sorteo', <p className="t-lead mt-4">Puede que el link esté cortado. Pedile a quien te invitó que te lo pase de nuevo.</p>)
  }

  const preview = data as Preview
  if (preview.is_member) redirect(`/dashboard/amigo/${preview.id}`)

  if (preview.drawn) {
    return shell('Ya se sorteó', <p className="t-lead mt-4">{preview.name} ya hizo el sorteo y no puede entrar nadie más.</p>)
  }

  const { data: profile } = await supabase.from('profiles').select('display_name').eq('id', user.id).single()
  const defaultName = profile?.display_name ?? user.email?.split('@')[0] ?? ''

  return shell(preview.name, (
    <>
      <p className="t-lead mt-4 mb-7">
        Es un amigo invisible.{preview.member_count > 0 && ` Ya ${preview.member_count === 1 ? 'entró 1 persona' : `entraron ${preview.member_count} personas`}.`}
      </p>
      <JoinForm code={code} defaultName={defaultName} />
    </>
  ))
}
