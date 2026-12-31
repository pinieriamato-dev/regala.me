import { describe, it, expect } from 'vitest'
import { currentPrice, livePrice, parseProductPage, parseStorePrice, secureUrl } from '../index'

const NOW = Date.parse('2026-12-29T12:00:00Z')
const at = (days: number) => new Date(NOW - days * 86_400_000).toISOString()

describe('livePrice', () => {
  it('uses a recent store price instead of the typed one', () => {
    const item = { price: 66500, live_price: 72000, live_price_at: at(1) }
    expect(livePrice(item, NOW)).toBe(72000)
    expect(currentPrice(item, NOW)).toBe(72000)
  })

  it('falls back to the typed price when the store price is old, missing or implausible', () => {
    expect(currentPrice({ price: 66500, live_price: 72000, live_price_at: at(30) }, NOW)).toBe(66500)
    expect(currentPrice({ price: 66500 }, NOW)).toBe(66500)
    expect(currentPrice({ price: 66500, live_price: 6650, live_price_at: at(1) }, NOW)).toBe(66500)
    expect(currentPrice({ price: 100, live_price: 90000, live_price_at: at(1) }, NOW)).toBe(100)
  })

  it('covers items without a typed price', () => {
    expect(currentPrice({ price: null, live_price: 5000, live_price_at: at(1) }, NOW)).toBe(5000)
    expect(currentPrice({ price: null }, NOW)).toBeNull()
  })
})

describe('parseStorePrice', () => {
  it.each([
    ['66500.00', 66500], ['66.500,00', 66500], ['66,500.00', 66500], ['66.500', 66500], ['1.234.567', 1234567],
    ['$ 1.299,9', 1299.9], ['66,5', 66.5], ['0.999', 0.999], [66500, 66500], ['', null], ['0', null], ['consultar', null], [null, null],
  ])('%s → %s', (raw, expected) => expect(parseStorePrice(raw)).toBe(expected))
})

describe('parseProductPage', () => {
  const ld = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`

  it('reads the product inside @graph, with its currency', () => {
    const html = ld({ '@graph': [{ '@type': 'BreadcrumbList' }, { '@type': 'Product', offers: { '@type': 'AggregateOffer', lowPrice: '45.990,00', priceCurrency: 'ars' } }] })
    expect(parseProductPage(html, 'https://tienda.com/p')).toMatchObject({ price: 45990, currency: 'ARS', price_trusted: true })
  })

  it('reads the first variant with a price', () => {
    const html = ld({ '@type': 'ProductGroup', hasVariant: [{ offers: {} }, { offers: [{ priceSpecification: { price: 120, priceCurrency: 'USD' } }] }] })
    expect(parseProductPage(html, 'https://shop.com/p')).toMatchObject({ price: 120, currency: 'USD' })
  })

  it('ignores JSON-LD that is broken or not a product, and uses the meta price', () => {
    const html = '<script type="application/ld+json">{oops</script>' + ld({ '@type': 'Event', offers: { price: 5 } }) +
      '<meta property="product:price:amount" content="1500"><meta property="product:price:currency" content="ARS">'
    expect(parseProductPage(html, 'https://tienda.com/p')).toMatchObject({ price: 1500, currency: 'ARS', price_trusted: true })
  })

  it('prefers the meta price over a JSON-LD that applies a 2x1, and the JSON-LD name over a title with slogans', () => {
    const html = '<meta property="og:title" content="vino MALBEC - Jumbo | Las ofertas"><meta property="product:price:amount" content="8272">' +
      ld({ '@type': 'Product', name: 'Vino Malbec 750cc', image: ['https://cdn.com/v.jpg'], offers: { price: 4136, priceCurrency: 'ARS' } })
    expect(parseProductPage(html, 'https://www.jumbo.com.ar/p')).toMatchObject({
      title: 'Vino Malbec 750cc', price: 8272, currency: 'ARS', image_url: 'https://cdn.com/v.jpg',
    })
  })

  it('marks a price found in loose text as a guess', () => {
    expect(parseProductPage('<script>x={"price": 999}</script>', 'https://tienda.com/p')).toMatchObject({ price: 999, price_trusted: false })
  })

  it('keeps apostrophes and entities in the title, and strips the store name', () => {
    const html = `<meta content="Crema L'Or&eacute;al &amp; set | Farma" property='og:title'/><meta property="og:site_name" content="Farma">`
    expect(parseProductPage(html, 'https://farma.com/p').title).toBe("Crema L'Oréal & set")
  })

  it('treats a page titled like the store as a bot wall', () => {
    expect(parseProductPage('<title>Mercado Libre</title>', 'https://www.mercadolibre.com.ar/x').title).toBeNull()
  })

  it('returns an absolute https image', () => {
    const image = (src: string) => parseProductPage(`<meta property="og:image" content="${src}">`, 'https://tienda.com/p/1').image_url
    expect(image('http://acdn.tiendanube.com/a.jpg')).toBe('https://acdn.tiendanube.com/a.jpg')
    expect(image('//cdn.com/a.jpg')).toBe('https://cdn.com/a.jpg')
    expect(image('/a.jpg')).toBe('https://tienda.com/a.jpg')
    expect(secureUrl('https://a.com/x?u=http://b.com')).toBe('https://a.com/x?u=http://b.com')
  })
})
