import type { Item } from './types'

type Sortable = Pick<Item, 'priority' | 'sort_order' | 'created_at'>

export const isFavourite = (item: Pick<Item, 'priority'>) => item.priority === 3

// The order everyone sees: what they want most first, then the order the owner gave.
export function sortGifts<T extends Sortable>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    Number(isFavourite(b)) - Number(isFavourite(a)) ||
    a.sort_order - b.sort_order ||
    a.created_at.localeCompare(b.created_at)
  )
}

// Owners write titles in first person ("Mi cumple"). Whoever opens the link reads whose it is ("El cumple de Ana").
const FIRST_PERSON: [RegExp, string][] = [
  [/^mi (lista|boda|fiesta|graduación|graduacion|mudanza|casa)\b/i, 'La $1'],
  [/^mi (cumple|cumpleaños|casamiento|baby shower|bautismo|aniversario|egreso)\b/i, 'El $1'],
  [/^mis (\d+|quince)\b/i, 'Los $1'],
]

export function publicTitle(title: string, owner: string | null | undefined): { title: string; showsOwner: boolean } {
  const clean = title.trim()
  if (!owner) return { title: clean, showsOwner: false }
  if (clean.toLowerCase().includes(owner.trim().toLowerCase())) return { title: clean, showsOwner: true }
  for (const [pattern, replacement] of FIRST_PERSON) {
    if (pattern.test(clean)) {
      const rest = clean.replace(pattern, (_, noun: string) => replacement.replace('$1', noun.toLowerCase()))
      return { title: `${rest} de ${owner}`, showsOwner: true }
    }
  }
  return { title: clean, showsOwner: false }
}

// Dates are stored as plain days. Reading them in UTC keeps the 14th from showing as the 13th in Buenos Aires.
export function formatDay(date: string | null | undefined, withYear = false): string | null {
  if (!date) return null
  const day = new Date(`${date.slice(0, 10)}T00:00:00Z`)
  if (Number.isNaN(day.getTime())) return null
  return day.toLocaleDateString('es-AR', {
    day: 'numeric', month: 'long', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC',
  })
}

// "14 de febrero" for birthdays, which repeat, and with the year for everything else.
export function occasionDay(list: { occasion?: string | null; occasion_date?: string | null }): string | null {
  return formatDay(list.occasion_date, list.occasion !== 'birthday')
}
