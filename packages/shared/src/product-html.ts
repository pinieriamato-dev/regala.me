import { parseStorePrice } from './price'

// Reads product data out of a store page's JSON-LD and Open Graph / product meta tags. Pure, no network.

export type ProductPage = {
  title: string | null
  description: string | null
  image_url: string | null
  price: number | null
  // ISO code when the page declares it. Null means unknown, not "same as the list".
  currency: string | null
  // False when the price is a guess from loose text: fine as a suggestion the owner reviews, not to update on its own.
  price_trusted: boolean
}

const MAX_META_TAGS = 300
const MAX_TAG_LENGTH = 5000

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…',
  iexcl: '¡', iquest: '¿', deg: '°', reg: '®', trade: '™',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', Uuml: 'Ü',
}

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,6});/gi, (whole, code: string) => {
    if (code[0] !== '#') return ENTITIES[code] ?? whole
    const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : whole
  })
}

// Map of property/name/itemprop → content. The first tag wins, as browsers and crawlers do.
function readMeta(html: string): Map<string, string> {
  const meta = new Map<string, string>()
  const starts = html.matchAll(/<meta\s/gi)
  let count = 0
  for (const start of starts) {
    if (++count > MAX_META_TAGS) break
    const tag = html.slice(start.index + 5, start.index + MAX_TAG_LENGTH)
    const attribute = /\s*([a-z:_-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/iy
    const attributes: Record<string, string> = {}
    for (let m = attribute.exec(tag); m; m = attribute.exec(tag)) {
      attributes[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? ''
    }
    const key = (attributes.property ?? attributes.name ?? attributes.itemprop)?.toLowerCase()
    const content = decodeEntities(attributes.content ?? '').trim()
    if (key && content && !meta.has(key)) meta.set(key, content)
  }
  return meta
}

type Json = Record<string, unknown>
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : value == null ? [] : [value])
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value)

function findProducts(node: unknown, depth = 0): Json[] {
  if (depth > 4) return []
  if (Array.isArray(node)) return node.flatMap(n => findProducts(n, depth + 1))
  if (!isObject(node)) return []
  const isProduct = asArray(node['@type']).some(t => /^(https?:\/\/schema\.org\/)?(Product|ProductGroup)$/i.test(String(t)))
  if (isProduct) return [node]
  return [...findProducts(node['@graph'], depth + 1), ...findProducts(node.mainEntity, depth + 1)]
}

function offerPrice(offers: unknown): { price: number; currency: string | null } | null {
  for (const offer of asArray(offers)) {
    if (!isObject(offer)) continue
    const spec = asArray(offer.priceSpecification).find(isObject)
    const price = parseStorePrice(offer.price) ?? parseStorePrice(offer.lowPrice) ?? parseStorePrice(spec?.price)
    if (price) {
      const currency = offer.priceCurrency ?? spec?.priceCurrency
      return { price, currency: typeof currency === 'string' ? currency.toUpperCase() : null }
    }
  }
  return null
}

type LdProduct = { name: string | null; image: string | null; offer: { price: number; currency: string | null } | null }

function readJsonLd(html: string): LdProduct | null {
  let first: LdProduct | null = null
  for (const script of html.matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown
    try { data = JSON.parse(script[1]) } catch { continue }
    for (const product of findProducts(data)) {
      const variants = asArray(product.hasVariant).filter(isObject)
      const offer = [product, ...variants].map(p => offerPrice(p.offers)).find(Boolean) ?? null
      const image = asArray(product.image)[0]
      const found: LdProduct = {
        name: typeof product.name === 'string' ? decodeEntities(product.name).trim() || null : null,
        image: typeof image === 'string' ? image : isObject(image) && typeof image.url === 'string' ? image.url : null,
        offer,
      }
      if (offer) return found
      first ??= found
    }
  }
  return first
}

function cleanTitle(title: string | null, siteName: string): string | null {
  if (!title) return null
  // Strip " | Site Name" or " - Site Name" suffixes (common on Mercado Libre, Amazon, etc.)
  const escaped = siteName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const cleaned = title.replace(new RegExp(`\\s*[|\\-–]\\s*${escaped}\\s*$`, 'i'), '').trim()
  // A title that is just the site name is a bot-detection page. Compared without spaces to catch
  // "Mercado Libre" vs "mercadolibre" (derived from the hostname).
  const squash = (s: string) => s.toLowerCase().replace(/\s+/g, '')
  return !cleaned || squash(cleaned) === squash(siteName) ? null : cleaned
}

function absoluteImage(src: string | null, pageUrl: string): string | null {
  if (!src) return null
  try {
    return secureUrl(new URL(src, pageUrl).toString())
  } catch {
    return null
  }
}

// http:// images are blocked or warned about on an https page, and every store we link to also serves https.
export function secureUrl(url: string): string {
  return url.replace(/^http:\/\//i, 'https://')
}

export function parseProductPage(html: string, pageUrl: string): ProductPage {
  const meta = readMeta(html)
  const get = (...keys: string[]) => keys.map(k => meta.get(k)).find(Boolean) ?? null

  const siteName = get('og:site_name') ?? new URL(pageUrl).hostname.replace(/^www\./, '').split('.')[0]
  const tagTitle = html.match(/<title[^>]*>([^<]+)<\/title>/i)
  const title = get('og:title', 'title') ?? (tagTitle ? decodeEntities(tagTitle[1]).trim() : null)

  const ld = readJsonLd(html)
  const metaPrice = parseStorePrice(get('product:sale_price:amount', 'product:price:amount', 'og:price:amount', 'price'))
  const metaCurrency = get('product:price:currency', 'og:price:currency', 'pricecurrency')?.toUpperCase() ?? null
  const loose = html.match(/"price"\s*:\s*"?(\d+(?:[.,]\d+)?)/i)
  // The meta tag goes first: Jumbo's JSON-LD carries the 2x1 price, half of what a single unit costs.
  const trusted = metaPrice ?? ld?.offer?.price ?? null

  return {
    // The JSON-LD name is the product alone; og:title often drags the store's slogan along.
    title: ld?.name ?? cleanTitle(title, siteName),
    description: get('og:description', 'description'),
    image_url: absoluteImage(get('og:image:secure_url', 'og:image') ?? ld?.image ?? null, pageUrl),
    price: trusted ?? (loose ? parseStorePrice(loose[1]) : null),
    currency: (metaPrice ? metaCurrency : null) ?? ld?.offer?.currency ?? metaCurrency,
    price_trusted: trusted != null,
  }
}
