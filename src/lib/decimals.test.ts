// @vitest-environment node
import { expect, test } from 'vitest'
import { formatDecimal, parseDecimal } from './decimals.ts'

test.each([
  ['13.60', '13.6'],
  ['13.00', '13'],
  ['100', '100'],
  ['0.05', '0.05'],
])('formatDecimal shows %s as %s', (input, shown) => {
  expect(formatDecimal(input)).toBe(shown)
})

test.each([
  ['13.60', '13.60'],
  ['13,6', '13.6'],
  [' 7 ', '7'],
])('parseDecimal keeps %j as the string %s', (input, value) => {
  expect(parseDecimal(input)).toEqual({ ok: true, value })
})

test.each([
  ['13.601', 'too-many-decimals'],
  ['0.00', 'not-positive'],
  ['-1', 'not-a-number'],
  ['', 'not-a-number'],
])('parseDecimal rejects %j as %s', (input, reason) => {
  expect(parseDecimal(input)).toEqual({ ok: false, reason })
})
