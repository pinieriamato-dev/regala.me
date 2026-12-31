import type { EventProps } from '@/lib/posthog'

// Which link brought someone to the sign-up page. "lista.<id>" is the one that matters: a gifter who makes their
// own list. It travels as ?from= and is kept in a cookie because the account is confirmed later, from a mail.
export const SOURCE_COOKIE = 'regalame_from'

const SOURCE = /^(inicio|ejemplo|ocasion|amigo-invisible|sorteo|amigos|ideas|lista)(?:\.([a-z-]{3,20}|[0-9a-f-]{36}))?$/

export function parseSource(raw: string | null | undefined): EventProps | null {
  const match = raw?.match(SOURCE)
  if (!match) return null
  const [, source, detail] = match
  return { source, ...(detail && { [source === 'lista' ? 'wishlist_id' : 'detail']: detail }) }
}

export function signupHref(from: string, next?: string): string {
  return `/auth?mode=signup&from=${from}${next ? `&next=${encodeURIComponent(next)}` : ''}`
}
