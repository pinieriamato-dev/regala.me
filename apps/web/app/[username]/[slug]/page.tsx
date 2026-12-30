import { notFound } from 'next/navigation'
import { after } from 'next/server'
import { cache } from 'react'
import Link from 'next/link'
import { createServerSupabase } from '@/lib/supabase/server'
import { occasionDay, paperFor, publicTitle, sortGifts } from 'shared'
import type { Item, Claim } from 'shared'
import GifterItems from './gifter-items'
import ClaimsRealtime from './claims-realtime'
import { decodeParam } from '@/lib/params'
import { trackEvent } from '@/lib/analytics'
import { refreshLivePrices } from '@/lib/live-prices'
import TrackedLink from '@/components/TrackedLink'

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

  if (!list) return null

  const { data: items } = await supabase
    .from('items').select('*').eq('wishlist_id', list.id)

  const itemList = sortGifts((items ?? []) as Item[])
  const itemIds = itemList.map((i: Item) => i.id)

  // Through an RPC, not a direct select: anonymous viewers can't read claims rows under RLS,
  // so the claimed state would never reach the page. The RPC returns no claimer names.
  const { data: claims } = itemIds.length
    ? await supabase.rpc('gifter_claimed_items', { p_item_ids: itemIds })
    : { data: [] }

  // Shared-gift pledges are not a claim: only a whole-item claim marks the gift as taken.
  const claimedIds = (claims ?? [])
    .filter((c: Pick<Claim, 'item_id' | 'is_group_gift'>) => !c.is_group_gift)
    .map((c: Pick<Claim, 'item_id'>) => c.item_id)
  const claimedSet = new Set(claimedIds)
  const available = itemList.filter((i: Item) => !claimedSet.has(i.id)).length

  // Amount pledged per item toward a shared gift. Surprise lists never show it.
  const raised: Record<string, number> = {}
  if (!list.is_surprise) {
    for (const c of (claims ?? []) as Pick<Claim, 'item_id' | 'is_group_gift' | 'contribution_amount'>[]) {
      if (c.is_group_gift) raised[c.item_id] = (raised[c.item_id] ?? 0) + Number(c.contribution_amount ?? 0)
    }
  }

  return { list, items: itemList, claimedIds, available, raised }
})

export async function generateMetadata({ params }: Props) {
  const { username: rawUsername, slug } = await params
  const username = decodeParam(rawUsername)
  const data = await getListData(username, slug)
  if (!data) notFound()

  const { list, items, available } = data
  const named = publicTitle(list.title, list.profiles.display_name)
  const heading = named.showsOwner || !list.profiles.display_name ? named.title : `${named.title}, de ${list.profiles.display_name}`
  // Surprise lists: the WhatsApp preview is also seen by the owner, so don't reveal how many were claimed.
  const count = list.is_surprise ? items.length : available
  const description = items.length === 0
    ? `${heading}: todavía no tiene regalos cargados.`
    : `${count} ${count === 1 ? 'regalo' : 'regalos'}${list.is_surprise ? '' : ' sin envolver'}. Elegí el tuyo, no hace falta crear cuenta.`

  return {
    title: `${heading} | regala.me`,
    description,
    // link_only lists are reachable by URL but must not show up in search engines, and empty lists
    // (every account is born with one) have nothing to index.
    robots: list.privacy_level !== 'public' || items.length === 0 ? { index: false, follow: false } : undefined,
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

  trackEvent('list_viewed', `list:${data.list.id}`, {
    privacy_level: data.list.privacy_level,
    is_surprise: data.list.is_surprise,
    item_count: data.items.length,
  })

  const { list, items, claimedIds, raised } = data
  const isOwner = user?.id === list.owner_id
  const ownerName: string | null = list.profiles.display_name
  const isOwnerSurpriseView = !!(list.is_surprise && isOwner)
  const currency: string = list.currency ?? 'ARS'
  const paper = paperFor(list)
  const { title, showsOwner } = publicTitle(list.title, ownerName)
  const day = occasionDay(list)
  const intro = [
    showsOwner || !ownerName ? null : `De ${ownerName}.`,
    day ? `${day}.` : null,
    items.length > 0 ? 'Elegí un regalo y queda envuelto, así nadie lo repite.' : null,
  ].filter(Boolean).join(' ')

  // After the response is sent: nobody waits for the stores.
  after(() => refreshLivePrices(items, currency))

  return (
    <>
      <div className={`cover paper p-${paper}`} />
      <main id="main" className="page" style={{ paddingTop: 24 }}>
        {isOwner && (
          <p className="notice mb-6">
            Así ven tu lista. <Link href={`/dashboard/${list.id}`} className="link">Volver a editarla</Link>
          </p>
        )}
        <h1 className="t-title">{title}</h1>
        {intro && <p className="t-lead mt-3 mb-7">{intro}</p>}

        {/* Live claimed state. Off for the owner's surprise view, same as the claim data above. */}
        <ClaimsRealtime
          enabled={!isOwnerSurpriseView}
          itemIds={items.map(i => i.id)}
          supabaseUrl={process.env.SUPABASE_URL!}
          supabaseKey={process.env.SUPABASE_PUBLISHABLE_KEY!}
        />

        {items.length === 0 ? (
          <div className="empty mt-6">
            {isOwner ? (
              <>
                <p className="mb-5">Todavía no hay regalos. Cargá el primero antes de pasar el link.</p>
                <Link href={`/dashboard/${list.id}`} className="btn">Cargar un regalo</Link>
              </>
            ) : (
              <p>{ownerName ?? 'Quien armó esta lista'} todavía no cargó regalos. Guardá el link y volvé en unos días.</p>
            )}
          </div>
        ) : (
          // The owner's surprise view gets no claim data at all, not just hidden UI.
          <GifterItems
            items={items}
            claimedIds={isOwnerSurpriseView ? [] : claimedIds}
            currency={currency}
            paper={paper}
            ownerName={ownerName ?? 'Quien armó la lista'}
            surprise={!!list.is_surprise}
            ownerView={isOwner}
            raised={raised}
            sharesOpen={!list.is_surprise}
          />
        )}

        {!isOwner && (
          <p className="mt-14 muted">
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
