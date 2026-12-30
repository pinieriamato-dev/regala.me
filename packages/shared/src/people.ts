const strip = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// What someone types to find a person: a name, "@ana" or a pasted profile link.
// Only letters, digits, spaces and . _ + - survive, so the PostgREST filter it ends up in stays intact.
export function personQuery(raw: string): string {
  let text = raw.trim()
  const link = text.match(/^(?:https?:\/\/)?(?:www\.)?regala\.me\/([^/?#\s]+)/i)
  if (link) {
    try { text = decodeURIComponent(link[1]) } catch { text = link[1] }
  }
  return text.replace(/[^\p{L}\p{N} ._+-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40)
}

// ILIKE doesn't ignore accents. Letters that can carry one become "any character", so "sofia" reaches "Sofía".
// It lets extra people through: matchesPerson has the last word.
export const loosePattern = (query: string) => strip(query).replace(/[aeiounc]/g, '_')

type Named = { username: string; display_name: string | null }

// Every word has to start a word of the name, or the whole text has to be part of the username.
export function matchesPerson(query: string, person: Named): boolean {
  const q = strip(query)
  if (!q) return false
  if (strip(person.username).includes(q)) return true
  const name = ` ${strip(person.display_name ?? '')}`
  return q.split(' ').every(word => name.includes(` ${word}`))
}

// Days until the next birthday, 0 when it's today. `today` is a plain YYYY-MM-DD day.
export function daysToBirthday(birthday: string | null | undefined, today: string): number | null {
  const parts = birthday?.match(/^\d{4}-(\d{2})-(\d{2})/)
  if (!parts) return null
  const now = Date.parse(`${today}T00:00:00Z`)
  const year = Number(today.slice(0, 4))
  const on = (y: number) => Date.UTC(y, Number(parts[1]) - 1, Number(parts[2]))
  const next = on(year) >= now ? on(year) : on(year + 1)
  return Math.round((next - now) / 86_400_000)
}
