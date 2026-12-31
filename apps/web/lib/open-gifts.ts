import type { Item } from 'shared'
import type { createServerSupabase } from '@/lib/supabase/server'

type Client = Awaited<ReturnType<typeof createServerSupabase>>
export type OpenableGift = { item: Item; names: string[] }

// The only place where the owner learns about claims. The database decides: it answers nothing until the day of the
// list (or the birthday, for "Mi lista") has passed. See supabase/migrations/20270101121000_open_gifts.sql.
export async function giftsToOpen(supabase: Client, listId: string, items: Item[]): Promise<OpenableGift[]> {
  const { data } = await supabase.rpc('gifts_to_open', { p_list: listId })
  const names = new Map(((data ?? []) as { item_id: string; names: string[] }[]).map(row => [row.item_id, row.names]))
  return items.filter(item => names.has(item.id)).map(item => ({ item, names: names.get(item.id)! }))
}

// A gift already opened leaves the list, for the owner and for everyone.
export const stillWanted = (item: Item) => !item.opened_at
