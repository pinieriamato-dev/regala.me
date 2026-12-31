import { createServerSupabase } from '@/lib/supabase/server'
import { decodeParam } from '@/lib/params'
import { paperFor, publicTitle } from 'shared'
import { listPreview } from '@/lib/list-preview'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

type Props = { params: Promise<{ username: string; slug: string }> }

export default async function OGImage({ params }: Props) {
  const { username: rawUsername, slug } = await params
  const username = decodeParam(rawUsername)
  const supabase = await createServerSupabase()

  const { data: list } = await supabase
    .from('wishlists')
    .select('*, profiles!inner(username, display_name)')
    .eq('slug', slug)
    .eq('profiles.username', username)
    .in('privacy_level', ['public', 'link_only'])
    .single()

  const { count } = list
    ? await supabase.from('items').select('id', { count: 'exact', head: true }).eq('wishlist_id', list.id)
    : { count: 0 }

  const owner = (list?.profiles as { display_name?: string } | null)?.display_name ?? null
  const named = publicTitle(list?.title ?? 'Lista de regalos', owner)
  const title = named.showsOwner || !owner ? named.title : `${named.title}, de ${owner}`
  return listPreview({ title, paper: paperFor(list ?? {}), count })
}
