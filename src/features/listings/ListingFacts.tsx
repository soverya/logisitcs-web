import type { Listing } from '../../api/types.ts'
import { formatDateRange, formatTimestamp } from '../../lib/dates.ts'
import { formatDecimal } from '../../lib/decimals.ts'
import { useIdentity } from '../../session/session-context.ts'
import { CompanyLabel } from '../../ui/CompanyLabel.tsx'
import { Money } from '../../ui/Money.tsx'
import { describePlace, describeWeight, KIND_LABELS, LOAD_LABELS } from './describe.ts'
import styles from './listings.module.css'

const NOT_GIVEN = 'Not given'

export function ListingFacts({ listing }: { listing: Listing }) {
  const { companyId } = useIdentity()
  return (
    <dl className={styles.facts}>
      <div>
        <dt>Asking price</dt>
        <dd>
          <Money cents={listing.price_minor ?? null} />
        </dd>
      </div>
      <div>
        <dt>Pickup</dt>
        <dd>{formatDateRange(listing.pickup_from, listing.pickup_to)}</dd>
      </div>
      <div>
        <dt>Company</dt>
        <dd>
          <CompanyLabel company={listing.company} ownId={companyId} />
        </dd>
      </div>
      <div>
        <dt>Origin</dt>
        <dd>{describePlace(listing.origin)}</dd>
      </div>
      <div>
        <dt>Destination</dt>
        <dd>{describePlace(listing.destination)}</dd>
      </div>
      <div>
        <dt>Type</dt>
        <dd>
          {KIND_LABELS[listing.kind]}, {LOAD_LABELS[listing.load_type].toLowerCase()}
        </dd>
      </div>
      <div>
        <dt>Weight</dt>
        <dd>{describeWeight(listing.weight_kg)}</dd>
      </div>
      <div>
        <dt>Volume</dt>
        <dd>{listing.volume_m3 ? `${formatDecimal(listing.volume_m3)} m³` : NOT_GIVEN}</dd>
      </div>
      <div>
        <dt>Pallets</dt>
        <dd>{listing.pallets ?? NOT_GIVEN}</dd>
      </div>
      <div>
        <dt>Loading metres</dt>
        <dd>{listing.loading_meters ? `${formatDecimal(listing.loading_meters)} m` : NOT_GIVEN}</dd>
      </div>
      <div>
        <dt>Posted</dt>
        <dd>{formatTimestamp(listing.created_at)}</dd>
      </div>
    </dl>
  )
}
