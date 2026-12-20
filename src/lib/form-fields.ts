import { z } from 'zod'
import { parseDecimal } from './decimals.ts'
import { LOCALE } from './locale.ts'
import { parseEuros } from './money.ts'

type Parsed<T> = { value: T } | { error: string }

/** A text input that holds a `T`. Left empty, it is `null`. */
function textOf<T>(parse: (text: string) => Parsed<T>) {
  return z.string().transform((input, context): T | null => {
    const text = input.trim()
    if (text === '') return null
    const result = parse(text)
    if ('value' in result) return result.value
    context.addIssue({ code: 'custom', message: result.error })
    return z.NEVER
  })
}

export function integerField(max: number) {
  const error = `Enter a whole number from 1 to ${max.toLocaleString(LOCALE)}.`
  return textOf((text) => {
    const value = /^\d+$/.test(text) ? Number(text) : 0
    return value >= 1 && value <= max ? { value } : { error }
  })
}

const MAX_PRICE_MINOR = 10 ** 12

export function priceField() {
  return textOf((text) => {
    const price = parseEuros(text)
    if (!price.ok) {
      return {
        error:
          price.reason === 'too-many-decimals'
            ? 'Use at most two decimal places.'
            : 'Enter an amount in euros, like 1250.50.',
      }
    }
    if (price.cents === 0) return { error: 'Enter a price above 0.' }
    if (price.cents > MAX_PRICE_MINOR) return { error: 'This price is too high.' }
    return { value: price.cents }
  })
}

const DECIMAL_ERRORS = {
  'not-a-number': 'Enter a number, like 13.6.',
  'too-many-decimals': 'Use at most two decimal places.',
  'not-positive': 'Enter a number above 0.',
}

/** A quantity kept as a decimal string, with at most this many digits before the point. */
export function decimalField(wholeDigits: number) {
  return textOf((text) => {
    const decimal = parseDecimal(text)
    if (!decimal.ok) return { error: DECIMAL_ERRORS[decimal.reason] }
    const whole = decimal.value.split('.')[0]!.replace(/^0+/, '')
    return whole.length <= wholeDigits
      ? { value: decimal.value }
      : { error: `Enter at most ${'9'.repeat(wholeDigits)}.99.` }
  })
}

export const dateField = () =>
  textOf((text) =>
    /^\d{4}-\d{2}-\d{2}$/.test(text) ? { value: text } : { error: 'Enter a date.' },
  )

export const cityField = () =>
  textOf((text) =>
    text.length <= 120 ? { value: text } : { error: 'Use at most 120 characters.' },
  )

/** One of these values, or nothing chosen. */
export const choiceField = <const T extends string>(choices: readonly T[], error: string) =>
  textOf((text) => {
    const value = choices.find((choice) => choice === text)
    return value ? { value } : { error }
  })

/** Makes a field that may be empty into one that may not. */
export function required<T>(field: z.ZodType<T | null, string>, error: string) {
  return field.transform((value, context): T => {
    if (value !== null) return value
    context.addIssue({ code: 'custom', message: error })
    return z.NEVER
  })
}
