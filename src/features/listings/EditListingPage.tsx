import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ApiError, isNotAvailable } from '../../api/errors.ts'
import { useListing, useUpdateListing } from '../../api/queries/listings.ts'
import type { Listing } from '../../api/types.ts'
import { useFormDraft } from '../../lib/drafts.ts'
import { showSubmitError } from '../../lib/form-errors.ts'
import { useIdentity } from '../../session/session-context.ts'
import { Button, ButtonLink } from '../../ui/Button.tsx'
import { DataState } from '../../ui/DataState.tsx'
import { NotAvailable } from '../../ui/NotAvailable.tsx'
import { StatusBadge } from '../../ui/StatusBadge.tsx'
import { describeRoute } from './describe.ts'
import { ListingForm } from './ListingForm.tsx'
import {
  LISTING_FIELDS,
  toFormValues,
  type ListingOutput,
  type ListingValues,
} from './listing-schema.ts'
import styles from './listings.module.css'
import { useListingForm } from './use-listing-form.ts'

export function EditListingPage() {
  const { id = '' } = useParams()
  const query = useListing(id)
  if (isNotAvailable(query.error)) {
    return <NotAvailable title="Listing not available" to="/" linkLabel="Find listings" />
  }
  return (
    <DataState query={query} label="this listing">
      {(listing) => <EditListing key={listing.id} listing={listing} />}
    </DataState>
  )
}

function EditListing({ listing }: { listing: Listing }) {
  const { companyId } = useIdentity()
  // Decided once: a listing that is booked while being edited keeps its form, with the input.
  const [editable] = useState(listing.company_id === companyId && listing.status === 'OPEN')
  return (
    <div className={styles.page}>
      <title>Edit listing · Freight exchange</title>
      <div className={styles.heading}>
        <h1>Edit listing</h1>
        <StatusBadge status={listing.status} />
      </div>
      <p>{describeRoute(listing)}</p>
      {editable ? (
        <EditForm listing={listing} />
      ) : (
        <>
          <p>This listing cannot be edited. Only its own company can, while it is open.</p>
          <BackToListing id={listing.id} />
        </>
      )}
    </div>
  )
}

function EditForm({ listing }: { listing: Listing }) {
  const navigate = useNavigate()
  const update = useUpdateListing(listing.id)
  const [stored] = useState(listing)
  const [initial] = useState(() => toFormValues(listing))
  const [refused, setRefused] = useState(false)
  const form = useListingForm(initial, stored)
  const draft = useFormDraft(form, `listing:${listing.id}`, LISTING_FIELDS)
  const closed = refused || listing.status !== 'OPEN'

  async function submit(values: ListingOutput) {
    const changes = changedFields(values, form.getValues(), initial)
    try {
      if (Object.keys(changes).length > 0) await update.mutateAsync(changes)
      draft.clear()
      await navigate(`/listings/${listing.id}`)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'listing_not_open') {
        draft.clear()
        setRefused(true)
      } else {
        showSubmitError(form, error, LISTING_FIELDS)
      }
    }
  }

  return (
    <>
      <div role="status">
        {closed && (
          <p>
            This listing is no longer open, so it can no longer be edited. Your input below was not
            saved.
          </p>
        )}
      </div>
      <ListingForm
        form={form}
        onSubmit={closed ? () => Promise.resolve() : submit}
        onDiscardDraft={draft.restored && !closed ? draft.discard : undefined}
        actions={
          <>
            {!closed && (
              <Button type="submit" variant="primary" busy={form.formState.isSubmitting}>
                Save changes
              </Button>
            )}
            <BackToListing id={listing.id} />
          </>
        }
      />
    </>
  )
}

const BackToListing = ({ id }: { id: string }) => (
  <ButtonLink to={`/listings/${id}`}>Back to listing</ButtonLink>
)

/** Only what the user changed. A cleared optional field is `null`, which removes it. */
function changedFields(values: ListingOutput, input: ListingValues, initial: ListingValues) {
  const changed = Object.entries(values).filter(([key]) => {
    const name = key as keyof ListingValues
    return JSON.stringify(input[name]) !== JSON.stringify(initial[name])
  })
  return Object.fromEntries(changed) as Partial<ListingOutput>
}
