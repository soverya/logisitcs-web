import type { Listing } from '../../api/types.ts'
import { describePlace } from './describe.ts'

export function Route({ listing }: { listing: Pick<Listing, 'origin' | 'destination'> }) {
  return (
    <>
      {describePlace(listing.origin)} <span className="visually-hidden">to</span>
      <span aria-hidden="true">→</span> {describePlace(listing.destination)}
    </>
  )
}
