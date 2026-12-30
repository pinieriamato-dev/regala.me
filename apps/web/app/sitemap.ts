import type { MetadataRoute } from 'next'
import { createServerSupabase } from '@/lib/supabase/server'
import { listPath } from '@/lib/site'
import { OCCASION_PAGES } from '@/lib/occasion-pages'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createServerSupabase()

  // items!inner leaves out empty lists: every account is born with one and they have nothing to index.
  const { data: lists } = await supabase
    .from('wishlists')
    .select('slug, is_default, privacy_level, created_at, profiles!inner(username), items!inner(id)')
    .eq('privacy_level', 'public')
    .order('created_at', { ascending: false })
    .limit(1, { referencedTable: 'items' })
    .limit(1000)

  const gifterPages: MetadataRoute.Sitemap = (lists ?? []).map((list) => ({
    url: `https://regala.me${listPath((list.profiles as unknown as { username: string }).username, list)}`,
    lastModified: new Date(list.created_at),
    changeFrequency: 'daily',
    priority: 0.8,
  }))

  return [
    { url: 'https://regala.me', lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
    ...Object.keys(OCCASION_PAGES).map((occasion): MetadataRoute.Sitemap[number] => ({
      url: `https://regala.me/regalos-para/${occasion}`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    })),
    ...gifterPages,
  ]
}
