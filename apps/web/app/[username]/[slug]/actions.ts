'use server'

import { createHash, randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import { createServerSupabase } from '@/lib/supabase/server'
import { z } from 'zod'
import { trackVisitor } from '@/lib/analytics'

type ClaimState = { error?: string; success?: boolean; releaseToken?: string | null } | null
type GroupState = { error?: string; success?: boolean; releaseToken?: string } | null
export type GroupMember = { name: string; me: boolean }

// Gifters type a free-text name; keep it a plausible human name, not a link or markup.
const nameSchema = z
  .string()
  .transform(v => v.replace(/\s+/g, ' ').trim())
  .pipe(
    z.string()
      .min(2, 'Escribí tu nombre.')
      .max(60, 'El nombre es muy largo.')
      .refine(v => /\p{L}/u.test(v), 'Escribí tu nombre.')
      .refine(v => !/[<>]|:\/\/|www\.|https?:/i.test(v) && !/\p{Cc}/u.test(v), 'Escribí solo tu nombre.')
  )

const claimSchema = z.object({
  item_id: z.string().uuid(),
  name: nameSchema,
})

// Best-effort per-IP limit. It lives in each function instance's memory, so it slows a script down
// rather than stopping a distributed one; the check_claim trigger limits how fast a whole list can be taken.
const IP_WINDOW_MS = 10 * 60_000
// Room for a family on the same wifi sharing one gift.
const IP_MAX_CLAIMS = 12
const claimsByIp = new Map<string, number[]>()

function ipAllowed(ip: string): boolean {
  const now = Date.now()
  const recent = (claimsByIp.get(ip) ?? []).filter(t => now - t < IP_WINDOW_MS)
  if (recent.length >= IP_MAX_CLAIMS) {
    claimsByIp.set(ip, recent)
    return false
  }
  recent.push(now)
  claimsByIp.set(ip, recent)
  if (claimsByIp.size > 5000) {
    for (const [key, times] of claimsByIp) {
      if (times.every(t => now - t >= IP_WINDOW_MS)) claimsByIp.delete(key)
    }
  }
  return true
}

const TOO_MANY = 'Demasiados intentos. Esperá unos minutos y probá de nuevo.'
const NOT_SAVED = 'No se pudo guardar. Probá de nuevo.'

// What the database answers (check_claim trigger and unique index) → what the gifter reads.
function claimError(error: { code?: string; message: string }): string {
  if (error.code === '23505' || error.message === 'gift_taken') return 'Alguien lo eligió recién. Quedan otros sin envolver.'
  if (error.message === 'gift_shared') return 'Alguien ya está buscando con quién compartirlo. Actualizá la página para sumarte.'
  if (error.message === 'own_gift') return 'Es tu lista: no te podés regalar algo.'
  if (error.message === 'too_many') return TOO_MANY
  return NOT_SAVED
}

// A gift somebody wanted to give and couldn't. Known reasons keep their name; the rest is something broken.
function trackClaimFailed(wishlistId: string, error: { code?: string; message?: string }) {
  const known = /^[a-z_]{3,30}$/.test(error.message ?? '')
  return trackVisitor('claim_failed', { wishlist_id: wishlistId, reason: (known ? error.message : error.code) ?? null })
}

async function requestIp(): Promise<string> {
  const h = await headers()
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown'
}

// Must match the SQL side: encode(sha256(convert_to(token, 'UTF8')), 'hex')
function hashReleaseToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

export async function claimItem(_prevState: ClaimState, formData: FormData): Promise<ClaimState> {
  const parsed = claimSchema.safeParse({
    item_id: formData.get('item_id'),
    name: formData.get('name') ?? '',
  })
  if (!parsed.success) {
    const nameIssue = parsed.error.issues.find(i => i.path[0] === 'name')
    return { error: nameIssue?.message ?? 'Datos inválidos.' }
  }

  if (!ipAllowed(await requestIp())) return { error: TOO_MANY }

  const supabase = await createServerSupabase()

  const { data: item } = await supabase
    .from('items')
    .select('id, wishlist_id, wishlists!inner(owner_id, privacy_level)')
    .eq('id', parsed.data.item_id)
    .in('wishlists.privacy_level', ['public', 'link_only', 'friends'])
    .single()
  if (!item) return { error: NOT_SAVED }

  // Before writing: otherwise the answer would tell the owner whether it's taken.
  const { data: { user } } = await supabase.auth.getUser()
  const list = item.wishlists as unknown as { owner_id: string }
  if (user?.id === list.owner_id) return { error: claimError({ message: 'own_gift' }) }

  // The gifter keeps the raw token (localStorage) to undo their claim; the DB only stores its hash.
  const releaseToken = randomUUID()
  let { error } = await supabase.from('claims').insert({
    item_id: parsed.data.item_id,
    claimer_name: parsed.data.name,
    release_token_hash: hashReleaseToken(releaseToken),
  })
  let tokenSaved = true

  // Column not migrated yet (docs/sql/2026-10-19-claim-release.sql): claim without undo support.
  if (error?.code === 'PGRST204') {
    tokenSaved = false
    ;({ error } = await supabase.from('claims').insert({
      item_id: parsed.data.item_id,
      claimer_name: parsed.data.name,
    }))
  }

  if (error) {
    await trackClaimFailed(item.wishlist_id, error)
    return { error: claimError(error) }
  }

  await trackVisitor('item_claimed', { wishlist_id: item.wishlist_id })

  return { success: true, releaseToken: tokenSaved ? releaseToken : null }
}

// Shared gift: says "I'm in, I need someone else", or joins whoever said it first. Nothing is paid in the app:
// they know each other, or got the link from someone in the group, and arrange it on their own.
export async function joinGift(_prevState: GroupState, formData: FormData): Promise<GroupState> {
  const itemId = z.string().uuid().safeParse(formData.get('item_id'))
  if (!itemId.success) return { error: NOT_SAVED }

  const name = nameSchema.safeParse(formData.get('name') ?? '')
  if (!name.success) return { error: name.error.issues[0]?.message ?? 'Escribí tu nombre.' }

  // Only sent by whoever starts the group; the database ignores it for the rest.
  const size = z.coerce.number().int().min(2).max(20).safeParse(formData.get('size'))

  const supabase = await createServerSupabase()
  const { data: item } = await supabase
    .from('items')
    .select('id, wishlist_id, wishlists!inner(owner_id, privacy_level)')
    .eq('id', itemId.data)
    .in('wishlists.privacy_level', ['public', 'link_only', 'friends'])
    .single()
  if (!item) return { error: NOT_SAVED }

  // The embedded list is a single row (many-to-one), though the generated types read it as an array.
  const list = item.wishlists as unknown as { owner_id: string }
  const { data: { user } } = await supabase.auth.getUser()
  if (user?.id === list.owner_id) return { error: claimError({ message: 'own_gift' }) }
  if (!ipAllowed(await requestIp())) return { error: TOO_MANY }

  const releaseToken = randomUUID()
  const { error } = await supabase.from('claims').insert({
    item_id: item.id,
    claimer_name: name.data,
    is_group_gift: true,
    group_size: size.success ? size.data : null,
    release_token_hash: hashReleaseToken(releaseToken),
  })
  if (error) {
    await trackClaimFailed(item.wishlist_id, error)
    return { error: claimError(error) }
  }

  await trackVisitor(size.success ? 'gift_group_started' : 'gift_group_joined', { wishlist_id: item.wishlist_id })
  return { success: true, releaseToken }
}

const isGiftToken = (itemId: string, token: string) =>
  z.string().uuid().safeParse(itemId).success && z.string().uuid().safeParse(token).success

// Who shares a gift. Empty when the token isn't from someone in the group.
export async function getGroup(itemId: string, token: string): Promise<{ members?: GroupMember[]; error?: string }> {
  if (!isGiftToken(itemId, token)) return { members: [] }
  const supabase = await createServerSupabase()
  const { data, error } = await supabase.rpc('gift_group', { p_item_id: itemId, p_token: token })
  if (error) return { error: 'No se pudo cargar quiénes están.' }
  return { members: data as GroupMember[] }
}

// "Ya estamos todos" wraps the gift before the group is full; the undo opens it for more people.
export async function closeGroup(itemId: string, token: string, closed: boolean): Promise<{ error?: string }> {
  if (!isGiftToken(itemId, token)) return { error: NOT_SAVED }
  const supabase = await createServerSupabase()
  const { data: done, error } = await supabase.rpc('set_gift_group_closed', { p_item_id: itemId, p_token: token, p_closed: closed })
  return error || !done ? { error: NOT_SAVED } : {}
}

export async function releaseClaim(itemId: string, token: string): Promise<{ error?: string }> {
  if (!isGiftToken(itemId, token)) return { error: 'No se pudo desenvolver.' }

  const supabase = await createServerSupabase()
  const { data: released, error } = await supabase.rpc('release_claim', {
    p_item_id: itemId,
    // Raw token, hashed in SQL: the hashes are readable, so accepting one would let anyone release.
    p_token: token,
  })

  if (error || !released) return { error: 'No se pudo desenvolver. Puede que ya esté libre.' }
  await trackVisitor('gift_released')
  return {}
}
