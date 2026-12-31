import { sortGifts, type Item } from 'shared'
import { stillWanted } from '@/lib/open-gifts'
import type { createServerSupabase } from '@/lib/supabase/server'

type Client = Awaited<ReturnType<typeof createServerSupabase>>
// People looking for others to share a gift with, and how many they want to be (null: no limit).
export type Group = { names: string[]; size: number | null }
type States = {
  taken: string[]
  // Item id → who is looking for someone to share it with.
  groups: Record<string, Group>
  // False until supabase/migrations/20261231120000_hidden_claims_shared_gifts.sql is applied.
  canShare: boolean
}

// Through an RPC: nobody can read claims rows. It says which gifts are taken, never by whom,
// and who is looking for company. It returns nothing for the owner's own gifts.
async function getStates(supabase: Client, itemIds: string[]): Promise<States> {
  const states: States = { taken: [], groups: {}, canShare: true }
  if (itemIds.length === 0) return states

  const { data, error } = await supabase.rpc('gift_states', { p_item_ids: itemIds })
  if (error) {
    const { data: old } = await supabase.rpc('gifter_claimed_items', { p_item_ids: itemIds })
    const rows = (old ?? []) as { item_id: string; is_group_gift: boolean }[]
    return { taken: rows.filter(r => !r.is_group_gift).map(r => r.item_id), groups: {}, canShare: false }
  }
  for (const row of data as { item_id: string; taken: boolean; names: string[]; size: number | null }[]) {
    if (row.taken) states.taken.push(row.item_id)
    else if (row.names.length > 0) states.groups[row.item_id] = { names: row.names, size: row.size }
  }
  return states
}

export async function getTakenIds(supabase: Client, itemIds: string[]): Promise<Set<string>> {
  return new Set((await getStates(supabase, itemIds)).taken)
}

export type Gifts = States & { items: Item[] }

// A list's gifts as a gifter sees them.
export async function getGifts(supabase: Client, listId: string): Promise<Gifts> {
  const { data } = await supabase.from('items').select('*').eq('wishlist_id', listId)
  const items = sortGifts(((data ?? []) as Item[]).filter(stillWanted))
  return { items, ...(await getStates(supabase, items.map(i => i.id))) }
}

// Goes in link previews, which the owner also sees: it doesn't say how many are taken.
export function giftsSummary({ items }: Gifts): string {
  if (items.length === 0) return 'todavía no tiene regalos cargados.'
  return `${items.length} ${items.length === 1 ? 'regalo' : 'regalos'}. Elegí el tuyo, no hace falta crear cuenta.`
}
