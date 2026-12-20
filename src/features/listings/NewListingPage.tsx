import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useCreateListing } from '../../api/queries/listings.ts'
import type { ListingCreate } from '../../api/types.ts'
import { useFormDraft } from '../../lib/drafts.ts'
import { showSubmitError } from '../../lib/form-errors.ts'
import { Button } from '../../ui/Button.tsx'
import { ListingForm } from './ListingForm.tsx'
import { EMPTY_LISTING, LISTING_FIELDS, type ListingOutput } from './listing-schema.ts'
import styles from './listings.module.css'
import { useListingForm } from './use-listing-form.ts'

// The kind lives in the URL, so it is not part of the draft.
const DRAFT_FIELDS = LISTING_FIELDS.filter((field) => field !== 'kind')

export function NewListingPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const create = useCreateListing()
  const kind = params.get('kind') === 'CAPACITY' ? 'CAPACITY' : 'CARGO'
  const form = useListingForm({ ...EMPTY_LISTING, kind })
  const draft = useFormDraft(form, 'new-listing', DRAFT_FIELDS)

  // "Post cargo" and "Post capacity" stay in the top bar while this form is open.
  const { resetField } = form
  useEffect(() => resetField('kind', { defaultValue: kind }), [kind, resetField])

  async function submit(values: ListingOutput) {
    try {
      const listing = await create.mutateAsync(withoutEmpty(values))
      draft.clear()
      await navigate(`/listings/${listing.id}`)
    } catch (error) {
      showSubmitError(form, error, LISTING_FIELDS)
    }
  }

  const title = kind === 'CARGO' ? 'Post cargo' : 'Post capacity'
  return (
    <div className={styles.page}>
      <title>{`${title} · Freight exchange`}</title>
      <h1>{title}</h1>
      <ListingForm
        form={form}
        onSubmit={submit}
        onKindChange={(next) => setParams({ kind: next }, { replace: true })}
        onDiscardDraft={draft.restored ? draft.discard : undefined}
        actions={
          <Button type="submit" variant="primary" busy={form.formState.isSubmitting}>
            Post listing
          </Button>
        }
      />
    </div>
  )
}

const withoutEmpty = (values: ListingOutput) =>
  Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null)) as ListingCreate
