import type { createServerSupabase } from '@/lib/supabase/server'

type Client = Awaited<ReturnType<typeof createServerSupabase>>

export type FriendStatus = 'none' | 'sent' | 'received' | 'friends'
export type Friendship = { id: string | null; status: FriendStatus }
export type FriendshipRow = { id: string; requester_id: string; addressee_id: string; status: 'pending' | 'accepted' }

export const NOT_FRIENDS: Friendship = { id: null, status: 'none' }

export const otherSide = (row: FriendshipRow, userId: string) => (row.requester_id === userId ? row.addressee_id : row.requester_id)

export function toFriendship(row: FriendshipRow | null | undefined, userId: string): Friendship {
  if (!row) return NOT_FRIENDS
  return { id: row.id, status: row.status === 'accepted' ? 'friends' : row.requester_id === userId ? 'sent' : 'received' }
}

// RLS only returns the rows of the signed-in person.
export async function getFriendships(supabase: Client): Promise<FriendshipRow[]> {
  const { data } = await supabase.from('friendships').select('id, requester_id, addressee_id, status')
  return (data ?? []) as FriendshipRow[]
}

export async function friendshipWith(supabase: Client, userId: string, personId: string): Promise<Friendship> {
  const { data } = await supabase
    .from('friendships')
    .select('id, requester_id, addressee_id, status')
    .or(`and(requester_id.eq.${userId},addressee_id.eq.${personId}),and(requester_id.eq.${personId},addressee_id.eq.${userId})`)
    .maybeSingle()
  return toFriendship(data as FriendshipRow | null, userId)
}
