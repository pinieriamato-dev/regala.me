import { notFound } from 'next/navigation'
import { cache } from 'react'
import Link from 'next/link'
import type { Metadata } from 'next'
import { formatDay, occasionDay, paperFor } from 'shared'
import AppBar from '@/components/AppBar'
import Face from '@/components/Face'
import FriendButton from '@/components/FriendButton'
import ListTile from '@/components/ListTile'
import { friendshipWith } from '@/lib/friends'
import { getGifts, giftsSummary } from '@/lib/gifts'
import { interestNames, parseInterests } from '@/lib/ideas'
import { decodeParam } from '@/lib/params'
import { CANONICAL_URL, openGraph, profilePath } from '@/lib/site'
import { signupHref } from '@/lib/signup-source'
import { createServerSupabase } from '@/lib/supabase/server'
import GiftList from './gift-list'

export const revalidate = 0

type Props = { params: Promise<{ username: string }> }

// The person, the gifts of their "Mi lista" and the other lists this viewer can open.
const getPerson = cache(async (username: string) => {
  const supabase = await createServerSupabase()
  const { data: profile } = await supabase
    .from('profiles')
    // Every column: `interests` may not exist yet.
    .select('*')
    .eq('username', username)
    .single()
  if (!profile) return null

  const { data } = await supabase
    .from('wishlists')
    // Every column: `paper` may not exist yet, and naming it would fail the whole query.
    .select('*, items!inner(id)')
    .eq('owner_id', profile.id)
    // RLS only returns `friends` lists to accepted friends (and to the owner).
    .in('privacy_level', ['public', 'friends'])
    .order('created_at', { ascending: false })
  const lists = data ?? []
  const main = lists.find(l => l.is_default) ?? null

  return {
    profile,
    main,
    gifts: main ? await getGifts(supabase, main.id) : null,
    others: lists.filter(l => !l.is_default),
  }
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const username = decodeParam((await params).username)
  const person = await getPerson(username)
  if (!person) notFound()
  const name = person.profile.display_name ?? username
  const title = `La lista de ${name} | regala.me`
  const description = person.main && person.gifts
    ? `La lista de ${name}: ${giftsSummary(person.gifts)}`
    : `Mirá qué quiere ${name} en regala.me.`
  return {
    title,
    description,
    alternates: { canonical: `${CANONICAL_URL}${profilePath(username)}` },
    robots: !person.main && person.others.length === 0 ? { index: false, follow: false } : undefined,
    openGraph: openGraph(title, description),
  }
}

export default async function PersonPage({ params }: Props) {
  const username = decodeParam((await params).username)
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()

  const person = await getPerson(username)
  if (!person) notFound()

  const { profile, main, gifts, others } = person
  const name = profile.display_name ?? username
  const birthday = formatDay(profile.birthday)
  const interests = parseInterests(profile.interests)
  const isOwner = user?.id === profile.id
  const friendship = user && !isOwner ? await friendshipWith(supabase, user.id, profile.id) : null

  return (
    <>
      {user && <AppBar userId={user.id} />}
      <div className={`cover paper p-${paperFor(main ?? {})}`} />
      <main id="main" className="page" style={{ paddingTop: 24 }}>
        {isOwner && (
          <p className="notice mb-6">
            Así te ven los demás. Qué te regalan no te lo mostramos. <Link href="/dashboard" className="link">Volver a mi lista</Link>
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
          <div className="flex items-center gap-5">
            <Face big name={name} src={profile.avatar_url} />
            <div className="min-w-0">
              <h1 className="t-title">{name}</h1>
              {(birthday || profile.instagram) && (
                <p className="mt-2 muted">
                  {birthday && `Cumple el ${birthday}. `}
                  {profile.instagram && (
                    <a href={`https://instagram.com/${profile.instagram}`} target="_blank" rel="noopener noreferrer" className="link">Instagram</a>
                  )}
                </p>
              )}
            </div>
          </div>
          {friendship && <FriendButton key={friendship.status} personId={profile.id} name={name} friendship={friendship} />}
          {!user && <Link href={signupHref('amigos', profilePath(username))} className="btn is-small is-quiet">Agregar a mis amigos</Link>}
        </div>
        {profile.bio && <p className="t-lead mt-6" style={{ maxWidth: '34em' }}>{profile.bio}</p>}

        {main && gifts && (
          <>
            <p className="t-lead mt-6 mb-7">Elegí un regalo y queda envuelto, así nadie lo repite.</p>
            <GiftList list={main} gifts={gifts} ownerName={name} isOwner={isOwner} opens={!!profile.birthday} signedIn={!!user} />
          </>
        )}

        {!isOwner && interests.length > 0 && (
          <p className="mt-10 muted">Le gusta: {interestNames(interests)}. <Link href={`/ideas?gustos=${interests.join(',')}`} className="link text-ink">Más ideas para {name}</Link></p>
        )}

        {others.length > 0 && (
          <section className="section">
            <h2 className="t-sub mb-4">{main ? 'También hizo' : 'Sus listas'}</h2>
            <div className="tiles">
              {others.map(list => (
                <ListTile key={list.id} href={`${profilePath(username)}/${list.slug}`} list={list} note={occasionDay(list)} />
              ))}
            </div>
          </section>
        )}

        {!main && others.length === 0 && (
          isOwner ? (
            <div className="empty mt-8">
              <p className="mb-5">Todavía no hay nada para mostrar: tu lista está vacía o no la puede abrir cualquiera.</p>
              <Link href="/dashboard" className="btn">Ir a mi lista</Link>
            </div>
          ) : (
            <p className="empty mt-8">
              {name} todavía no tiene regalos para mostrarte.
              {friendship?.status !== 'friends' && ' Puede que los vean solo sus amigos.'}
            </p>
          )
        )}

        {!user && <p className="mt-14 muted">¿Se viene el tuyo? <Link href={signupHref(main ? `lista.${main.id}` : 'lista')} className="link text-ink">Hacé tu lista en regala.me</Link></p>}
      </main>
    </>
  )
}
