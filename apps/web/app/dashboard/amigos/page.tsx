import { redirect } from 'next/navigation'
import Link from 'next/link'
import { daysToBirthday, formatDay, paperFor, sortGifts, type Item } from 'shared'
import Face from '@/components/Face'
import FriendButton from '@/components/FriendButton'
import GiftPhoto from '@/components/GiftPhoto'
import Wrapped from '@/components/Wrapped'
import { getFriendships, otherSide, toFriendship } from '@/lib/friends'
import { getTakenIds } from '@/lib/gifts'
import { stillWanted } from '@/lib/open-gifts'
import { profilePath, SITE_URL } from '@/lib/site'
import { createServerSupabase } from '@/lib/supabase/server'
import PeopleSearch from './people-search'

type Person = { id: string; username: string; display_name: string | null; avatar_url: string | null; birthday: string | null }
type FriendList = { owner_id: string; is_default: boolean; paper?: string | null; occasion: string | null; items: Item[] }

const PHOTOS = 4

const nameOf = (p: Person) => p.display_name ?? p.username

function birthdayNote(birthday: string | null, days: number | null): string | null {
  if (days === null) return null
  if (days === 0) return 'Cumple hoy'
  if (days === 1) return 'Cumple mañana'
  return days <= 30 ? `Cumple en ${days} días` : `Cumple el ${formatDay(birthday)}`
}

export default async function AmigosPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const rows = await getFriendships(supabase)
  const byPerson = new Map(rows.map(r => [otherSide(r, user.id), toFriendship(r, user.id)]))
  const friendIds = [...byPerson].filter(([, f]) => f.status === 'friends').map(([id]) => id)

  const [{ data: peopleData }, { data: listData }] = await Promise.all([
    supabase.from('profiles').select('id, username, display_name, avatar_url, birthday').in('id', [user.id, ...byPerson.keys()]),
    friendIds.length
      ? supabase
          .from('wishlists')
          // Every column: `paper` may not exist yet, and naming it would fail the whole query.
          .select('*, items(*)')
          .in('owner_id', friendIds)
          // Link-only and private lists stay out, as they do on the person's page.
          .in('privacy_level', ['public', 'friends'])
          .order('is_default', { ascending: false })
          .order('created_at', { ascending: false })
      : { data: [] },
  ])
  const people = (peopleData ?? []) as Person[]
  const me = people.find(p => p.id === user.id)
  const lists = (listData ?? []) as FriendList[]
  const withStatus = (status: string) => people.filter(p => byPerson.get(p.id)?.status === status)

  // en-CA writes YYYY-MM-DD.
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' })
  const friends = withStatus('friends').map(person => {
    const gifts = lists.filter(l => l.owner_id === person.id).flatMap(l => sortGifts(l.items.filter(stillWanted)).map(item => ({ item, paper: paperFor(l) })))
    return {
      person,
      days: daysToBirthday(person.birthday, today),
      count: gifts.length,
      // Those with a photo say more at this size.
      shown: [...gifts].sort((a, b) => Number(!!b.item.image_url) - Number(!!a.item.image_url)).slice(0, PHOTOS),
    }
  }).sort((a, b) => (a.days ?? 999) - (b.days ?? 999) || nameOf(a.person).localeCompare(nameOf(b.person), 'es'))
  const taken = await getTakenIds(supabase, friends.flatMap(f => f.shown.map(g => g.item.id)))

  const requests = (title: string, list: Person[]) => list.length > 0 && (
    <section className="mb-12" style={{ maxWidth: 720 }}>
      <h2 className="t-sub mb-3">{title}</h2>
      <ul className="rows">
        {list.map(p => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 pb-1">
            <Link href={profilePath(p.username)} className="line flex-1" style={{ minWidth: 190 }}>
              <Face name={nameOf(p)} src={p.avatar_url} />
              <span className="grow">{nameOf(p)}<span className="muted">@{p.username}</span></span>
            </Link>
            <FriendButton short personId={p.id} name={nameOf(p)} friendship={byPerson.get(p.id)!} />
          </li>
        ))}
      </ul>
    </section>
  )

  return (
    <>
      <h1 className="t-title mb-7">Amigos</h1>
      {requests('Quieren ser tus amigos', withStatus('received'))}
      <PeopleSearch inviteUrl={`${SITE_URL}${profilePath(me?.username ?? '')}`} />

      {friends.length === 0 ? (
        <p className="t-lead mb-12" style={{ maxWidth: '30em' }}>Cuando alguien te acepte, vas a ver acá qué quiere y cuándo cumple.</p>
      ) : (
        <ul className="friends mb-12">
          {friends.map(({ person, days, count, shown }) => (
            <li key={person.id}>
              <Link href={profilePath(person.username)} className="friend">
                <span className="line">
                  <Face name={nameOf(person)} src={person.avatar_url} />
                  <span className="grow">
                    {nameOf(person)}
                    <span className="muted">
                      {[birthdayNote(person.birthday, days), count === 0 ? 'Todavía no cargó regalos' : `${count} ${count === 1 ? 'regalo' : 'regalos'}`].filter(Boolean).join('. ')}
                    </span>
                  </span>
                </span>
                {shown.length > 0 && (
                  <span className="friend-gifts" aria-hidden="true">
                    {shown.map(({ item, paper }) => (
                      <span key={item.id}>{taken.has(item.id) ? <Wrapped paper={paper} /> : <GiftPhoto src={item.image_url} name={item.title} />}</span>
                    ))}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {requests('Pedidos que mandaste', withStatus('sent'))}
    </>
  )
}
