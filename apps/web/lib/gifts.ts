import { sortGifts, type Claim, type Item } from 'shared'
import type { createServerSupabase } from '@/lib/supabase/server'

type Client = Awaited<ReturnType<typeof createServerSupabase>>
type ClaimRow = Pick<Claim, 'item_id' | 'is_group_gift' | 'contribution_amount'>

// Through an RPC, not a direct select: anonymous viewers can't read claims rows under RLS,
// so the claimed state would never reach the page. The RPC returns no claimer names.
async function claimRows(supabase: Client, itemIds: string[]): Promise<ClaimRow[]> {
  if (itemIds.length === 0) return []
  const { data } = await supabase.rpc('gifter_claimed_items', { p_item_ids: itemIds })
  return (data ?? []) as ClaimRow[]
}

// Shared-gift pledges are not a claim: only a whole-item claim marks the gift as taken.
const takenIds = (rows: ClaimRow[]) => [...new Set(rows.filter(c => !c.is_group_gift).map(c => c.item_id))]

export async function getTakenIds(supabase: Client, itemIds: string[]): Promise<Set<string>> {
  return new Set(takenIds(await claimRows(supabase, itemIds)))
}

export type Gifts = { items: Item[]; claimedIds: string[]; available: number; raised: Record<string, number> }

// A list's gifts as a gifter sees them.
export async function getGifts(supabase: Client, list: { id: string; is_surprise: boolean | null }): Promise<Gifts> {
  const { data } = await supabase.from('items').select('*').eq('wishlist_id', list.id)
  const items = sortGifts((data ?? []) as Item[])
  const claims = await claimRows(supabase, items.map(i => i.id))
  const claimedIds = takenIds(claims)

  // Amount pledged per item toward a shared gift. Surprise lists never show it.
  const raised: Record<string, number> = {}
  if (!list.is_surprise) {
    for (const c of claims) {
      if (c.is_group_gift) raised[c.item_id] = (raised[c.item_id] ?? 0) + Number(c.contribution_amount ?? 0)
    }
  }
  return { items, claimedIds, available: items.length - claimedIds.length, raised }
}

// Surprise lists: a preview is also seen by the owner, so it doesn't reveal how many were claimed.
export function giftsSummary({ items, available }: Gifts, surprise: boolean | null): string {
  if (items.length === 0) return 'todavía no tiene regalos cargados.'
  const count = surprise ? items.length : available
  return `${count} ${count === 1 ? 'regalo' : 'regalos'}${surprise ? '' : ' sin envolver'}. Elegí el tuyo, no hace falta crear cuenta.`
}
