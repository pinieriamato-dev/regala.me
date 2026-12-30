import { createServerSupabase } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { occasionDay } from 'shared'
import Face from '@/components/Face'
import ListTile from '@/components/ListTile'
import { sendFriendRequest, acceptFriendRequest, removeFriendship } from './actions'

type Person = { id: string; username: string; display_name: string | null; avatar_url: string | null }
type Friendship = { id: string; requester_id: string; addressee_id: string; status: 'pending' | 'accepted' }
type FriendList = {
  id: string
  title: string
  slug: string
  occasion: string | null
  occasion_date: string | null
  paper?: string | null
  owner_id: string
  owner: { username: string; display_name: string | null } | null
}

// Only letters, digits, spaces and . _ + - reach the search filter, so the PostgREST `or` string stays intact.
function cleanQuery(raw: string | undefined): string {
  return (raw ?? '').replace(/[^\p{L}\p{N} ._+-]/gu, '').trim().slice(0, 40)
}

function nameOf(p: { username: string; display_name: string | null }) {
  return p.display_name ?? p.username
}

export default async function AmigosPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: rawQ } = await searchParams
  const q = cleanQuery(rawQ)

  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: friendshipData } = await supabase
    .from('friendships')
    .select('id, requester_id, addressee_id, status')
  const friendships = (friendshipData ?? []) as Friendship[]

  const otherId = (f: Friendship) => (f.requester_id === user.id ? f.addressee_id : f.requester_id)
  const accepted = friendships.filter(f => f.status === 'accepted')
  const incoming = friendships.filter(f => f.status === 'pending' && f.addressee_id === user.id)
  const outgoing = friendships.filter(f => f.status === 'pending' && f.requester_id === user.id)
  const friendIds = accepted.map(otherId)
  const knownIds = new Set(friendships.map(otherId))

  const peopleIds = [...new Set([...incoming, ...outgoing, ...accepted].map(otherId))]
  const { data: peopleData } = peopleIds.length
    ? await supabase.from('profiles').select('id, username, display_name, avatar_url').in('id', peopleIds)
    : { data: [] }
  const people = new Map(((peopleData ?? []) as Person[]).map(p => [p.id, p]))

  const { data: searchData } = q.length >= 2
    ? await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
        .neq('id', user.id)
        .limit(20)
    : { data: [] }
  const results = ((searchData ?? []) as Person[]).filter(p => !knownIds.has(p.id))

  // Friends' public lists. Link-only and private lists stay out, as they are on the profile page.
  const { data: feedData } = friendIds.length
    ? await supabase
        .from('wishlists')
        // Every column: `paper` may not exist yet, and naming it would fail the whole query.
        .select('*, owner:profiles!owner_id(username, display_name)')
        .in('owner_id', friendIds)
        .in('privacy_level', ['public', 'friends'])
        .order('created_at', { ascending: false })
        .limit(50)
    : { data: [] }
  const feed = (feedData ?? []) as unknown as FriendList[]

  const personLine = (p: Person, actions: React.ReactNode, linked = false, note = `@${p.username}`) => {
    const who = (
      <>
        <Face name={nameOf(p)} src={p.avatar_url} />
        <span className="grow">{nameOf(p)}<span className="muted">{note}</span></span>
      </>
    )
    return (
      <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 pb-1">
        {linked ? <Link href={`/${encodeURIComponent(p.username)}`} className="line flex-1">{who}</Link> : <span className="line flex-1" style={{ minWidth: 200 }}>{who}</span>}
        <span className="flex gap-3">{actions}</span>
      </li>
    )
  }

  return (
    <div>
      <h1 className="t-title mb-7">Amigos</h1>

      {incoming.length > 0 && (
        <section className="mb-12" style={{ maxWidth: 720 }}>
          <h2 className="t-sub mb-3">Quieren ser tus amigos</h2>
          <ul className="rows">
            {incoming.map(f => {
              const p = people.get(otherId(f))
              return p && personLine(p, (
                <>
                  <form action={acceptFriendRequest.bind(null, f.id)}><button type="submit" className="btn is-small">Aceptar</button></form>
                  <form action={removeFriendship.bind(null, f.id)}><button type="submit" className="text-btn">No, gracias</button></form>
                </>
              ))
            })}
          </ul>
        </section>
      )}

      {feed.length > 0 && (
        <section className="mb-12">
          <h2 className="t-sub mb-4">Sus listas</h2>
          <div className="tiles">
            {feed.map(list => list.owner && (
              <ListTile key={list.id} href={`/${encodeURIComponent(list.owner.username)}/${list.slug}`} list={list}
                note={[`De ${nameOf(list.owner)}`, occasionDay(list)].filter(Boolean).join('. ')} />
            ))}
          </div>
        </section>
      )}

      <section style={{ maxWidth: 720 }}>
        {friendIds.length === 0
          ? <p className="t-lead mb-5">Buscá a tu gente y vas a ver sus listas acá, sin pedirles el link.</p>
          : feed.length === 0 && <p className="mb-5 muted">Tus amigos todavía no tienen listas para ver.</p>}
        <form method="get">
          <label htmlFor="buscar" className="label">Buscar por nombre o usuario</label>
          <div className="flex gap-2">
            <input id="buscar" name="q" type="search" className="input min-w-0 flex-1" autoComplete="off" enterKeyHint="search" defaultValue={q} minLength={2} />
            <button type="submit" className="btn is-quiet">Buscar</button>
          </div>
        </form>
        {q.length >= 2 && (
          results.length === 0
            ? <p className="mt-4 muted">No encontramos a nadie nuevo con “{q}”.</p>
            : (
              <ul className="rows mt-4">
                {results.map(p => personLine(p, <form action={sendFriendRequest.bind(null, p.id)}><button type="submit" className="btn is-small">Agregar</button></form>, true))}
              </ul>
            )
        )}
      </section>

      {(accepted.length > 0 || outgoing.length > 0) && (
        <section className="section" style={{ maxWidth: 720 }}>
          <h2 className="t-sub mb-3">Tus amigos</h2>
          <ul className="rows">
            {accepted.map(f => {
              const p = people.get(otherId(f))
              return p && personLine(p, <form action={removeFriendship.bind(null, f.id)}><button type="submit" className="text-btn">Quitar</button></form>, true)
            })}
            {outgoing.map(f => {
              const p = people.get(otherId(f))
              return p && personLine(p, (
                <form action={removeFriendship.bind(null, f.id)}><button type="submit" className="text-btn">Cancelar</button></form>
              ), true, 'Falta que acepte')
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
