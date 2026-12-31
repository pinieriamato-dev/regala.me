import { createServerSupabase } from '@/lib/supabase/server'
import { decodeParam } from '@/lib/params'
import { paperFor } from 'shared'
import { listPreview } from '@/lib/list-preview'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function PersonPreview({ params }: { params: Promise<{ username: string }> }) {
  const username = decodeParam((await params).username)
  const supabase = await createServerSupabase()
  const { data: profile } = await supabase.from('profiles').select('id, display_name').eq('username', username).maybeSingle()
  const { data: list } = profile
    ? await supabase.from('wishlists').select('*, items(id)').eq('owner_id', profile.id).eq('is_default', true).eq('privacy_level', 'public').maybeSingle()
    : { data: null }
  return listPreview({
    title: profile ? `La lista de ${profile.display_name ?? username}` : 'Lista de regalos',
    paper: paperFor(list ?? {}),
    count: list?.items?.length ?? null,
  })
}
