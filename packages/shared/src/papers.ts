import type { OccasionId } from './types'

// Wrapping papers. Each list has one: it covers the header and every gift that is already taken.
// The ids are stored in wishlists.paper. The drawings live in apps/web/lib/paper-art.ts.
export const PAPERS = [
  { id: 'flores',    name: 'Flores' },
  { id: 'confites',  name: 'Confites' },
  { id: 'rayas',     name: 'Rayas' },
  { id: 'escamas',   name: 'Escamas' },
  { id: 'lunares',   name: 'Lunares' },
  { id: 'hojas',     name: 'Hojas' },
  { id: 'estrellas', name: 'Estrellas' },
  { id: 'cuadros',   name: 'Cuadros' },
] as const

export type PaperId = (typeof PAPERS)[number]['id']

const BY_OCCASION: Record<OccasionId, PaperId> = {
  birthday: 'flores',
  baby_shower: 'lunares',
  wedding: 'hojas',
  'quinceañera': 'estrellas',
  graduation: 'confites',
  other: 'escamas',
}

export function isPaper(value: unknown): value is PaperId {
  return PAPERS.some(p => p.id === value)
}

export function paperForOccasion(occasion: string | null | undefined): PaperId {
  return BY_OCCASION[occasion as OccasionId] ?? 'rayas'
}

// The paper the owner picked, or one that fits the occasion for lists that never picked any.
export function paperFor(list: { paper?: string | null; occasion?: string | null }): PaperId {
  return isPaper(list.paper) ? list.paper : paperForOccasion(list.occasion)
}
