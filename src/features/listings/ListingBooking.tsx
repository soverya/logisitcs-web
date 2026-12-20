import { useBookings } from '../../api/queries/bookings.ts'
import type { Listing } from '../../api/types.ts'
import { ButtonLink } from '../../ui/Button.tsx'
import { DataState, RowsPlaceholder } from '../../ui/DataState.tsx'
import styles from './listings.module.css'

/** Leads from a booked listing to its booking, for the two companies in it. */
export function ListingBooking({ listing, isOwner }: { listing: Listing; isOwner: boolean }) {
  return (
    <DataState
      query={useBookings()}
      label="the booking"
      placeholder={<RowsPlaceholder count={1} />}
    >
      {({ items }) => {
        const booking = items.find(
          ({ listing_id, status }) => listing_id === listing.id && status === 'ACTIVE',
        )
        return (
          <div className={styles.actions}>
            {isOwner && <p>To cancel this listing, cancel its booking first.</p>}
            {booking && <ButtonLink to={`/bookings/${booking.id}`}>View booking</ButtonLink>}
          </div>
        )
      }}
    </DataState>
  )
}
