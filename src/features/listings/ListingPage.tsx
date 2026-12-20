import { useState } from 'react'
import { useParams } from 'react-router'
import { isNotAvailable } from '../../api/errors.ts'
import { useListing } from '../../api/queries/listings.ts'
import type { Listing } from '../../api/types.ts'
import { useIdentity } from '../../session/session-context.ts'
import { DataState } from '../../ui/DataState.tsx'
import { NotAvailable } from '../../ui/NotAvailable.tsx'
import { Problem } from '../../ui/Problem.tsx'
import { StatusBadge } from '../../ui/StatusBadge.tsx'
import { OwnOfferSection } from '../offers/OwnOfferSection.tsx'
import { ReceivedOffersSection } from '../offers/ReceivedOffersSection.tsx'
import { describeRoute, isPickupPassed } from './describe.ts'
import { ListingBooking } from './ListingBooking.tsx'
import { ListingFacts } from './ListingFacts.tsx'
import styles from './listings.module.css'
import { OwnerActions } from './OwnerActions.tsx'

export function ListingPage() {
  const { id = '' } = useParams()
  return <ListingView key={id} id={id} />
}

function ListingView({ id }: { id: string }) {
  const query = useListing(id)
  // Kept outside the listing: an action may be refused because the listing is no longer visible.
  const [problem, setProblem] = useState<string>()

  return (
    <div className={styles.page}>
      <Problem message={problem} />
      {isNotAvailable(query.error) ? (
        <NotAvailable title="Listing not available" to="/" linkLabel="Find listings" />
      ) : (
        <DataState query={query} label="this listing">
          {(listing) => <ListingDetail listing={listing} onProblem={setProblem} />}
        </DataState>
      )}
    </div>
  )
}

type ListingDetailProps = {
  listing: Listing
  onProblem: (message: string | undefined) => void
}

function ListingDetail({ listing, onProblem }: ListingDetailProps) {
  const isOwner = listing.company_id === useIdentity().companyId
  const isOpen = listing.status === 'OPEN'
  return (
    <article className={styles.page}>
      <title>{`${describeRoute(listing)} · Freight exchange`}</title>
      <div className={styles.heading}>
        <h1>{describeRoute(listing)}</h1>
        <div role="status" data-testid="listing-status">
          <StatusBadge status={listing.status} />
        </div>
        {isPickupPassed(listing) && <p>Pickup window passed</p>}
      </div>
      {isOwner && isOpen && <OwnerActions listing={listing} onProblem={onProblem} />}
      {listing.status === 'BOOKED' && <ListingBooking listing={listing} isOwner={isOwner} />}
      <ListingFacts listing={listing} />
      {isOwner && <ReceivedOffersSection listing={listing} onProblem={onProblem} />}
      {!isOwner && isOpen && <OwnOfferSection listing={listing} onProblem={onProblem} />}
    </article>
  )
}
