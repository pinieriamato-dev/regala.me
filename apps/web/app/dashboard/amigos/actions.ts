'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { loosePattern, matchesPerson, personQuery } from 'shared'
import { friendshipWith, getFriendships, NOT_FRIENDS, otherSide, toFriendship, type Friendship } from '@/lib/friends'
import { trackEvent } from '@/lib/analytics'
import { createServerSupabase } from '@/lib/supabase/server'

const idSchema = z.string().uuid()

export type FriendResult = { friendship: Friendship } | { error: string }
export type FoundPerson = { id: string; username: string; name: string; avatar: string | null; friendship: Friendship }

async function requireUser() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')
  return { supabase, user }
}

// The header shows pending requests on every page, so all of them refresh.
const refresh = () => revalidatePath('/', 'layout')

// Sends a friend request. Mutual: the other person accepts it from their own page.
// If they already sent us one, we accept it instead of creating a duplicate.
export async function sendFriendRequest(personId: string): Promise<FriendResult> {
  const failed = { error: 'No se pudo mandar el pedido. Probá de nuevo.' }
  const parsed = idSchema.safeParse(personId)
  if (!parsed.success) return failed
  const { supabase, user } = await requireUser()
  if (parsed.data === user.id) return failed

  const existing = await friendshipWith(supabase, user.id, parsed.data)
  if (existing.status === 'received') return acceptFriendRequest(existing.id!)
  if (existing.status === 'none') {
    const { error } = await supabase.from('friendships').insert({ requester_id: user.id, addressee_id: parsed.data })
    // 23505: both sides asked at the same moment. The row that got in is read below.
    if (error && error.code !== '23505') return failed
    trackEvent('friend_requested', user.id)
  }
  refresh()
  return { friendship: await friendshipWith(supabase, user.id, parsed.data) }
}

export async function acceptFriendRequest(friendshipId: string): Promise<FriendResult> {
  const failed = { error: 'No se pudo aceptar. Puede que haya cancelado el pedido.' }
  const parsed = idSchema.safeParse(friendshipId)
  if (!parsed.success) return failed
  const { supabase, user } = await requireUser()
  // RLS only lets the addressee update, so this is a no-op for anyone else.
  const { data, error } = await supabase.from('friendships').update({ status: 'accepted' }).eq('id', parsed.data).select('id')
  if (error || !data?.length) return failed
  trackEvent('friend_accepted', user.id)
  refresh()
  return { friendship: { id: parsed.data, status: 'friends' } }
}

// Used for declining a request, cancelling one we sent, and unfriending.
export async function removeFriendship(friendshipId: string): Promise<FriendResult> {
  const failed = { error: 'No se pudo guardar. Probá de nuevo.' }
  const parsed = idSchema.safeParse(friendshipId)
  if (!parsed.success) return failed
  const { supabase } = await requireUser()
  const { error } = await supabase.from('friendships').delete().eq('id', parsed.data)
  if (error) return failed
  refresh()
  return { friendship: NOT_FRIENDS }
}

// Finds people by name, username or pasted profile link. Includes who is already a friend, and says so.
export async function searchPeople(raw: string): Promise<FoundPerson[]> {
  const query = personQuery(String(raw))
  if (query.length < 2) return []
  const { supabase, user } = await requireUser()

  // Searching "ana perez" also has to reach "Pérez, Ana": the longest word asks the database, matchesPerson checks the rest.
  const word = query.split(' ').reduce((a, b) => (b.length > a.length ? b : a))
  const [{ data, error }, friendships] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url')
      .or(`username.ilike.%${query.toLowerCase()}%,display_name.ilike.%${loosePattern(word)}%`)
      .neq('id', user.id)
      .limit(200),
    getFriendships(supabase),
  ])
  if (error) throw new Error('People search failed')

  const byPerson = new Map(friendships.map(f => [otherSide(f, user.id), f]))
  return (data ?? [])
    .filter(p => matchesPerson(query, p))
    .map(p => ({ id: p.id, username: p.username, name: p.display_name ?? p.username, avatar: p.avatar_url, friendship: toFriendship(byPerson.get(p.id), user.id) }))
    .sort((a, b) => Number(b.friendship.status !== 'none') - Number(a.friendship.status !== 'none') || a.name.localeCompare(b.name, 'es'))
    .slice(0, 12)
}
