import type { Metadata } from 'next'
import Link from 'next/link'
import RevealAssignment, { type Assignment } from '@/app/dashboard/amigo/[id]/RevealAssignment'
import Entry from '@/components/Entry'
import { decodeParam } from '@/lib/params'
import { signupHref } from '@/lib/signup-source'
import { SITE_URL } from '@/lib/site'
import { createServerSupabase } from '@/lib/supabase/server'
import KeepLink from './keep-link'
import WishForm from './wish-form'

export const dynamic = 'force-dynamic'
// The address is the guest's key: it must not travel to other sites or be indexed.
export const metadata: Metadata = { title: 'Tu amigo invisible | regala.me', robots: { index: false }, referrer: 'no-referrer' }

type GuestView = { group_name: string; invite_code: string; drawn: boolean; name: string; wish: string | null; members: string[]; assignment: Assignment | null }
type Props = { params: Promise<{ token: string }> }

const and = new Intl.ListFormat('es', { type: 'conjunction' })

export default async function GuestPage({ params }: Props) {
  const token = decodeParam((await params).token)
  const supabase = await createServerSupabase()
  const { data } = await supabase.rpc('sa_guest_view', { p_token: token })
  const view = data as GuestView | null

  if (!view) {
    return (
      <Entry paper="confites">
        <h1 className="t-title">No encontramos tu lugar</h1>
        <p className="t-lead mt-4">Puede que el link esté cortado o que quien organiza te haya sacado. Pedile de nuevo la invitación.</p>
      </Entry>
    )
  }

  const others = view.members.filter(name => name !== view.name)
  return (
    <Entry paper="confites">
      <h1 className="t-title mb-6">{view.group_name}</h1>
      {view.drawn && view.assignment ? (
        <>
          <RevealAssignment {...view.assignment} />
          <p className="section muted">¿Se viene tu cumple? <Link href={signupHref('sorteo')} className="link text-ink">Hacé tu lista en regala.me</Link></p>
        </>
      ) : (
        <>
          <p className="t-lead mb-6">Ya estás, {view.name}. Cuando sorteen, entrá de nuevo a este link y vas a ver a quién le regalás.</p>
          <KeepLink url={`${SITE_URL}/sorteo/${token}`} />
          <section className="section">
            <WishForm token={token} wish={view.wish ?? ''} />
          </section>
          {others.length > 0 && <p className="section muted">También {others.length === 1 ? 'juega' : 'juegan'} {and.format(others)}.</p>}
        </>
      )}
    </Entry>
  )
}
