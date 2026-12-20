import { useCancelListing } from '../../api/queries/listings.ts'
import { useListingOffers } from '../../api/queries/offers.ts'
import type { Listing } from '../../api/types.ts'
import { ButtonLink } from '../../ui/Button.tsx'
import { ConfirmAction } from '../../ui/ConfirmAction.tsx'
import styles from './listings.module.css'

type OwnerActionsProps = {
  listing: Listing
  onProblem: (message: string | undefined) => void
}

export function OwnerActions({ listing, onProblem }: OwnerActionsProps) {
  const cancel = useCancelListing(listing.id)
  const { data: offers } = useListingOffers(listing.id, { poll: true })
  const pending = offers?.items.filter((offer) => offer.status === 'PENDING').length

  return (
    <div className={styles.actions}>
      <ButtonLink to={`/listings/${listing.id}/edit`}>Edit</ButtonLink>
      <ConfirmAction
        label="Cancel listing"
        title="Cancel this listing?"
        confirmLabel="Cancel listing"
        run={() => cancel.mutateAsync()}
        onProblem={onProblem}
      >
        <p>It will close for good. {describeRejected(pending)}</p>
      </ConfirmAction>
    </div>
  )
}

function describeRejected(pending: number | undefined) {
  if (pending === undefined) return 'Any pending offers will be rejected.'
  if (pending === 0) return 'It has no pending offers.'
  return `${pending} pending ${pending === 1 ? 'offer' : 'offers'} will be rejected.`
}
