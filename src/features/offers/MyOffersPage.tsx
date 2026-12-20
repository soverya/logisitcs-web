import { useId, useState } from 'react'
import { Link } from 'react-router'
import { isNotAvailable } from '../../api/errors.ts'
import { useListing } from '../../api/queries/listings.ts'
import { useOwnOffers } from '../../api/queries/offers.ts'
import type { Offer, OfferStatus } from '../../api/types.ts'
import { formatTimestamp } from '../../lib/dates.ts'
import { formatMoney } from '../../lib/money.ts'
import { useFilteredByStatus, useSeenWith } from '../../lib/status-history.ts'
import { useStatusParam } from '../../lib/status-param.ts'
import { ButtonLink } from '../../ui/Button.tsx'
import { DataState } from '../../ui/DataState.tsx'
import { Money } from '../../ui/Money.tsx'
import { Problem } from '../../ui/Problem.tsx'
import { StatusBadge } from '../../ui/StatusBadge.tsx'
import { StatusFilter } from '../../ui/StatusFilter.tsx'
import { statusWord } from '../../ui/statuses.ts'
import { Table } from '../../ui/Table.tsx'
import { Route } from '../listings/Route.tsx'
import { OFFER_STATUSES } from './offer-statuses.ts'
import styles from './offers.module.css'
import { WithdrawAction } from './WithdrawAction.tsx'

type OnProblem = (message: string | undefined) => void

export function MyOffersPage() {
  const [status, setStatus] = useStatusParam('status', [...OFFER_STATUSES, 'ALL'], 'PENDING')
  const [problem, setProblem] = useState<string>()
  return (
    <div className={styles.page}>
      <title>My offers · Freight exchange</title>
      <h1>My offers</h1>
      <Problem message={problem} />
      <div className={styles.filter}>
        <StatusFilter statuses={OFFER_STATUSES} value={status} onChange={setStatus} />
      </div>
      <DataState query={useOwnOffers()} label="offers">
        {({ items }) => (
          <div className={styles.section}>
            <AcceptedNotices offers={items} />
            <OfferTable key={status} status={status} offers={items} onProblem={setProblem} />
          </div>
        )}
      </DataState>
    </div>
  )
}

/** Tells the user about offers that were accepted while the page was open. */
function AcceptedNotices({ offers }: { offers: Offer[] }) {
  const wasPending = useSeenWith(offers, 'PENDING')
  const accepted = offers.filter(({ id, status }) => status === 'ACCEPTED' && wasPending.has(id))
  return (
    <div role="status">
      {accepted.map((offer) => (
        <p key={offer.id} className={styles.notice}>
          {`Your offer of ${formatMoney(offer.price_minor)} was accepted. `}
          {offer.booking_id && <Link to={`/bookings/${offer.booking_id}`}>View booking</Link>}
        </p>
      ))}
    </div>
  )
}

type OfferTableProps = { offers: Offer[]; status: OfferStatus | 'ALL'; onProblem: OnProblem }

function OfferTable({ offers, status, onProblem }: OfferTableProps) {
  const shown = useFilteredByStatus(offers, status)
  if (shown.length === 0) {
    return (
      <>
        <h2>{status === 'ALL' ? 'No offers yet' : `No ${statusWord(status)} offers`}</h2>
        <p>Offers your company makes on listings appear here.</p>
        <div>
          <ButtonLink to="/">Go to Find listings</ButtonLink>
        </div>
      </>
    )
  }
  return (
    <Table caption="My offers" columns={['Listing', 'Price', 'Status', 'Sent', 'Actions']}>
      {shown.map((offer) => (
        <OfferRow key={offer.id} offer={offer} onProblem={onProblem} />
      ))}
    </Table>
  )
}

function OfferRow({ offer, onProblem }: { offer: Offer; onProblem: OnProblem }) {
  const listingId = useId()
  return (
    <tr>
      <th scope="row" id={listingId}>
        <ListingLink id={offer.listing_id} />
      </th>
      <td>
        <Money cents={offer.price_minor} />
      </td>
      <td>
        <StatusBadge status={offer.status} />
        {offer.status === 'REJECTED' && (
          <span className={`${styles.note} ${styles.explain}`}>
            Closed because another offer was accepted or the listing was cancelled.
          </span>
        )}
      </td>
      <td>{formatTimestamp(offer.created_at)}</td>
      <td>
        {offer.status === 'PENDING' && (
          <WithdrawAction offer={offer} onProblem={onProblem} describedBy={listingId} />
        )}
        {offer.booking_id && (
          <ButtonLink to={`/bookings/${offer.booking_id}`}>View booking</ButtonLink>
        )}
      </td>
    </tr>
  )
}

function ListingLink({ id }: { id: string }) {
  const { data: listing, error } = useListing(id)
  if (isNotAvailable(error)) return 'Listing not available'
  if (listing) {
    return (
      <Link to={`/listings/${id}`}>
        <Route listing={listing} />
      </Link>
    )
  }
  return error ? 'Could not load the listing' : 'Loading the listing'
}
