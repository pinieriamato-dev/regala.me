'use server'

import { createServerSupabase } from '@/lib/supabase/server'
import { trackEvent } from '@/lib/analytics'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// The owner copied or sent the link of their list.
export async function trackShared(listId: string) {
  if (!UUID.test(listId)) return
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  const { data: list } = await supabase.from('wishlists').select('id').eq('id', listId).eq('owner_id', user.id).maybeSingle()
  if (list) trackEvent('list_shared', user.id, { wishlist_id: listId })
}
