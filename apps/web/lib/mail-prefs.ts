import { createHmac, timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

export function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return key ? createClient(process.env.SUPABASE_URL!, key, { auth: { persistSession: false } }) : null
}

// Signs the link to stop the mails, so it works without signing in and only for its own account.
const sign = (userId: string) =>
  createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY!).update(`baja:${userId}`).digest('hex').slice(0, 40)

export const unsubscribeQuery = (userId: string) => `u=${userId}&t=${sign(userId)}`

export async function unsubscribe(userId: string, token: string): Promise<boolean> {
  const admin = adminClient()
  if (!admin || !/^[0-9a-f-]{36}$/.test(userId) || !/^[0-9a-f]{40}$/.test(token)) return false
  if (!timingSafeEqual(Buffer.from(sign(userId)), Buffer.from(token))) return false
  const { error } = await admin.from('profile_contacts').upsert({ id: userId, birthday_mails: false }, { onConflict: 'id' })
  return !error
}
