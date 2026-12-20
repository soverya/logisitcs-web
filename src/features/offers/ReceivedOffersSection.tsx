import { useState } from 'react'
import { ApiError, errorMessage } from '../../api/errors.ts'
import { useAcceptOffer, useDeclineOffer, useListingOffers } from '../../api/queries/offers.ts'
import type { Listing, Offer, OfferStatus } from '../../api/types.ts'
import { formatTimestamp } from '../../lib/dates.ts'
import { formatMoney } from '../../lib/money.ts'
import { useFilteredByStatus } from '../../lib/status-history.ts'
import { useStatusParam } from '../../lib/status-param.ts'
import { useIdentity } from '../../session/session-context.ts'
import { ButtonLink } from '../../ui/Button.tsx'
import { CompanyLabel } from '../../ui/CompanyLabel.tsx'
import { ConfirmAction } from '../../ui/ConfirmAction.tsx'
import { DataState } from '../../ui/DataState.tsx'
import { Money } from '../../ui/Money.tsx'
import { StatusBadge } from '../../ui/StatusBadge.tsx'
import { StatusFilter } from '../../ui/StatusFilter.tsx'
import { statusWord } from '../../ui/statuses.ts'
import { Table } from '../../ui/Table.tsx'
import { isPickupPassed } from '../listings/describe.ts'
import { OFFER_STATUSES } from './offer-statuses.ts'
import styles from './offers.module.css'

type SectionProps = {
  listing: Listing
  onProblem: (message: string | undefined) => void
}

/** The offers other companies made on the company's own listing. */
export function ReceivedOffersSection({ listing, onProblem }: SectionProps) {
  const isOpen = listing.status === 'OPEN'
  const query = useListingOffers(listing.id, { poll: isOpen })
  return (
    <section className={styles.section}>
      <h2>Offers</h2>
      <DataState
        query={query}
        label="offers"
        isEmpty={({ items }) => items.length === 0}
        empty={
          <>
            <NewOffers offers={[]} />
            {isOpen ? (
              <p>Offers appear here as companies bid. The list refreshes on its own.</p>
            ) : (
              <p>This listing received no offers.</p>
            )}
          </>
        }
      >
        {({ items }) => <ReceivedOffers listing={listing} offers={items} onProblem={onProblem} />}
      </DataState>
    </section>
  )
}

type ReceivedOffersProps = SectionProps & { offers: Offer[] }

function ReceivedOffers({ offers, ...props }: ReceivedOffersProps) {
  const [status, setStatus] = useStatusParam('offers', [...OFFER_STATUSES, 'ALL'], 'ALL')
  return (
    <div className={styles.section}>
      <NewOffers offers={offers} />
      <div className={styles.filter}>
        <StatusFilter statuses={OFFER_STATUSES} value={status} onChange={setStatus} />
      </div>
      <OfferTable key={status} status={status} offers={offers} {...props} />
    </div>
  )
}

/** Announces pending offers that arrive while the page is open. */
function NewOffers({ offers }: { offers: Offer[] }) {
  const [known] = useState(() => new Set(offers.map((offer) => offer.id)))
  const arrived = offers.filter((offer) => offer.status === 'PENDING' && !known.has(offer.id))
  return (
    <div role="status">
      {arrived.map((offer) => (
        <p key={offer.id} className={styles.notice}>
          {`New offer: ${formatMoney(offer.price_minor)} from ${offer.offerer_company.name}`}
        </p>
      ))}
    </div>
  )
}

function OfferTable({
  listing,
  offers,
  status,
  onProblem,
}: ReceivedOffersProps & { status: OfferStatus | 'ALL' }) {
  const { companyId } = useIdentity()
  const shown = useFilteredByStatus(offers, status)
  if (shown.length === 0) return <p>No {status === 'ALL' ? '' : statusWord(status)} offers.</p>
  return (
    <Table
      caption="Offers on this listing"
      columns={['Company', 'Price', 'Status', 'Received', 'Actions']}
    >
      {shown.map((offer) => (
        <tr key={offer.id}>
          <th scope="row">
            <CompanyLabel company={offer.offerer_company} ownId={companyId} />
          </th>
          <td>
            <Money cents={offer.price_minor} />
            <PriceDifference price={offer.price_minor} askingPrice={listing.price_minor ?? null} />
          </td>
          <td>
            <StatusBadge status={offer.status} />
          </td>
          <td>{formatTimestamp(offer.created_at)}</td>
          <td>
            <OfferActions listing={listing} offer={offer} offers={offers} onProblem={onProblem} />
          </td>
        </tr>
      ))}
    </Table>
  )
}

type PriceDifferenceProps = { price: number; askingPrice: number | null }

function PriceDifference({ price, askingPrice }: PriceDifferenceProps) {
  if (askingPrice === null) return null
  const difference = price - askingPrice
  const text =
    difference === 0
      ? 'Same as the asking price'
      : `${formatMoney(Math.abs(difference))} ${difference < 0 ? 'below' : 'above'} the asking price`
  return <span className={styles.note}>{text}</span>
}

function OfferActions({
  listing,
  offer,
  offers,
  onProblem,
}: ReceivedOffersProps & { offer: Offer }) {
  const accept = useAcceptOffer()
  const decline = useDeclineOffer()
  const company = offer.offerer_company.name
  const price = formatMoney(offer.price_minor)

  if (offer.booking_id) {
    return <ButtonLink to={`/bookings/${offer.booking_id}`}>View booking</ButtonLink>
  }
  if (offer.status !== 'PENDING' || listing.status !== 'OPEN') return null

  const others = offers.filter(({ id, status }) => status === 'PENDING' && id !== offer.id).length
  return (
    <div className={styles.actions}>
      {!isPickupPassed(listing) && (
        <ConfirmAction
          label="Accept"
          aria-label={`Accept offer from ${company}`}
          title="Accept this offer?"
          confirmLabel="Accept offer"
          run={() => accept.mutateAsync(offer.id)}
          onProblem={onProblem}
          explain={explainAcceptRefusal}
        >
          <p>
            The listing will be booked with {company} for {price}. {describeOthers(others)}
          </p>
        </ConfirmAction>
      )}
      <ConfirmAction
        label="Decline"
        aria-label={`Decline offer from ${company}`}
        title="Decline this offer?"
        confirmLabel="Decline offer"
        run={() => decline.mutateAsync(offer.id)}
        onProblem={onProblem}
      >
        <p>
          The offer of {price} from {company} will be closed. Your listing stays open for other
          offers.
        </p>
      </ConfirmAction>
    </div>
  )
}

function describeOthers(count: number) {
  if (count === 0) return 'There are no other pending offers.'
  if (count === 1) return 'The other pending offer will be rejected.'
  return `The other ${count} pending offers will be rejected.`
}

function explainAcceptRefusal(error: unknown) {
  const code = error instanceof ApiError ? error.code : ''
  if (code === 'listing_not_open' || code === 'offer_not_pending') {
    return 'The listing or the offer changed before the accept went through. The current state is shown.'
  }
  if (code === 'listing_expired') {
    return 'The pickup window of this listing has passed. Edit the dates to accept offers again.'
  }
  return errorMessage(error)
}
