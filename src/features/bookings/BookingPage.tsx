import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { isNotAvailable } from '../../api/errors.ts'
import { useBookings, useCancelBooking, useCompleteBooking } from '../../api/queries/bookings.ts'
import { useListing } from '../../api/queries/listings.ts'
import type { Booking } from '../../api/types.ts'
import { formatTimestamp } from '../../lib/dates.ts'
import { useIdentity } from '../../session/session-context.ts'
import { ConfirmAction } from '../../ui/ConfirmAction.tsx'
import { DataState } from '../../ui/DataState.tsx'
import { Money } from '../../ui/Money.tsx'
import { NotAvailable } from '../../ui/NotAvailable.tsx'
import { Problem } from '../../ui/Problem.tsx'
import { StatusBadge } from '../../ui/StatusBadge.tsx'
import { ListingFacts } from '../listings/ListingFacts.tsx'
import { Route } from '../listings/Route.tsx'
import styles from './bookings.module.css'
import { describeSide } from './side.ts'

export function BookingPage() {
  const { id = '' } = useParams()
  return (
    <DataState query={useBookings()} label="this booking">
      {({ items }) => {
        const booking = items.find((item) => item.id === id)
        return booking ? (
          <BookingDetail key={id} booking={booking} />
        ) : (
          <NotAvailable title="Booking not available" to="/bookings" linkLabel="All bookings" />
        )
      }}
    </DataState>
  )
}

function BookingDetail({ booking }: { booking: Booking }) {
  const side = describeSide(booking, useIdentity().companyId)
  const [problem, setProblem] = useState<string>()
  const cancel = useCancelBooking()
  const complete = useCompleteBooking()
  return (
    <article className={styles.page}>
      <title>Booking · Freight exchange</title>
      <Problem message={problem} />
      <div className={styles.heading}>
        <h1>Booking with {side.counterpart.name}</h1>
        <div role="status" data-testid="booking-status">
          <StatusBadge status={booking.status} />
        </div>
      </div>
      <p>{side.label}</p>
      <dl className={styles.facts}>
        <div>
          <dt>Agreed price</dt>
          <dd>
            <Money cents={booking.price_minor} />
          </dd>
        </div>
        <div>
          <dt>Booked</dt>
          <dd>{formatTimestamp(booking.created_at)}</dd>
        </div>
      </dl>
      {booking.status === 'ACTIVE' && (
        <div className={styles.actions}>
          {side.isOwner && (
            <ConfirmAction
              label="Complete booking"
              variant="primary"
              title="Complete this booking?"
              confirmLabel="Complete booking"
              run={() => complete.mutateAsync(booking.id)}
              onProblem={setProblem}
            >
              <p>The booking and its listing will both be marked completed. This is final.</p>
            </ConfirmAction>
          )}
          <ConfirmAction
            label="Cancel booking"
            title="Cancel this booking?"
            confirmLabel="Cancel booking"
            run={() => cancel.mutateAsync(booking.id)}
            onProblem={setProblem}
          >
            <p>
              The listing will reopen for new offers. Offers that were rejected when it was booked
              stay rejected.
            </p>
          </ConfirmAction>
        </div>
      )}
      <BookedListing id={booking.listing_id} />
    </article>
  )
}

function BookedListing({ id }: { id: string }) {
  const query = useListing(id)
  return (
    <section className={styles.section}>
      <h2>Listing</h2>
      {isNotAvailable(query.error) ? (
        <p>Listing not available</p>
      ) : (
        <DataState query={query} label="the listing">
          {(listing) => (
            <div className={styles.section}>
              <p>
                <Link to={`/listings/${id}`}>
                  <Route listing={listing} />
                </Link>
              </p>
              <ListingFacts listing={listing} />
            </div>
          )}
        </DataState>
      )}
    </section>
  )
}
