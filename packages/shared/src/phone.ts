import type { Currency } from './types'

// Country of each currency: calling code and digits of a mobile number inside the country.
const COUNTRY: Partial<Record<Currency, { code: string; digits: number[] }>> = {
  ARS: { code: '54', digits: [10] },
  BRL: { code: '55', digits: [10, 11] },
  MXN: { code: '52', digits: [10] },
  CLP: { code: '56', digits: [9] },
  COP: { code: '57', digits: [10] },
  UYU: { code: '598', digits: [8] },
  PEN: { code: '51', digits: [9] },
}

// A phone as people type it → the digits wa.me needs, or null when it can't be one.
// Without a "+", it's read as a number from the country of the list's currency.
export function whatsappNumber(raw: string, currency: string): string | null {
  if (!/^[\d\s()+.-]+$/.test(raw.trim())) return null
  let digits = raw.replace(/\D/g, '')
  const country = COUNTRY[currency as Currency]
  const international = /^\s*(\+|00)/.test(raw)
  if (international) {
    digits = digits.replace(/^00/, '')
  } else if (country) {
    const local = localDigits(digits, country.code)
    if (country.digits.includes(local.length)) digits = country.code + local
    else if (!country.digits.some(n => digits.length >= n + country.code.length && digits.startsWith(country.code))) return null
  }
  // Argentine mobiles take a 9 after the country code, which people leave out.
  if (digits.startsWith('54') && !digits.startsWith('549')) {
    const local = localDigits(digits.slice(2), '54')
    if (local.length !== 10) return null
    digits = `549${local}`
  }
  if (digits.startsWith('549') && digits.length !== 13) return null
  return digits.length >= 10 && digits.length <= 15 ? digits : null
}

// Drops the leading 0 and, in Argentina, the 15 between the area code and the number (011 15 5555 1234).
function localDigits(digits: string, code: string): string {
  const local = digits.replace(/^0+/, '')
  if (code !== '54' || local.length !== 12) return local
  for (const area of [2, 3, 4]) {
    if (local.slice(area, area + 2) === '15') return local.slice(0, area) + local.slice(area + 2)
  }
  return local
}
