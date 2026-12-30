import { redirect, notFound } from 'next/navigation'
import { after } from 'next/server'
import { paperFor, sortGifts, type Item } from 'shared'
import { createServerSupabase } from '@/lib/supabase/server'
import { refreshLivePrices } from '@/lib/live-prices'
import type { Privacy } from '@/lib/privacy'
import ListEditor from './list-editor'

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ merged?: string }>
}

export default async function ListDetailPage({ params, searchParams }: Props) {
  const { id } = await params
  const { merged } = await searchParams
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: list } = await supabase
    .from('wishlists')
    // Every column: `paper` may not exist yet, and naming it would fail the whole query.
    .select('*, profiles!inner(username)')
    .eq('id', id)
    .eq('owner_id', user.id)
    .single()

  if (!list) notFound()

  const { data } = await supabase.from('items').select('*').eq('wishlist_id', id)
  const items = sortGifts((data ?? []) as Item[])

  // Surprise mode: don't even fetch claims, so no names or claimed state reach the owner's browser.
  const itemIds = items.map(i => i.id)
  const { data: claims } = list.is_surprise || itemIds.length === 0
    ? { data: [] as { item_id: string; claimer_name: string; is_group_gift: boolean | null }[] }
    : await supabase.from('claims').select('item_id, claimer_name, is_group_gift').in('item_id', itemIds)

  // Shared-gift pledges don't mark an item as claimed.
  const takenBy = Object.fromEntries(
    (claims ?? []).filter(c => !c.is_group_gift).map(c => [c.item_id, c.claimer_name])
  )
  const { username } = list.profiles as unknown as { username: string }
  const path = `/${encodeURIComponent(username)}/${list.slug}`

  // After the response is sent: nobody waits for the stores.
  after(() => refreshLivePrices(items, list.currency))

  return (
    <ListEditor
        list={{
          id: list.id,
          title: list.title,
          occasion: list.occasion,
          occasion_date: list.occasion_date,
          currency: list.currency ?? 'ARS',
          is_surprise: list.is_surprise ?? false,
          is_default: list.is_default ?? false,
          privacy: (list.privacy_level ?? 'public') as Privacy,
        }}
        items={items}
        claims={takenBy}
        paper={paperFor(list)}
        shareUrl={`${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://regala.me'}${path}`}
        publicPath={path}
        merged={merged === '1'}
      />
  )
}
