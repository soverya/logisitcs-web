// @vitest-environment node
import { expect, test } from 'vitest'
import { COUNTRIES, countryName } from './countries.ts'

test('offers every ISO country by name, sorted, with its code', () => {
  expect(COUNTRIES).toHaveLength(249)
  expect(new Set(COUNTRIES.map((country) => country.code)).size).toBe(249)
  expect(COUNTRIES).toContainEqual({ code: 'LV', name: 'Latvia' })
  expect(COUNTRIES[0]?.name).toBe('Afghanistan')
  expect(COUNTRIES.filter((country) => country.name === country.code)).toEqual([])
})

test('names a country by its code', () => {
  expect(countryName('PL')).toBe('Poland')
})
