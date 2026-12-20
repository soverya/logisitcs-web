import { useOwnListings } from '../../api/queries/listings.ts'
import type { ListingStatus } from '../../api/types.ts'
import { useStatusParam } from '../../lib/status-param.ts'
import { ButtonLink } from '../../ui/Button.tsx'
import { STATUSES, statusWord } from '../../ui/statuses.ts'
import { Tabs } from '../../ui/Tabs.tsx'
import styles from './listings.module.css'
import { PagedListings } from './PagedListings.tsx'

const OWN_STATUSES: ListingStatus[] = ['OPEN', 'BOOKED', 'COMPLETED', 'CANCELLED']
const TABS = OWN_STATUSES.map((value) => ({ value, label: STATUSES[value].label }))

const EMPTY_HINTS: Record<ListingStatus, string> = {
  OPEN: 'Listings your company posts appear here.',
  BOOKED: 'A listing moves here when you accept an offer on it.',
  COMPLETED: 'A listing moves here when you complete its booking.',
  CANCELLED: 'Listings you cancel are kept here.',
}

export function MyListingsPage() {
  const [status, setStatus] = useStatusParam('status', OWN_STATUSES, 'OPEN')
  const word = statusWord(status)
  return (
    <div className={styles.page}>
      <title>My listings · Freight exchange</title>
      <h1>My listings</h1>
      <div>
        <Tabs label="Listing status" tabs={TABS} value={status} onChange={setStatus}>
          <div className={styles.tabPanel}>
            <PagedListings
              pages={useOwnListings(status)}
              caption={`My ${word} listings`}
              ended={`Every ${word} listing is shown.`}
              empty={
                <>
                  <h2>No {word} listings</h2>
                  <p>{EMPTY_HINTS[status]}</p>
                  {status === 'OPEN' && (
                    <ButtonLink to="/listings/new?kind=CARGO">Post a listing</ButtonLink>
                  )}
                </>
              }
            />
          </div>
        </Tabs>
      </div>
    </div>
  )
}
