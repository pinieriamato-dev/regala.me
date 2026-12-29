import { notFound } from 'next/navigation'
import { after } from 'next/server'
import { cache } from 'react'
import Link from 'next/link'
import { createServerSupabase } from '@/lib/supabase/server'
import { occasionEmoji } from 'shared'
import type { Item, Claim, OccasionId } from 'shared'
import GifterItems from './gifter-items'
import ClaimsRealtime from './claims-realtime'
import TopBar from '@/components/TopBar'
import { decodeParam } from '@/lib/params'
import { trackEvent } from '@/lib/analytics'
import { refreshLivePrices } from '@/lib/live-prices'
import TrackedLink from '@/components/TrackedLink'

export const revalidate = 0

// Every account starts with a list called "Mi lista", which says nothing to the person who opens the link.
function listHeading(title: string, owner: string | null) {
  return owner ? `${title} de ${owner}` : title
}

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
    .order('priority', { ascending: false })
    .order('sort_order')

  const itemList = items ?? []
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
  const heading = listHeading(list.title, list.profiles.display_name)
  // Surprise lists: the WhatsApp preview is also seen by the owner, so don't reveal how many were claimed.
  const count = list.is_surprise ? items.length : available
  const description = items.length === 0
    ? `${heading}: todavía no tiene regalos cargados.`
    : `${count} ${count === 1 ? 'regalo' : 'regalos'}${list.is_surprise ? '' : count === 1 ? ' disponible' : ' disponibles'}. Elegí el tuyo en regala.me, sin crear cuenta.`

  return {
    title: `${heading} — regala.me`,
    description,
    // link_only lists are reachable by URL but must not show up in search engines, and empty lists
    // (every account is born with one) have nothing to index.
    robots: list.privacy_level !== 'public' || items.length === 0 ? { index: false, follow: false } : undefined,
    openGraph: {
      title: `${heading} — regala.me`,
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

  const emoji = occasionEmoji(list.occasion as OccasionId)
  const currency: string = list.currency ?? 'ARS'

  // After the response is sent: nobody waits for the stores.
  after(() => refreshLivePrices(items, currency))

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <TopBar band logoSize={18}>
        <span className="rg-mono" style={{ fontSize: 10, color: 'var(--ink-muted)' }}>
          {isOwnerSurpriseView ? 'MODO SORPRESA' : list.privacy_level === 'link_only' ? 'LINK PRIVADO' : list.privacy_level === 'friends' ? 'SOLO AMIGOS' : 'LISTA PÚBLICA'}
        </span>
      </TopBar>

      <main id="main" style={{ maxWidth: 600, margin: '0 auto', padding: '28px 20px' }}>
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 10 }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 48 }}>{emoji}</span>
            <div>
              <h1 className="rg-display" style={{ fontSize: 'clamp(2rem, 7vw, 3.5rem)' }}>
                {list.title}
              </h1>
              {ownerName && (
                <p style={{ margin: '6px 0 0', fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>de {ownerName}</p>
              )}
              {list.occasion_date && (
                <div className="rg-mono" style={{ marginTop: 4, fontSize: 10, color: 'var(--ink-muted)' }}>
                  {new Date(list.occasion_date).toLocaleDateString('es-AR',
                    list.occasion === 'birthday'
                      ? { day: 'numeric', month: 'long' }
                      : { day: 'numeric', month: 'long', year: 'numeric' }
                  )}
                </div>
              )}
            </div>
          </div>

          {isOwnerSurpriseView && (
            <div className="rg-card-yellow" style={{ padding: '10px 14px', marginBottom: 14 }}>
              <span className="rg-mono" style={{ fontSize: 9 }}>
                🎁 ESTÁS VIENDO TU PROPIA LISTA EN MODO SORPRESA — NO TE MOSTRAMOS QUÉ RECLAMARON
              </span>
            </div>
          )}

        </div>

        {/* Live claimed state. Off for the owner's surprise view, same as the claim data above. */}
        <ClaimsRealtime
          enabled={!isOwnerSurpriseView}
          itemIds={items.map(i => i.id)}
          supabaseUrl={process.env.SUPABASE_URL!}
          supabaseKey={process.env.SUPABASE_PUBLISHABLE_KEY!}
        />

        {/* Items. The owner's surprise view gets no claim data at all, not just hidden UI. */}
        {items.length === 0 ? (
          <div className="rg-empty">
            <h2 className="rg-display" style={{ fontSize: 28, margin: '0 0 12px' }}>
              TODAVÍA NO HAY <span className="rg-em">REGALOS.</span>
            </h2>
            {isOwner ? (
              <>
                <p style={{ fontSize: 14, color: 'var(--ink-muted)', margin: '0 0 20px' }}>
                  Cargá el primero antes de compartirla: pegás el link y se completa solo.
                </p>
                <Link href={`/dashboard/${list.id}`} className="rg-btn rg-btn-primary">CARGAR REGALOS →</Link>
              </>
            ) : (
              <p style={{ fontSize: 14, color: 'var(--ink-muted)', margin: 0 }}>
                {ownerName ?? 'Quien armó esta lista'} todavía no cargó nada. Guardá el link y volvé en unos días.
              </p>
            )}
          </div>
        ) : <GifterItems
          items={items}
          claimedIds={isOwnerSurpriseView ? [] : claimedIds}
          currency={currency}
          ownerSurpriseView={isOwnerSurpriseView}
          raised={raised}
          sharesOpen={!list.is_surprise}
        />}

        {/* Viral footer */}
        <div style={{
          marginTop: 40, padding: '20px 22px', textAlign: 'center',
          background: 'var(--ink)', color: 'var(--paper)',
          border: '2px solid var(--ink)', boxShadow: 'var(--shadow)',
        }}>
          <div className="rg-display" style={{ fontSize: 28, lineHeight: 0.92, marginBottom: 10 }}>
            ¿QUERÉS HACER<br />
            <span style={{ color: 'var(--yellow)' }}>TU PROPIA LISTA?</span>
          </div>
          <TrackedLink
            href="/auth?mode=signup"
            listId={data.list.id}
            event="signup_from_gifter_footer"
            className="rg-btn rg-btn-yellow"
            style={{ padding: '12px 22px', fontSize: 13 }}
          >
            ARMÁ LA TUYA →
          </TrackedLink>
        </div>
      </main>
    </div>
  )
}
