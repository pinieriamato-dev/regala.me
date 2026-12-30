import { notFound } from 'next/navigation'
import { cache } from 'react'
import Link from 'next/link'
import { occasionDay, paperFor, publicTitle } from 'shared'
import AppBar from '@/components/AppBar'
import TrackedLink from '@/components/TrackedLink'
import { getGifts, giftsSummary } from '@/lib/gifts'
import { decodeParam } from '@/lib/params'
import { listPath, profilePath, SITE_URL } from '@/lib/site'
import { createServerSupabase } from '@/lib/supabase/server'
import GiftList from '../gift-list'

export const revalidate = 0

type Props = { params: Promise<{ username: string; slug: string }> }

const getListData = cache(async (username: string, slug: string) => {
  const supabase = await createServerSupabase()

  const { data: list } = await supabase
    .from('wishlists')
    .select('*, profiles!inner(username, display_name)')
    .eq('slug', slug)
    .eq('profiles.username', username)
    .in('privacy_level', ['public', 'link_only', 'friends'])
    .single()

  return list ? { list, gifts: await getGifts(supabase, list.id) } : null
})

export async function generateMetadata({ params }: Props) {
  const { username: rawUsername, slug } = await params
  const username = decodeParam(rawUsername)
  const data = await getListData(username, slug)
  if (!data) notFound()

  const { list, gifts } = data
  const named = publicTitle(list.title, list.profiles.display_name)
  const heading = named.showsOwner || !list.profiles.display_name ? named.title : `${named.title}, de ${list.profiles.display_name}`
  const description = `${heading}: ${giftsSummary(gifts)}`

  return {
    title: `${heading} | regala.me`,
    description,
    alternates: { canonical: `${SITE_URL}${listPath(username, list)}` },
    // link_only lists are reachable by URL but must not show up in search engines, and empty lists
    // (every account is born with one) have nothing to index.
    robots: list.privacy_level !== 'public' || gifts.items.length === 0 ? { index: false, follow: false } : undefined,
    openGraph: {
      title: `${heading} | regala.me`,
      description,
      siteName: 'regala.me',
    },
  }
}

export default async function GifterPage({ params }: Props) {
  const { username: rawUsername, slug } = await params
  const username = decodeParam(rawUsername)

  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()

  const data = await getListData(username, slug)
  if (!data) notFound()

  const { list, gifts } = data
  const isOwner = user?.id === list.owner_id
  const ownerName: string | null = list.profiles.display_name
  const { title, showsOwner } = publicTitle(list.title, ownerName)
  const day = occasionDay(list)
  const intro = [
    showsOwner || !ownerName ? null : `De ${ownerName}.`,
    day ? `${day}.` : null,
    gifts.items.length > 0 ? 'Elegí un regalo y queda envuelto, así nadie lo repite.' : null,
  ].filter(Boolean).join(' ')
  const editPath = list.is_default ? '/dashboard' : `/dashboard/${list.id}`

  return (
    <>
      {user && <AppBar userId={user.id} />}
      <div className={`cover paper p-${paperFor(list)}`} />
      <main id="main" className="page" style={{ paddingTop: 24 }}>
        {isOwner && (
          <p className="notice mb-6">
            Así ven tu lista. Qué te regalan no te lo mostramos. <Link href={editPath} className="link">Volver a editarla</Link>
          </p>
        )}
        <h1 className="t-title">{title}</h1>
        {intro && <p className="t-lead mt-3 mb-7">{intro}</p>}

        {gifts.items.length > 0 ? (
          <GiftList list={list} gifts={gifts} ownerName={ownerName} isOwner={isOwner} />
        ) : (
          <div className="empty mt-6">
            {isOwner ? (
              <>
                <p className="mb-5">Todavía no hay regalos. Cargá el primero antes de pasar el link.</p>
                <Link href={editPath} className="btn">Cargar un regalo</Link>
              </>
            ) : (
              <p>{ownerName ?? 'Quien armó esta lista'} todavía no cargó regalos. Guardá el link y volvé en unos días.</p>
            )}
          </div>
        )}

        {!isOwner && (
          <p className="mt-14 muted">
            <Link href={profilePath(username)} className="link text-ink">Qué más quiere {ownerName ?? username}</Link>
          </p>
        )}
        {!user && (
          <p className="mt-4 muted">
            ¿Se viene el tuyo?{' '}
            <TrackedLink href="/auth?mode=signup" listId={list.id} event="signup_from_gifter_footer" className="link text-ink">
              Hacé tu lista en regala.me
            </TrackedLink>
          </p>
        )}
      </main>
    </>
  )
}
