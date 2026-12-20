import type { FieldPath } from 'react-hook-form'
import { z } from 'zod'
import type { Listing } from '../../api/types.ts'
import { COUNTRIES } from '../../lib/countries.ts'
import { isBeforeTodayUtc } from '../../lib/dates.ts'
import {
  choiceField,
  cityField,
  dateField,
  decimalField,
  integerField,
  priceField,
  required,
} from '../../lib/form-fields.ts'
import { toEuroInput } from '../../lib/money.ts'

const codes = COUNTRIES.map((country) => country.code)
const place = () =>
  z.object({
    city: required(cityField(), 'Enter a city.'),
    country: required(choiceField(codes, 'Choose a country.'), 'Choose a country.'),
  })

const fields = z.object({
  kind: required(choiceField(['CARGO', 'CAPACITY'], 'Choose a kind.'), 'Choose a kind.'),
  load_type: required(choiceField(['FTL', 'LTL'], 'Choose a load.'), 'Choose a load.'),
  origin: place(),
  destination: place(),
  weight_kg: required(integerField(1_000_000), 'Enter the weight.'),
  volume_m3: decimalField(6),
  pallets: integerField(10_000),
  loading_meters: decimalField(3),
  price_minor: priceField(),
  pickup_from: required(dateField(), 'Enter the first pickup day.'),
  pickup_to: required(dateField(), 'Enter the last pickup day.'),
})

/** What the inputs hold. Names match the API's fields, so `422` details find their input. */
export type ListingValues = z.input<typeof fields>
export type ListingOutput = z.output<typeof fields>

/**
 * The API's listing rules. When editing, pass the stored dates: an old pickup window is only an
 * error once it is changed.
 */
export function listingSchema(stored?: Pick<Listing, 'pickup_from' | 'pickup_to'>) {
  const isStored = ({ pickup_from, pickup_to }: ListingOutput) =>
    pickup_from === stored?.pickup_from && pickup_to === stored.pickup_to

  // `when: () => true` runs each rule even if other fields are wrong, so everything is
  // reported at once. Fields that failed their own check are not strings here.
  return fields
    .refine(({ origin, destination }) => !isSamePlace(origin, destination), {
      path: ['destination', 'city'],
      message: 'The destination must differ from the origin.',
      when: () => true,
    })
    .refine(({ pickup_from: from, pickup_to: to }) => !areDates(from, to) || to >= from, {
      path: ['pickup_to'],
      message: 'The last day must not be before the first.',
      when: () => true,
    })
    .refine(
      (values) =>
        !areDates(values.pickup_from, values.pickup_to) ||
        values.pickup_to < values.pickup_from ||
        isStored(values) ||
        !isBeforeTodayUtc(values.pickup_to),
      {
        path: ['pickup_to'],
        message: 'The pickup window must not end in the past.',
        when: () => true,
      },
    )
}

function isSamePlace(a: ListingOutput['origin'], b: ListingOutput['origin']) {
  const known = [a, b].every(
    ({ city, country }) => typeof city === 'string' && typeof country === 'string',
  )
  return known && a.country === b.country && a.city.toLowerCase() === b.city.toLowerCase()
}

const areDates = (...dates: unknown[]) => dates.every((date) => typeof date === 'string')

/** In the order the form shows them, so focus goes to the first error. */
export const LISTING_FIELDS = [
  'kind',
  'load_type',
  'origin.city',
  'origin.country',
  'destination.city',
  'destination.country',
  'pickup_from',
  'pickup_to',
  'weight_kg',
  'volume_m3',
  'pallets',
  'loading_meters',
  'price_minor',
] as const satisfies FieldPath<ListingValues>[]

export const EMPTY_LISTING: ListingValues = {
  kind: 'CARGO',
  load_type: 'FTL',
  origin: { city: '', country: '' },
  destination: { city: '', country: '' },
  weight_kg: '',
  volume_m3: '',
  pallets: '',
  loading_meters: '',
  price_minor: '',
  pickup_from: '',
  pickup_to: '',
}

export function toFormValues(listing: Listing): ListingValues {
  const { kind, load_type, pickup_from, pickup_to } = listing
  return {
    kind,
    load_type,
    origin: { ...listing.origin },
    destination: { ...listing.destination },
    weight_kg: String(listing.weight_kg),
    volume_m3: listing.volume_m3 ?? '',
    pallets: listing.pallets == null ? '' : String(listing.pallets),
    loading_meters: listing.loading_meters ?? '',
    price_minor: toEuroInput(listing.price_minor ?? null),
    pickup_from,
    pickup_to,
  }
}
