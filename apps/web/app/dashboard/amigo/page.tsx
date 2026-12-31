import { createServerSupabase } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

type GroupRow = { id: string; name: string; drawn: boolean; is_owner: boolean }

export default async function AmigoListPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data, error } = await supabase.rpc('sa_list_my_groups')
  const groups = (data ?? []) as GroupRow[]

  return (
    <div className="mx-auto" style={{ maxWidth: 720 }}>
      <div className="head">
        <h1 className="t-title">Amigo invisible</h1>
        {groups.length > 0 && <Link href="/dashboard/amigo/new" className="btn">Armar otro sorteo</Link>}
      </div>

      {error ? (
        <p role="alert" className="error">No pudimos cargar tus sorteos. Probá de nuevo en un rato.</p>
      ) : groups.length === 0 ? (
        <div className="empty">
          <p className="t-lead mb-6">Pasás un link y cada uno entra con su lista. Cuando están todos, sorteás, y cada persona ve solo a quién le toca regalarle.</p>
          <Link href="/dashboard/amigo/new" className="btn">Armar un sorteo</Link>
        </div>
      ) : (
        <ul className="rows">
          {groups.map(group => (
            <li key={group.id}>
              <Link href={`/dashboard/amigo/${group.id}`} className="line">
                <span className="grow">{group.name}<span className="muted">{group.drawn ? 'Ya se sorteó' : group.is_owner ? 'Falta sortear' : 'Falta que lo sorteen'}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
