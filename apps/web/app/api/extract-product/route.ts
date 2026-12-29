import { NextRequest } from 'next/server'
import { createServerSupabase } from '@/lib/supabase/server'
import { trackEvent } from '@/lib/analytics'
import { fetchProduct } from '@/lib/product'

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 })

  const rawUrl = request.nextUrl.searchParams.get('url')
  if (!rawUrl) return Response.json({ error: 'URL requerida' }, { status: 400 })

  const result = await fetchProduct(rawUrl)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })

  trackEvent('link_extracted', user.id, { source: result.source })
  return Response.json({ ...result.product, url: rawUrl })
}
