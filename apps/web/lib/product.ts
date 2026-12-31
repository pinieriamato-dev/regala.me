import dns from 'node:dns/promises'
import { Agent, fetch as undiciFetch } from 'undici'
import { parseProductPage, secureUrl, type ProductPage } from 'shared'

// Reads a product (title, price, image) from a store link. Used by /api/extract-product when the owner
// pastes a link, and by lib/live-prices.ts to keep prices current. Every request goes through the SSRF guard.

export type ProductResult =
  | { ok: true; product: ProductPage; source: 'mercadolibre' | 'generic' }
  | { ok: false; status: number; error: string }

// Private/loopback/link-local ranges — checked after DNS resolution to defeat DNS-rebinding
// and redirect-based SSRF bypasses
// 0/8, loopback, RFC1918, link-local, CGNAT (100.64/10), benchmarking (198.18/15), multicast and reserved (224/4+)
const PRIVATE_IPV4 = /^(0\.|127\.|10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[0-1])\.|169\.254\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|198\.(1[89])\.|(22[4-9]|23\d|24\d|25[0-5])\.)/
const PRIVATE_IPV6 = /^(::$|::1$|fc|fd|fe[89ab]|ff)/i // fe80::/10 is the whole link-local range

function unmapIPv4(address: string): string {
  const dotted = address.replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, '')
  const hex = dotted.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i)
  if (!hex) return dotted
  const high = parseInt(hex[1], 16)
  const low = parseInt(hex[2], 16)
  return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`
}

function isPrivateAddress(address: string): boolean {
  // IPv4-mapped IPv6 (::ffff:10.0.0.1 or hex ::ffff:a00:1) must be checked as the IPv4 it wraps
  const unmapped = unmapIPv4(address)
  return PRIVATE_IPV4.test(unmapped) || PRIVATE_IPV6.test(unmapped)
}

// Resolves the hostname once and returns the address to connect to, or null when any
// resolved address is private (or DNS fails). The fetch is pinned to this address below,
// so a second DNS answer cannot swap in an internal IP between the check and the connect.
async function resolvePublicAddress(hostname: string): Promise<string | null> {
  try {
    const records = await dns.lookup(hostname, { all: true })
    if (records.length === 0 || records.some(r => isPrivateAddress(r.address))) return null
    return records[0].address
  } catch {
    return null // DNS failure → block
  }
}

// Fetch that connects to the pre-validated address instead of letting DNS resolve again.
// TLS still uses the original hostname (SNI and certificate check), only the IP is pinned.
// The body is read here, before the dispatcher goes away: closing it first waits for a body nobody is
// reading, so any page bigger than the socket buffer (nearly every store) hung until the timeout.
async function fetchPinned(url: URL, address: string, init: { headers: Record<string, string>; signal: AbortSignal }) {
  const family = address.includes(':') ? 6 : 4
  const dispatcher = new Agent({
    connect: {
      lookup: (_hostname, options, callback) => {
        if (options.all) callback(null, [{ address, family }])
        else callback(null, address, family)
      },
    },
  })
  try {
    const res = await undiciFetch(url.toString(), { ...init, redirect: 'manual', dispatcher }) as unknown as Response
    return {
      status: res.status,
      location: res.headers.get('location'),
      html: res.ok ? await readHtml(res) : '',
    }
  } finally {
    await dispatcher.destroy()
  }
}

const FETCH_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  Accept: 'text/html,application/xhtml+xml',
  'Accept-Language': 'es-AR,es;q=0.9,en;q=0.8',
}

// Big VTEX / Tiendanube pages put their JSON-LD past the first 200 KB.
const MAX_HTML_BYTES = 1_000_000

async function readHtml(res: Response): Promise<string> {
  const reader = res.body?.getReader()
  if (!reader) return ''
  const decoder = new TextDecoder()
  let html = ''
  let bytes = 0
  while (bytes < MAX_HTML_BYTES) {
    const { done, value } = await reader.read()
    if (done) break
    html += decoder.decode(value, { stream: true })
    bytes += value.byteLength
  }
  reader.cancel().catch(() => {})
  return html
}

// MercadoLibre APIs.
// Supports all ML country codes: MLA (AR), MLB (BR), MLM (MX), MLC (CL), MCO (CO), MLU (UY), etc.
const ML_HOSTNAME_RE  = /mercadolibre\.|mercadopago\.|mercadoshops\./i
const ML_ITEM_ID_RE   = /\b(ML[A-Z]-?\d+|MCO\d+)\b/i
const ML_CATALOG_PATH = /\/p\//i

type MLResult = { title: string | null; price: number | null; currency: string | null; image_url: string | null }

// Module-level token cache — survives across requests on warm serverless instances.
let mlTokenCache: { token: string; expiresAt: number } | null = null

async function getMLToken(): Promise<string | null> {
  const now = Date.now()
  if (mlTokenCache && mlTokenCache.expiresAt > now + 60_000) return mlTokenCache.token
  const clientId     = process.env.ML_CLIENT_ID
  const clientSecret = process.env.ML_CLIENT_SECRET
  if (!clientId || !clientSecret) return null
  try {
    const res = await fetch('https://api.mercadolibre.com/oauth/token', {
      method:  'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body:    new URLSearchParams({ grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret }),
      signal:  AbortSignal.timeout(5000),
    })
    if (!res.ok) return null
    const data = await res.json()
    if (!data?.access_token) return null
    mlTokenCache = { token: data.access_token, expiresAt: now + (data.expires_in ?? 21600) * 1000 }
    return mlTokenCache.token
  } catch {
    return null
  }
}

function titleFromSlug(slug: string): string | null {
  return slug.split('-').filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') || null
}

// The items API rejects anonymous calls (403 PolicyAgent), so it needs the same
// client-credentials token as the products API. Falls back to a slug-derived title.
async function fetchMercadoLibreItem(itemId: string, pathname: string): Promise<MLResult | null> {
  const normalizedId = itemId.replace('-', '')
  const token = await getMLToken()
  if (token) {
    const item = await fetchMercadoLibreItemApi(normalizedId, token)
    if (item) return item
  }
  // Listing paths look like /MLA-123456-titulo-del-producto-_JM
  const m = pathname.match(/^\/[A-Z]{3}-?\d+-(.+?)(?:-?_JM)?$/i)
  const title = m ? titleFromSlug(m[1]) : null
  return title ? { title, price: null, currency: null, image_url: null } : null
}

async function fetchMercadoLibreItemApi(itemId: string, token: string): Promise<MLResult | null> {
  try {
    const res = await fetch(`https://api.mercadolibre.com/items/${itemId}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(6000),
    })
    if (!res.ok) return null
    const data = await res.json()
    if (!data?.title) return null
    return {
      title:     data.title ?? null,
      price:     typeof data.price === 'number' ? data.price : null,
      currency:  data.currency_id ?? null,
      image_url: data.pictures?.[0]?.secure_url ?? data.pictures?.[0]?.url ?? null,
    }
  } catch {
    return null
  }
}

