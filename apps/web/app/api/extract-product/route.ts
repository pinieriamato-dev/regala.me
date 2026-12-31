import { NextRequest } from 'next/server'
import { createServerSupabase } from '@/lib/supabase/server'
import { trackEvent } from '@/lib/analytics'
import { fetchProduct } from '@/lib/product'

// Which stores work and which don't. Only the domain: the full link says what someone wants.
function storeHost(url: string): string | null {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return null }
}

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 })

  const rawUrl = request.nextUrl.searchParams.get('url')
  if (!rawUrl) return Response.json({ error: 'URL requerida' }, { status: 400 })

  const result = await fetchProduct(rawUrl)
  const store = storeHost(rawUrl)
  if (!result.ok) {
    trackEvent('link_failed', user.id, { store, status: result.status })
    return Response.json({ error: result.error }, { status: result.status })
  }

  trackEvent('link_extracted', user.id, {
    source: result.source,
    store,
    has_price: result.product.price !== null,
    has_image: !!result.product.image_url,
  })
  return Response.json({ ...result.product, url: rawUrl })
}
