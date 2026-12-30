import { after } from 'next/server'
import { paperFor, sortGifts, type Item } from 'shared'
import { refreshLivePrices } from '@/lib/live-prices'
import type { Privacy } from '@/lib/privacy'
import { listPath, SITE_URL } from '@/lib/site'
import { createServerSupabase } from '@/lib/supabase/server'
import ListEditor from './list-editor'

type OwnList = {
  id: string
  title: string
  slug: string
  occasion: string | null
  occasion_date: string | null
  currency: string | null
  is_surprise: boolean | null
  is_default: boolean | null
  privacy_level: string | null
  paper?: string | null
  profiles: unknown
}

// The owner's view of one list: "Mi lista" on /dashboard, the rest on /dashboard/[id].
// `list` has to come from a query filtered by owner, joined with profiles(username).
export default async function ListScreen({ list, merged }: { list: OwnList; merged: boolean }) {
  const supabase = await createServerSupabase()
  const { data } = await supabase.from('items').select('*').eq('wishlist_id', list.id)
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
  const path = listPath((list.profiles as { username: string }).username, list)

  // After the response is sent: nobody waits for the stores.
  after(() => refreshLivePrices(items, list.currency ?? 'ARS'))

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
      shareUrl={`${SITE_URL}${path}`}
      publicPath={path}
      merged={merged}
    />
  )
}
