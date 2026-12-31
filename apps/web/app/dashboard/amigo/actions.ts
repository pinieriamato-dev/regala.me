'use server'

import { randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { createServerSupabase } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createSlug } from 'shared'
import { z } from 'zod'
import { trackEvent, trackVisitor } from '@/lib/analytics'
import { AMIGO_LIST_TITLE_PREFIX, guestCookie } from '@/lib/amigo'

const groupNameSchema = z.string().trim().min(1, 'Ponele un nombre al grupo.').max(80, 'El nombre es muy largo.')
const displayNameSchema = z.string().trim().min(2, 'Escribí tu nombre.').max(60, 'El nombre es muy largo.')

export type AmigoResult = { error: string } | { redirectTo: string } | null

// Postgres errors from the sa_* functions come back as their exception message.
function friendlyError(message: string | undefined): string {
  if (message?.includes('already_drawn')) return 'Ya se sorteó. No se puede volver a entrar.'
  if (message?.includes('not_enough_members')) return 'Hacen falta al menos 3 participantes para sortear.'
  if (message?.includes('name_taken')) return 'Ya hay alguien con ese nombre. Si sos vos, entrá con el link que te quedó. Si no, sumá tu apellido.'
  if (message?.includes('group_full')) return 'El sorteo ya tiene 60 personas, no entra nadie más.'
  if (message?.includes('group_not_found')) return 'No encontramos este grupo. Revisá el link.'
  if (message?.includes('not_owner')) return 'Solo quien creó el grupo puede sortear.'
  return 'Algo salió mal. Intentá de nuevo.'
}

export async function createAmigoGroup(_prevState: AmigoResult, formData: FormData): Promise<AmigoResult> {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const parsed = groupNameSchema.safeParse(formData.get('name') ?? '')
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Nombre inválido.' }

  const { data, error } = await supabase.rpc('sa_create_group', { p_name: parsed.data })
  if (error || !data) return { error: friendlyError(error?.message) }

  trackEvent('draw_created', user.id)
  revalidatePath('/dashboard/amigo')
  return { redirectTo: `/dashboard/amigo/${(data as { id: string }).id}` }
}

export async function joinAmigoGroup(_prevState: AmigoResult, formData: FormData): Promise<AmigoResult> {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const code = String(formData.get('code') ?? '')
  const parsed = displayNameSchema.safeParse(formData.get('display_name') ?? '')
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Nombre inválido.' }

  // The participant's own list: named after the group so it is easy to tell apart from their other lists.
  const title = `${AMIGO_LIST_TITLE_PREFIX}${parsed.data}`
  const { data: groupId, error } = await supabase.rpc('sa_join_group', {
    p_invite_code: code,
    p_display_name: parsed.data,
    p_title: title,
    p_slug: createSlug(title),
  })
  if (error || !groupId) return { error: friendlyError(error?.message) }

  trackEvent('draw_joined', user.id)
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/amigo')
  return { redirectTo: `/dashboard/amigo/${groupId}` }
}

const wishSchema = z.string().trim().max(500, 'Es muy largo: hasta 500 letras.')

// Plays without an account. The private link is their only key, also kept in this browser so the invite brings them back.
export async function joinAsGuest(_prevState: AmigoResult, formData: FormData): Promise<AmigoResult> {
  const name = displayNameSchema.safeParse(formData.get('display_name') ?? '')
  if (!name.success) return { error: name.error.issues[0]?.message ?? 'Nombre inválido.' }
  const wish = wishSchema.safeParse(formData.get('wish') ?? '')
  if (!wish.success) return { error: wish.error.issues[0]!.message }

  const code = String(formData.get('code') ?? '')
  const token = randomBytes(24).toString('hex')
  const supabase = await createServerSupabase()
  const { error } = await supabase.rpc('sa_join_guest', { p_invite_code: code, p_display_name: name.data, p_wish: wish.data, p_token: token })
  if (error) return { error: friendlyError(error.message) }

  // Only for the invite page: it's where they'd come back from the group chat.
  ;(await cookies()).set(guestCookie(code), token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 180 * 86_400, path: '/unirse' })
  await trackVisitor('draw_joined', { guest: true, has_wish: wish.data !== '' })
  return { redirectTo: `/sorteo/${token}` }
}

export async function saveGuestWish(_prev: { error?: string; saved?: boolean } | null, formData: FormData): Promise<{ error?: string; saved?: boolean }> {
  const wish = wishSchema.safeParse(formData.get('wish') ?? '')
  if (!wish.success) return { error: wish.error.issues[0]!.message }
  const supabase = await createServerSupabase()
  const { data, error } = await supabase.rpc('sa_guest_wish', { p_token: String(formData.get('token') ?? ''), p_wish: wish.data })
  return error || !data ? { error: 'No se pudo guardar. Probá de nuevo.' } : { saved: true }
}

export async function removeAmigoMember(memberId: string, groupId: string): Promise<{ error?: string }> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase.rpc('sa_remove_member', { p_member_id: memberId })
  if (error || !data) return { error: 'No se pudo sacar. Actualizá la página y probá de nuevo.' }
  revalidatePath(`/dashboard/amigo/${groupId}`)
  return {}
}

export async function drawAmigoGroup(_prevState: AmigoResult, formData: FormData): Promise<AmigoResult> {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const groupId = String(formData.get('group_id') ?? '')
  const { error } = await supabase.rpc('sa_draw', { p_group_id: groupId })
  if (error) return { error: friendlyError(error.message) }

  trackEvent('draw_done', user.id)
  revalidatePath(`/dashboard/amigo/${groupId}`)
  return null
}
