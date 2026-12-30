import { notFound } from 'next/navigation'
import { cache } from 'react'
import { createServerSupabase } from '@/lib/supabase/server'
import { formatDay, occasionDay } from 'shared'
import Link from 'next/link'
import type { Metadata } from 'next'
import Face from '@/components/Face'
import ListTile from '@/components/ListTile'
import TopBar from '@/components/TopBar'
import { decodeParam } from '@/lib/params'

type Props = { params: Promise<{ username: string }> }

const getProfile = cache(async (username: string) => {
  const supabase = await createServerSupabase()
  const { data } = await supabase
    .from('profiles')
    .select('id, username, display_name, bio, birthday, avatar_url, instagram')
    .eq('username', username)
    .single()
  return data
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username: rawUsername } = await params
  const username = decodeParam(rawUsername)
  const profile = await getProfile(username)
  if (!profile) notFound()
  const name = profile.display_name ?? username
  return {
    title: `Las listas de ${name} | regala.me`,
    description: `Mirá las listas de regalos de ${name} en regala.me.`,
  }
}

export default async function UserProfilePage({ params }: Props) {
  const { username: rawUsername } = await params
  const username = decodeParam(rawUsername)
  const supabase = await createServerSupabase()

  const profile = await getProfile(username)
  if (!profile) notFound()

  // Only lists with something in them: every account is born with an empty "Mi lista".
  const { data: lists } = await supabase
    .from('wishlists')
    // Every column: `paper` may not exist yet, and naming it would fail the whole query.
    .select('*, items!inner(id)')
    .eq('owner_id', profile.id)
    .eq('privacy_level', 'public')
    .order('created_at', { ascending: false })

  const name = profile.display_name ?? username
  const birthday = formatDay(profile.birthday)

  return (
    <>
      <TopBar />
      <main id="main" className="page">
        <div className="mb-9 flex items-center gap-5">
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
        {profile.bio && <p className="t-lead mb-9" style={{ maxWidth: '34em' }}>{profile.bio}</p>}

        {(lists ?? []).length === 0 ? (
          <p className="empty">{name} todavía no tiene listas para ver. Cuando haga una, aparece acá.</p>
        ) : (
          <div className="tiles">
            {(lists ?? []).map(list => (
              <ListTile key={list.id} href={`/${encodeURIComponent(username)}/${list.slug}`} list={list} note={occasionDay(list)} />
            ))}
          </div>
        )}

        <p className="mt-14 muted">¿Se viene el tuyo? <Link href="/auth?mode=signup" className="link text-ink">Hacé tu lista en regala.me</Link></p>
      </main>
    </>
  )
}
