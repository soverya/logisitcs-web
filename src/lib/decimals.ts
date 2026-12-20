export type ParsedDecimal =
  | { ok: true; value: string }
  | { ok: false; reason: 'not-a-number' | 'too-many-decimals' | 'not-positive' }

/** Trims trailing zeros from an API decimal string without turning it into a float. */
export function formatDecimal(value: string): string {
  return value.includes('.') ? value.replace(/\.?0+$/, '') : value
}

/** Checks a typed quantity (above 0, two decimals at most) and keeps it as a string. */
export function parseDecimal(input: string): ParsedDecimal {
  const match = /^(\d+)(?:[.,](\d+))?$/.exec(input.trim())
  if (!match) return { ok: false, reason: 'not-a-number' }

  const [, whole = '', fraction] = match
  if (fraction && fraction.length > 2) return { ok: false, reason: 'too-many-decimals' }

  const value = fraction ? `${whole}.${fraction}` : whole
  return /[1-9]/.test(value) ? { ok: true, value } : { ok: false, reason: 'not-positive' }
}
