import { z } from 'zod'
import { COUNTRIES } from '../../lib/countries.ts'
import {
  choiceField,
  cityField,
  dateField,
  integerField,
  priceField,
} from '../../lib/form-fields.ts'

const codes = COUNTRIES.map((country) => country.code)
const country = () => choiceField(codes, 'Choose a country.')

export const filterSchema = z
  .object({
    origin_country: country(),
    origin_city: cityField(),
    destination_country: country(),
    destination_city: cityField(),
    kind: choiceField(['CARGO', 'CAPACITY'], 'Choose a kind.'),
    load_type: choiceField(['FTL', 'LTL'], 'Choose a load type.'),
    max_price: priceField(),
    min_weight_kg: integerField(1_000_000),
    max_weight_kg: integerField(1_000_000),
    date_from: dateField(),
    date_to: dateField(),
  })
  .refine((filters) => isOrdered(filters.min_weight_kg, filters.max_weight_kg), {
    path: ['max_weight_kg'],
    message: 'The maximum weight must not be below the minimum.',
    when: () => true,
  })
  .refine((filters) => isOrdered(filters.date_from, filters.date_to), {
    path: ['date_to'],
    message: 'The end date must not be before the start date.',
    when: () => true,
  })

/** True unless both ends are valid and reversed; an invalid end has its own message. */
function isOrdered(low: unknown, high: unknown) {
  if (typeof low === 'number' && typeof high === 'number') return low <= high
  if (typeof low === 'string' && typeof high === 'string') return low <= high
  return true
}

/** The filters as the form and the URL hold them: text, empty when unset. */
export type FilterValues = z.input<typeof filterSchema>

export const FILTER_NAMES = Object.keys(filterSchema.shape) as (keyof FilterValues)[]

export const NO_FILTERS = Object.fromEntries(FILTER_NAMES.map((name) => [name, ''])) as FilterValues

export const SORTS = [
  { value: 'pickup_from:asc', label: 'Pickup, earliest first' },
  { value: 'pickup_from:desc', label: 'Pickup, latest first' },
  { value: 'price_minor:asc', label: 'Price, lowest first' },
  { value: 'price_minor:desc', label: 'Price, highest first' },
  { value: 'created_at:desc', label: 'Newest first' },
  { value: 'created_at:asc', label: 'Oldest first' },
] as const

const DEFAULT_SORT = SORTS[0].value
export type Sort = (typeof SORTS)[number]['value']

/** Reads the search from the URL, leaving out anything invalid. */
export function readSearch(params: URLSearchParams) {
  const values = { ...NO_FILTERS }
  for (const name of FILTER_NAMES) {
    const value = params.get(name) ?? ''
    if (filterSchema.shape[name].safeParse(value).success) values[name] = value
  }
  if (!filterSchema.safeParse(values).success) {
    Object.assign(values, { min_weight_kg: '', max_weight_kg: '', date_from: '', date_to: '' })
  }

  const asked = `${params.get('sort')}:${params.get('direction') ?? 'asc'}`
  const sort = SORTS.find(({ value }) => value === asked)?.value ?? DEFAULT_SORT
  return { values, sort }
}

/** The URL parameters for a search. Defaults are left out. */
export function writeSearch(values: FilterValues, sort: Sort): Record<string, string> {
  const filters = FILTER_NAMES.map((name) => [name, values[name].trim()] as const)
  return {
    ...Object.fromEntries(filters.filter(([, value]) => value !== '')),
    ...(sort === DEFAULT_SORT ? {} : sortParams(sort)),
  }
}

/** The query parameters the API expects for a search. */
export function toApiParams(values: FilterValues, sort: Sort): Record<string, string | number> {
  const { max_price: max_price_minor, ...filters } = filterSchema.parse(values)
  const { min_weight_kg, max_weight_kg, date_from, date_to, ...first } = filters
  const all = { ...first, max_price_minor, min_weight_kg, max_weight_kg, date_from, date_to }
  const set = Object.entries(all).filter((entry): entry is [string, string | number] => {
    return entry[1] !== null
  })
  return { ...Object.fromEntries(set), ...sortParams(sort) }
}

function sortParams(value: Sort) {
  const [sort = '', direction = ''] = value.split(':')
  return { sort, direction }
}
