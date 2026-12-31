import { createClient } from '@supabase/supabase-js'
import type { Item } from 'shared'
import { fetchProduct } from '@/lib/product'

const STALE_AFTER_MS = 24 * 3_600_000
const MAX_PER_VIEW = 5

// Re-reads the store price of a list's linked items, at most once a day each. Call it inside after(): it never
// throws and nobody waits for it, so the refreshed price shows up on the next visit.
// It treats claimed and free items alike on purpose: on surprise lists the owner could otherwise tell from the
// dates which gifts were claimed.
// Needs SUPABASE_SERVICE_ROLE_KEY (production only); without it, or before the migration, it does nothing.
export async function refreshLivePrices(items: Item[], currency: string): Promise<void> {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) return

  const cutoff = new Date(Date.now() - STALE_AFTER_MS).toISOString()
  const isStale = (item: Item) =>
    item.live_price_checked_at !== undefined && // undefined: column not migrated yet
    /^https?:\/\//i.test(item.url ?? '') &&
    new Date(item.live_price_checked_at ?? item.created_at).toISOString() < cutoff

  // Never checked first, then the oldest check.
  const due = items.filter(isStale)
    .sort((a, b) => (a.live_price_checked_at ?? '').localeCompare(b.live_price_checked_at ?? ''))
    .slice(0, MAX_PER_VIEW)
  if (due.length === 0) return

  try {
    const admin = createClient(process.env.SUPABASE_URL!, serviceKey, { auth: { persistSession: false } })

    await Promise.all(due.map(async ({ id, url, live_price_checked_at: seen }) => {
      // Marks the item as checked before fetching. It only matches if nobody changed the mark since we read it,
      // so of several simultaneous visits just one calls the store.
      const mark = admin.from('items').update({ live_price_checked_at: new Date().toISOString() }).eq('id', id)
      const { data: locked, error } = await (seen
        ? mark.eq('live_price_checked_at', seen)
        : mark.is('live_price_checked_at', null)
      ).select('id')
      if (error) throw error
      if (locked.length === 0) return

      const result = await fetchProduct(url!)
      if (!result.ok) return
      const { price, price_trusted, currency: storeCurrency } = result.product
      if (!price || !price_trusted || (storeCurrency && storeCurrency !== currency)) return
      const { error: saveError } = await admin.from('items')
        .update({ live_price: price, live_price_at: new Date().toISOString() })
        .eq('id', id)
        .eq('url', url!) // the owner may have changed the link meanwhile
      if (saveError) throw saveError
    }))
  } catch (err) {
    console.error('Live price refresh failed', err)
  }
}
