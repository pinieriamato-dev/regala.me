import { NextRequest } from 'next/server'
import { z } from 'zod'
import { trackEvent, trackVisitor } from '@/lib/analytics'
import { captureError } from '@/lib/posthog'
import { parseSource, SOURCE_COOKIE } from '@/lib/signup-source'
import { createServerSupabase } from '@/lib/supabase/server'

const host = z.string().max(100).regex(/^[a-z0-9.-]+$/i)

// Only these shapes are accepted, so the endpoint can't be used to write arbitrary analytics.
const schema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('view'),
    page: z.enum(['inicio', 'ejemplo', 'ocasion', 'amigo-invisible', 'sorteo', 'lista', 'alta', 'panel', 'ideas']),
    list: z.string().uuid().optional(),
    detail: z.string().regex(/^[a-z-]{3,20}$/).optional(),
    from: z.string().max(60).optional(),
    // Site the visit came from, and ?utm_source= (ChatGPT, for one, adds it to its links).
    ref: host.optional(),
    utm: host.optional(),
  }),
  z.object({ type: z.literal('store'), list: z.string().uuid(), store: host }),
  z.object({ type: z.literal('error'), name: z.string().max(60), message: z.string().max(500) }),
])

// What only the browser knows: a page really opened (not a preview or a bot), a tap on a store link, a crash.
export async function POST(request: NextRequest) {
  const done = new Response(null, { status: 204 })
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return done

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return done
  const body = parsed.data

  if (body.type === 'error') {
    await captureError(body, { where: 'browser' })
    return done
  }
  if (body.type === 'store') {
    await trackVisitor('store_clicked', { wishlist_id: body.list, store: body.store })
    return done
  }
  if (body.page === 'panel') {
    const supabase = await createServerSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) trackEvent('dashboard_viewed', user.id)
    return done
  }

  const from = parseSource(body.from)
  const origin = { referrer: body.ref ?? null, utm_source: body.utm ?? null }
  if (body.page === 'lista') {
    if (body.list) await trackVisitor('list_viewed', { wishlist_id: body.list, ...origin })
  } else if (body.page === 'alta') {
    const source = from ?? parseSource(request.cookies.get(SOURCE_COOKIE)?.value) ?? { source: 'directo' }
    await trackVisitor('signup_viewed', { ...source, ...origin })
  } else {
    await trackVisitor('page_viewed', { page: body.page, detail: body.detail ?? null, ...origin })
  }
  if (body.page !== 'alta' || !from) return done
  const secure = request.nextUrl.protocol === 'https:' ? '; Secure' : ''
  return new Response(null, {
    status: 204,
    headers: { 'Set-Cookie': `${SOURCE_COOKIE}=${body.from}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax${secure}` },
  })
}
