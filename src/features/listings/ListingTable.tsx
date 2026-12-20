import { Link } from 'react-router'
import type { Listing } from '../../api/types.ts'
import { formatDateRange } from '../../lib/dates.ts'
import { useIdentity } from '../../session/session-context.ts'
import { Money } from '../../ui/Money.tsx'
import { Table } from '../../ui/Table.tsx'
import { describeSize, isPickupPassed, KIND_LABELS, LOAD_LABELS } from './describe.ts'
import styles from './ListingTable.module.css'
import { Route } from './Route.tsx'

type ListingTableProps = {
  caption: string
  listings: Listing[]
  /** Mark the company's own listings among those of others. */
  markOwn?: boolean
}

export function ListingTable({ caption, listings, markOwn = false }: ListingTableProps) {
  const { companyId } = useIdentity()
  return (
    <Table caption={caption} columns={['Route', 'Type', 'Pickup', 'Load', 'Price']}>
      {listings.map((listing) => (
        <tr key={listing.id}>
          <th scope="row">
            <Link to={`/listings/${listing.id}`}>
              <Route listing={listing} />
            </Link>
            {markOwn && listing.company_id === companyId && (
              <span className={styles.own}>Your listing</span>
            )}
          </th>
          <td>
            {KIND_LABELS[listing.kind]}, {LOAD_LABELS[listing.load_type].toLowerCase()}
          </td>
          <td>
            {formatDateRange(listing.pickup_from, listing.pickup_to)}
            {isPickupPassed(listing) && <span className={styles.note}>Pickup window passed</span>}
          </td>
          <td>{describeSize(listing)}</td>
          <td>
            <Money cents={listing.price_minor ?? null} />
          </td>
        </tr>
      ))}
    </Table>
  )
}
