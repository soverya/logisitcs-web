import type { Listing, ListingKind, LoadType } from '../../api/types.ts'
import { countryName } from '../../lib/countries.ts'
import { isBeforeTodayUtc } from '../../lib/dates.ts'
import { formatDecimal } from '../../lib/decimals.ts'
import { LOCALE } from '../../lib/locale.ts'

export const KIND_LABELS: Record<ListingKind, string> = { CARGO: 'Cargo', CAPACITY: 'Capacity' }

export const LOAD_LABELS: Record<LoadType, string> = { FTL: 'Full load', LTL: 'Part load' }

export const describePlace = ({ city, country }: Listing['origin']) =>
  `${city}, ${countryName(country)}`

export const describeRoute = ({ origin, destination }: Listing) =>
  `${describePlace(origin)} to ${describePlace(destination)}`

export const describeWeight = (kg: number) => `${kg.toLocaleString(LOCALE)} kg`

export function describeSize({ weight_kg, pallets, loading_meters }: Listing): string {
  const parts = [describeWeight(weight_kg)]
  if (pallets != null) parts.push(`${pallets} ${pallets === 1 ? 'pallet' : 'pallets'}`)
  if (loading_meters != null) parts.push(`${formatDecimal(loading_meters)} m`)
  return parts.join(', ')
}

/** An open listing that can no longer take offers. */
export const isPickupPassed = ({ status, pickup_to }: Listing) =>
  status === 'OPEN' && isBeforeTodayUtc(pickup_to)
