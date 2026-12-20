// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { formatMoney, parseEuros, toEuroInput } from './money.ts'

describe('parseEuros', () => {
  test.each([
    ['1250.5', 125050],
    ['1250', 125000],
    ['1250,50', 125050],
    ['0.07', 7],
    ['1.15', 115],
    ['  12.30 ', 1230],
  ])('converts %s to exact cents', (input, cents) => {
    expect(parseEuros(input)).toEqual({ ok: true, cents })
  })

  test('rejects more than two decimal places', () => {
    expect(parseEuros('12.345')).toEqual({ ok: false, reason: 'too-many-decimals' })
  })

  test.each(['', 'abc', '-5', '1e3', '1,250.00', '.5', '99999999999999999'])(
    'rejects %j as not an amount',
    (input) => {
      expect(parseEuros(input)).toEqual({ ok: false, reason: 'not-a-number' })
    },
  )
})

describe('formatMoney', () => {
  test('shows cents as euros with two decimals', () => {
    expect(formatMoney(125000)).toBe('€1,250.00')
  })

  test('shows a missing price in words', () => {
    expect(formatMoney(null)).toBe('No asking price')
  })
})

test.each([
  [125000, '1250.00'],
  [7, '0.07'],
  [1000000000000, '10000000000.00'],
  [null, ''],
])('toEuroInput turns %s cents into the text %j', (cents, text) => {
  expect(toEuroInput(cents)).toBe(text)
})
