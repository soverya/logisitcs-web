import { Link } from 'react-router'
import { isNotAvailable } from '../../api/errors.ts'
import { useBookings } from '../../api/queries/bookings.ts'
import { useListing } from '../../api/queries/listings.ts'
import type { Booking, BookingStatus } from '../../api/types.ts'
import { formatDateRange, formatTimestamp } from '../../lib/dates.ts'
import { formatMoney } from '../../lib/money.ts'
import { useFilteredByStatus, useSeenWith } from '../../lib/status-history.ts'
import { useStatusParam } from '../../lib/status-param.ts'
import { useIdentity } from '../../session/session-context.ts'
import { ButtonLink } from '../../ui/Button.tsx'
import { DataState } from '../../ui/DataState.tsx'
import { Money } from '../../ui/Money.tsx'
import { StatusBadge } from '../../ui/StatusBadge.tsx'
import { StatusFilter } from '../../ui/StatusFilter.tsx'
import { statusWord } from '../../ui/statuses.ts'
import { Table } from '../../ui/Table.tsx'
import { Route } from '../listings/Route.tsx'
import styles from './bookings.module.css'
import { describeSide } from './side.ts'

const BOOKING_STATUSES: readonly BookingStatus[] = ['ACTIVE', 'COMPLETED', 'CANCELLED']

export function BookingsPage() {
  const [status, setStatus] = useStatusParam('status', [...BOOKING_STATUSES, 'ALL'], 'ACTIVE')
  return (
    <div className={styles.page}>
      <title>Bookings · Freight exchange</title>
      <h1>Bookings</h1>
      <div className={styles.filter}>
        <StatusFilter statuses={BOOKING_STATUSES} value={status} onChange={setStatus} />
      </div>
      <DataState query={useBookings()} label="bookings">
        {({ items }) => (
          <div className={styles.section}>
            <CancelledNotices bookings={items} />
            <BookingTable key={status} status={status} bookings={items} />
          </div>
        )}
      </DataState>
    </div>
  )
}

/** Tells the user about bookings the other company cancelled while the page was open. */
function CancelledNotices({ bookings }: { bookings: Booking[] }) {
  const { companyId } = useIdentity()
  const wasActive = useSeenWith(bookings, 'ACTIVE')
  const cancelled = bookings.filter(({ id, status }) => status === 'CANCELLED' && wasActive.has(id))
  return (
    <div role="status">
      {cancelled.map((booking) => (
        <p key={booking.id} className={styles.notice}>
          {`${describeSide(booking, companyId).counterpart.name} cancelled the booking for ${formatMoney(booking.price_minor)}. `}
          <Link to={`/bookings/${booking.id}`}>Open the booking</Link>
        </p>
      ))}
    </div>
  )
}

type BookingTableProps = { bookings: Booking[]; status: BookingStatus | 'ALL' }

function BookingTable({ bookings, status }: BookingTableProps) {
  const shown = useFilteredByStatus(bookings, status)
  if (shown.length === 0) {
    return (
      <>
        <h2>{status === 'ALL' ? 'No bookings yet' : `No ${statusWord(status)} bookings`}</h2>
        <p>Accepted offers appear here as bookings, both yours and those on your listings.</p>
        <div>
          <ButtonLink to="/">Go to Find listings</ButtonLink>
        </div>
      </>
    )
  }
  return (
    <Table
      caption="Bookings"
      columns={['Listing', 'Company', 'Pickup', 'Price', 'Status', 'Booked']}
    >
      {shown.map((booking) => (
        <BookingRow key={booking.id} booking={booking} />
      ))}
    </Table>
  )
}

function BookingRow({ booking }: { booking: Booking }) {
  const side = describeSide(booking, useIdentity().companyId)
  const { data, error } = useListing(booking.listing_id)
  const hidden = isNotAvailable(error)
  const listing = hidden ? undefined : data
  return (
    <tr>
      <th scope="row">
        <Link to={`/bookings/${booking.id}`}>
          {listing ? <Route listing={listing} /> : hidden ? 'Listing not available' : 'Booking'}
        </Link>
        <span className={styles.note}>{side.label}</span>
      </th>
      <td>{side.counterpart.name}</td>
      <td>{listing ? formatDateRange(listing.pickup_from, listing.pickup_to) : 'Not available'}</td>
      <td>
        <Money cents={booking.price_minor} />
      </td>
      <td>
        <StatusBadge status={booking.status} />
      </td>
      <td>{formatTimestamp(booking.created_at)}</td>
    </tr>
  )
}
