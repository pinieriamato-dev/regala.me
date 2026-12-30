import { describe, expect, it } from 'vitest'
import { formatDay, occasionDay, paperFor, publicTitle, sortGifts } from '../index'

describe('publicTitle', () => {
  it('turns first-person titles into whose list it is', () => {
    expect(publicTitle('Mi cumple', 'Ana').title).toBe('El cumple de Ana')
    expect(publicTitle('Mi lista', 'Ana').title).toBe('La lista de Ana')
    expect(publicTitle('Mi casamiento', 'Ana y Beto').title).toBe('El casamiento de Ana y Beto')
    expect(publicTitle('Mis 30', 'Sofi').title).toBe('Los 30 de Sofi')
  })
  it('keeps what follows the noun', () => {
    expect(publicTitle('Mi cumple 30', 'Ana').title).toBe('El cumple 30 de Ana')
  })
  it('leaves other titles alone and says the owner is missing', () => {
    expect(publicTitle('Casa nueva', 'Ana')).toEqual({ title: 'Casa nueva', showsOwner: false })
    expect(publicTitle('Los 30 de Ana', 'Ana')).toEqual({ title: 'Los 30 de Ana', showsOwner: true })
    expect(publicTitle('Mi lista', null)).toEqual({ title: 'Mi lista', showsOwner: false })
  })
})

describe('sortGifts', () => {
  const gift = (id: string, priority: 1 | 2 | 3, sort_order: number) => ({ id, priority, sort_order, created_at: '2026-01-01' })
  it('puts favourites first and otherwise follows the owner', () => {
    expect(sortGifts([gift('a', 1, 0), gift('b', 2, 1), gift('c', 3, 2)]).map(g => g.id)).toEqual(['c', 'a', 'b'])
  })
})

describe('dates', () => {
  it('never slips to the day before', () => {
    expect(formatDay('2027-02-14')).toBe('14 de febrero')
    expect(occasionDay({ occasion: 'wedding', occasion_date: '2027-02-14' })).toBe('14 de febrero de 2027')
    expect(formatDay(null)).toBeNull()
  })
})

describe('paperFor', () => {
  it('uses the chosen paper, else one for the occasion', () => {
    expect(paperFor({ paper: 'rayas', occasion: 'birthday' })).toBe('rayas')
    expect(paperFor({ paper: 'no-existe', occasion: 'wedding' })).toBe('hojas')
    expect(paperFor({ occasion: null })).toBe('rayas')
  })
})