// Catalog pages (/p/MLAXXX) are geo-blocked from Vercel IPs and the products API needs OAuth.
// With ML_CLIENT_ID + ML_CLIENT_SECRET env vars set, we get a client credentials token
// and call /products/{id} (title + image) + /products/{id}/items?limit=1 (price).
// Falls back to slug-derived title if credentials are absent or the API fails.
async function fetchMercadoLibreProduct(productId: string, pathname: string): Promise<MLResult | null> {
  const token = await getMLToken()
  if (token) {
    try {
      const headers = { Accept: 'application/json', Authorization: `Bearer ${token}` }
      const res = await fetch(`https://api.mercadolibre.com/products/${productId}`, {
        headers, signal: AbortSignal.timeout(6000),
      })
      if (res.ok) {
        const data = await res.json()
        if (data?.name) {
          const image_url: string | null = data.pictures?.[0]?.url ?? null
          let price: number | null = null
          let currency: string | null = null
          try {
            const ir = await fetch(`https://api.mercadolibre.com/products/${productId}/items?limit=1`, {
              headers, signal: AbortSignal.timeout(4000),
            })
            if (ir.ok) {
              const id = await ir.json()
              const first = id?.results?.[0]
              if (typeof first?.price === 'number') {
                price = first.price
                currency = first.currency_id ?? null
              }
            }
          } catch { /* price stays null */ }
          return { title: data.name as string, price, currency, image_url }
        }
      }
    } catch { /* fall through to slug */ }
  }
  // No credentials or API failed — extract title from URL slug, price/image will be null.
  const m = pathname.match(/\/([^/]+)\/p\//i)
  if (!m) return null
  const title = titleFromSlug(m[1])
  return title ? { title, price: null, currency: null, image_url: null } : null
}

const fail = (status: number, error: string): ProductResult => ({ ok: false, status, error })
const INVALID = 'URL inválida'
const UNREACHABLE = 'No se pudo acceder al producto'

const fromMercadoLibre = (ml: MLResult | null): ProductResult => ({
  ok: true,
  source: 'mercadolibre',
  product: {
    title: ml?.title ?? null,
    description: null,
    image_url: ml?.image_url ? secureUrl(ml.image_url) : null,
    price: ml?.price ?? null,
    currency: ml?.currency ?? null,
    price_trusted: ml?.price != null,
  },
})

export async function fetchProduct(rawUrl: string): Promise<ProductResult> {
  let targetUrl: URL
  try {
    targetUrl = new URL(rawUrl)
  } catch {
    return fail(400, INVALID)
  }
  if (!['http:', 'https:'].includes(targetUrl.protocol)) return fail(400, INVALID)

  // DNS-resolve before fetching — blocks SSRF even when attacker controls DNS
  const pinnedAddress = await resolvePublicAddress(targetUrl.hostname)
  if (!pinnedAddress) return fail(400, INVALID)

  try {
    // Fast path: MercadoLibre.
    // Regular listing (/MLA123) → items API (OAuth): full title, price, image.
    // Catalog page (/p/MLA123) → HTML is geo-blocked from Vercel, products API needs OAuth.
    //   Extract title from URL slug; skip the futile HTML scrape.
    if (ML_HOSTNAME_RE.test(targetUrl.hostname)) {
      const mlMatch = targetUrl.href.match(ML_ITEM_ID_RE)
      if (mlMatch) {
        if (ML_CATALOG_PATH.test(targetUrl.pathname)) {
          return fromMercadoLibre(await fetchMercadoLibreProduct(mlMatch[1], targetUrl.pathname))
        }
        const mlData = await fetchMercadoLibreItem(mlMatch[1], targetUrl.pathname)
        if (mlData?.title) return fromMercadoLibre(mlData)
      }
    }

    // Follow up to 3 redirect hops, re-validating each destination via DNS to prevent
    // redirect-chain SSRF (e.g. public host → 302 → 169.254.169.254).
    // Mercado Libre and similar e-commerce sites often require 2+ hops to reach the product page.
    let currentUrl = targetUrl
    let currentAddress = pinnedAddress
    const MAX_HOPS = 3

    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      const res = await fetchPinned(currentUrl, currentAddress, {
        headers: FETCH_HEADERS,
        signal: AbortSignal.timeout(8000),
      })

      if (res.status >= 300 && res.status < 400) {
        const { location } = res
        if (hop === MAX_HOPS || !location) return fail(422, UNREACHABLE)

        let redirectUrl: URL
        try {
          redirectUrl = new URL(location, currentUrl)
        } catch {
          return fail(400, INVALID)
        }
        const redirectAddress = ['http:', 'https:'].includes(redirectUrl.protocol)
          ? await resolvePublicAddress(redirectUrl.hostname)
          : null
        if (!redirectAddress) return fail(400, INVALID)

        currentUrl = redirectUrl
        currentAddress = redirectAddress
        continue
      }

      if (res.status < 200 || res.status >= 300) return fail(422, UNREACHABLE)
      return { ok: true, source: 'generic', product: parseProductPage(res.html, currentUrl.toString()) }
    }
    return fail(422, UNREACHABLE)
  } catch (err) {
    // Host only: the full link belongs to someone's list.
    console.error('Product fetch failed', targetUrl.hostname, err instanceof Error ? err.message : err)
    return fail(500, 'No se pudo extraer el producto')
  }
}
