import { describe, expect, it } from 'vitest'
import { whatsappNumber } from '../phone'

describe('whatsappNumber', () => {
  it.each([
    ['11 5555-1234', 'ARS', '5491155551234'],
    ['011 15 5555 1234', 'ARS', '5491155551234'],
    ['0351 15 555 1234', 'ARS', '5493515551234'],
    ['+54 9 11 5555 1234', 'ARS', '5491155551234'],
    ['+54 11 5555 1234', 'ARS', '5491155551234'],
    ['5491155551234', 'ARS', '5491155551234'],
    ['+598 94 123 456', 'ARS', '59894123456'],
    ['094 123 456', 'UYU', '59894123456'],
    ['11 98765-4321', 'BRL', '5511987654321'],
    ['55 1234 5678', 'MXN', '525512345678'],
    ['9 1234 5678', 'CLP', '56912345678'],
    ['+1 (415) 555-0100', 'USD', '14155550100'],
  ])('%s in %s', (raw, currency, expected) => {
    expect(whatsappNumber(raw, currency)).toBe(expected)
  })

  it.each([['1234', 'ARS'], ['5555 1234', 'ARS'], ['', 'ARS'], ['caro@mail.com', 'ARS'], ['+54 1234', 'ARS'], ['11 5555 1234 99999999', 'ARS']])(
    'rejects %s', (raw, currency) => {
      expect(whatsappNumber(raw, currency)).toBeNull()
    })
})
