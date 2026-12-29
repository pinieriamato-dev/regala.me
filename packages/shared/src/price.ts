import type { Item } from './types'

const LIVE_PRICE_MAX_AGE_MS = 10 * 86_400_000

type Priced = Pick<Item, 'price' | 'live_price' | 'live_price_at'>

// Today's store price, or null when there is none worth showing: never read, read too long ago,
// or so far from what the owner typed that it's probably another variant, a kit or a page that changed.
export function livePrice(item: Priced, now: number = Date.now()): number | null {
  const live = Number(item.live_price)
  if (!live || !(live > 0) || !item.live_price_at) return null
  if (now - new Date(item.live_price_at).getTime() > LIVE_PRICE_MAX_AGE_MS) return null
  const typed = Number(item.price)
  if (typed > 0 && (live / typed < 0.4 || live / typed > 3)) return null
  return live
}

export function currentPrice(item: Priced, now?: number): number | null {
  return livePrice(item, now) ?? (item.price ? Number(item.price) : null)
}

// Stores publish "66500.00", "66.500,00", "66,500.00" or "66.500" (thousands). Null when it isn't a positive amount.
export function parseStorePrice(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? raw : null
  if (typeof raw !== 'string') return null
  let s = raw.replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '')
  const comma = s.lastIndexOf(',')
  const dot = s.lastIndexOf('.')
  if (comma > -1 && dot > -1) {
    s = comma > dot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  } else if (comma > -1 || dot > -1) {
    const parts = s.split(comma > -1 ? ',' : '.')
    // One separator followed by exactly 3 digits, or a repeated one, groups thousands. Otherwise it's the decimal.
    const thousands = parts.length > 2 || (parts[1].length === 3 && parts[0] !== '0')
    s = parts.join(thousands ? '' : '.')
  }
  const n = Number(s)
  return s && Number.isFinite(n) && n > 0 ? n : null
}
