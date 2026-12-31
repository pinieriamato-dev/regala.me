import type { MetadataRoute } from 'next'
import { createServerSupabase } from '@/lib/supabase/server'
import { CANONICAL_URL, listPath } from '@/lib/site'
import { OCCASION_PAGES } from '@/lib/occasion-pages'

// Only addresses: Google ignores priority and changeFrequency, and a lastModified that isn't true is worse than none.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createServerSupabase()

  // items!inner leaves out empty lists: every account is born with one and they have nothing to index.
  const { data: lists } = await supabase
    .from('wishlists')
    .select('slug, is_default, privacy_level, profiles!inner(username), items!inner(id)')
    .eq('privacy_level', 'public')
    .order('created_at', { ascending: false })
    .limit(1, { referencedTable: 'items' })
    .limit(1000)

  return [
    '/',
    '/ideas',
    '/amigo-invisible',
    ...Object.keys(OCCASION_PAGES).map(occasion => `/regalos-para/${occasion}`),
    '/ejemplo',
    '/privacidad',
    ...(lists ?? []).map(list => listPath((list.profiles as unknown as { username: string }).username, list)),
  ].map(path => ({ url: `${CANONICAL_URL}${path}` }))
}
