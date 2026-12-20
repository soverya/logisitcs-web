import { LOCALE } from './locale.ts'

export type ParsedEuros =
  { ok: true; cents: number } | { ok: false; reason: 'not-a-number' | 'too-many-decimals' }

const euros = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'EUR' })

/** Reads a typed euro amount as integer cents. Splits the text, so no float rounding is involved. */
export function parseEuros(input: string): ParsedEuros {
  const match = /^(\d+)(?:[.,](\d+))?$/.exec(input.trim())
  if (!match) return { ok: false, reason: 'not-a-number' }

  const [, whole = '', fraction = ''] = match
  if (fraction.length > 2) return { ok: false, reason: 'too-many-decimals' }

  const cents = Number(whole + fraction.padEnd(2, '0'))
  return Number.isSafeInteger(cents) ? { ok: true, cents } : { ok: false, reason: 'not-a-number' }
}

export function formatMoney(priceMinor: number | null): string {
  return priceMinor === null ? 'No asking price' : euros.format(priceMinor / 100)
}

/** The text to start a price input with. Digits only, so typing it back gives the same cents. */
export function toEuroInput(priceMinor: number | null): string {
  if (priceMinor === null) return ''
  const digits = String(priceMinor).padStart(3, '0')
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`
}
