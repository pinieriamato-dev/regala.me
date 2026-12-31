import { createHash } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { after } from 'next/server'
import type { User } from '@supabase/supabase-js'
import { capture, type EventProps } from '@/lib/posthog'
import { parseSource, SOURCE_COOKIE } from '@/lib/signup-source'

// What a signed-in person does. Never pass names, mails or other personal data in props.
// after() keeps the request from waiting on analytics and keeps the send alive on serverless.
export function trackEvent(event: string, userId: string, props: EventProps = {}): void {
  after(() => capture({ event, distinctId: userId, props }))
}

// Cubot is a phone.
const BOT = /(?<!cu)bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse|curl|python/i

// Someone without an account: a hash that changes every day (Argentine time), so a visit can be followed
// from opening a list to choosing a gift, and nobody can be followed from one day to the next. No cookie.
export async function trackVisitor(event: string, props: EventProps = {}): Promise<void> {
  const h = await headers()
  const ua = h.get('user-agent') ?? ''
  if (!ua || BOT.test(ua)) return
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? ''
  const day = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10)
  const distinctId = createHash('sha256').update([day, ip, ua, process.env.POSTHOG_KEY].join('|')).digest('hex').slice(0, 32)
  const country = h.get('x-vercel-ip-country')
  after(() => capture({
    event,
    distinctId,
    props: { ...props, country, mobile: /mobile/i.test(ua), $process_person_profile: false },
  }))
}

// Where the person who is signing up came from: the last link to the sign-up page they followed.
async function signupSource(): Promise<EventProps> {
  return parseSource((await cookies()).get(SOURCE_COOKIE)?.value) ?? { source: 'directo' }
}

// The form was sent and the mail is on its way. Counted for the visitor who saw the form: Supabase doesn't always
// say who the new user is until the mail is confirmed. The gap with signed_up is mails nobody confirmed.
export async function trackSignupSent(): Promise<void> {
  await trackVisitor('signup_sent', await signupSource())
}

// Called on every sign-in, by mail or Google. Supabase doesn't say which one is the first, so any in the first
// week sends the same event (same uuid and time) and PostHog keeps one.
export async function trackSignIn(user: User): Promise<void> {
  if (Date.now() - Date.parse(user.created_at) > 7 * 86_400_000) return
  const source = await signupSource()
  after(() => capture({
    event: 'signed_up',
    distinctId: user.id,
    uuid: user.id,
    timestamp: user.created_at,
    props: { ...source, method: user.app_metadata.provider ?? null, $set_once: { signup_source: source.source } },
  }))
}
