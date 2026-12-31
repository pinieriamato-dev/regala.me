import { createServerSupabase } from '@/lib/supabase/server'
import { decodeParam } from '@/lib/params'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Face from '@/components/Face'
import DrawButton from './DrawButton'
import RemoveMember from './remove-member'
import RevealAssignment, { type Assignment } from './RevealAssignment'
import ShareActions from '@/components/ShareActions'

type Member = { id?: string | null; display_name: string; has_list: boolean }
type GroupView = {
  id: string
  name: string
  invite_code: string
  drawn: boolean
  is_owner: boolean
  is_member: boolean
  members: Member[]
  assignment: Assignment | null
}

type Props = { params: Promise<{ id: string }> }

export default async function AmigoGroupPage({ params }: Props) {
  const { id } = await params
  const groupId = decodeParam(id)

  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data, error } = await supabase.rpc('sa_get_group', { p_group_id: groupId })
  if (error || !data) redirect('/dashboard/amigo')
  const group = data as GroupView

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://regala.me'
  const inviteUrl = `${siteUrl}/unirse/${group.invite_code}`
  const count = group.members.length
  const assignment = group.assignment

  return (
    <div className="mx-auto" style={{ maxWidth: 600 }}>
      <h1 className="t-title mb-7">{group.name}</h1>

      {/* Result for the caller: who they gift to */}
      {group.drawn && assignment && (
        <RevealAssignment {...assignment} />
      )}
      {group.drawn && !assignment && <p className="notice">Este grupo ya se sorteó.</p>}

      {!group.drawn && (
        <section>
          <h2 className="t-sub mb-4">Invitá con este link</h2>
          <ShareActions url={inviteUrl} label="Link de invitación" title={`Amigo invisible: ${group.name}`}
            message={`Armemos el amigo invisible de ${group.name}. Entrá acá, no hace falta cuenta:`} />
          {!group.is_member && (
            <p className="mt-2 text-center"><Link href={`/unirse/${group.invite_code}`} className="text-btn inline-flex items-center">Jugar yo también</Link></p>
          )}
        </section>
      )}

      <section className="section">
        <h2 className="t-sub mb-3">{group.drawn ? 'Juegan' : 'Ya entraron'}</h2>
        {count === 0 ? <p className="muted">Todavía nadie.</p> : (
          <ul className="rows">
            {group.members.map((m, i) => (
              <li key={m.id ?? i} className="flex flex-wrap items-center">
                <span className="line" style={{ flex: '1 1 200px' }}>
                  <Face name={m.display_name} />
                  <span className="grow">{m.display_name}{!m.has_list && <span className="muted">Falta que cuente qué quiere</span>}</span>
                </span>
                {m.id && !group.drawn && <RemoveMember memberId={m.id} groupId={group.id} name={m.display_name} />}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Draw: organizer only, before the draw */}
      {group.is_owner && !group.drawn && (
        <section className="mt-8"><DrawButton groupId={group.id} canDraw={count >= 3} participants={count} /></section>
      )}
    </div>
  )
}
