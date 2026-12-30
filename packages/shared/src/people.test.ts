import { describe, expect, it } from 'vitest'
import { daysToBirthday, loosePattern, matchesPerson, personQuery } from './people'

describe('personQuery', () => {
  it('reads names, handles and profile links', () => {
    expect(personQuery('  Sofía  Martínez ')).toBe('Sofía Martínez')
    expect(personQuery('@ana')).toBe('ana')
    expect(personQuery('https://www.regala.me/ana%2Bx?a=1')).toBe('ana+x')
    expect(personQuery('regala.me/ana/mi-cumple')).toBe('ana')
  })
  it('drops what could break the filter', () => {
    expect(personQuery('a,b)%*(')).toBe('ab')
    expect(personQuery('regala.me/%E0%A4%A')).toBe('E0A4A')
  })
})

describe('matchesPerson', () => {
  const sofi = { username: 'sofi_m', display_name: 'Sofía Martínez' }
  it('ignores accents and case, and accepts any word', () => {
    for (const q of ['sofia', 'SOFÍA', 'martinez', 'sofia mar', 'martinez sofia', 'fi_m']) expect(matchesPerson(q, sofi)).toBe(true)
  })
  it('rejects what the loose pattern lets through', () => {
    expect(matchesPerson('sofoa', sofi)).toBe(false)
    expect(matchesPerson('', sofi)).toBe(false)
  })
  it('has a pattern as long as the text', () => expect(loosePattern('Sofía')).toBe('s_f__'))
})

describe('daysToBirthday', () => {
  it('counts to the next one, across the year end', () => {
    expect(daysToBirthday('1995-02-14', '2027-02-14')).toBe(0)
    expect(daysToBirthday('1995-02-14', '2027-02-13')).toBe(1)
    expect(daysToBirthday('1995-01-02', '2026-12-30')).toBe(3)
    expect(daysToBirthday(null, '2026-12-30')).toBeNull()
  })
})
