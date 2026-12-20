// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { ApiError, errorMessage, hasOwnMessage, mapFieldErrors } from './errors.ts'

const error = (status: number, code: string) =>
  new ApiError({ status, code, message: 'raw API text' })

describe('errorMessage', () => {
  // Every code in the contract (logistics-api docs/api-contract.md, "Errors"), plus our own.
  const codes: [number, string][] = [
    [401, 'invalid_credentials'],
    [401, 'not_authenticated'],
    [401, 'invalid_token'],
    [401, 'token_expired'],
    [403, 'forbidden'],
    [404, 'not_found'],
    [409, 'email_already_registered'],
    [409, 'pending_offer_exists'],
    [409, 'listing_not_open'],
    [409, 'listing_expired'],
    [409, 'offer_not_pending'],
    [409, 'booking_not_active'],
    [409, 'illegal_status_transition'],
    [422, 'validation_error'],
    [0, 'network'],
  ]

  test.each(codes)('%i %s is in the table and never shows the API text', (status, code) => {
    expect(hasOwnMessage(code)).toBe(true)
    expect(errorMessage(error(status, code))).not.toContain('raw API text')
  })

  test('an unknown code falls back to its status', () => {
    expect(errorMessage(error(404, 'something_new'))).toBe(
      'Not found, or not available to your company.',
    )
    expect(errorMessage(error(409, 'something_new'))).toMatch(/changed/)
    expect(errorMessage(error(418, 'something_new'))).toMatch(/went wrong/)
  })

  test('a code that is also an Object property is still unknown', () => {
    expect(errorMessage(error(404, 'constructor'))).toBe(
      'Not found, or not available to your company.',
    )
  })

  test('a non-API error gets generic text', () => {
    expect(errorMessage(new TypeError('x is undefined'))).toMatch(/went wrong/)
  })
})

describe('mapFieldErrors', () => {
  test('places known dotted fields beside inputs and the rest in the summary', () => {
    const result = mapFieldErrors(
      [
        { field: 'listing_id', message: 'Own listing' },
        { field: 'origin.country', message: 'Unknown country' },
        { field: 'origin.country', message: 'Second message' },
      ],
      ['origin.city', 'origin.country'],
    )
    expect(result.fields).toEqual([{ field: 'origin.country', message: 'Unknown country' }])
    expect(result.summary).toEqual([{ field: 'listing_id', message: 'Own listing' }])
  })

  test('orders field errors as the form does, so the first one is the one to focus', () => {
    const result = mapFieldErrors(
      [
        { field: 'weight_kg', message: 'b' },
        { field: 'origin.city', message: 'a' },
      ],
      ['origin.city', 'weight_kg'],
    )
    expect(result.fields.map((item) => item.field)).toEqual(['origin.city', 'weight_kg'])
  })

  test('an error on a whole group goes to the first input of that group', () => {
    const result = mapFieldErrors(
      [{ field: 'destination', message: 'Must differ' }],
      ['origin.city', 'destination.city', 'destination.country'],
    )
    expect(result).toEqual({
      fields: [{ field: 'destination.city', message: 'Must differ' }],
      summary: [],
    })
  })
})
