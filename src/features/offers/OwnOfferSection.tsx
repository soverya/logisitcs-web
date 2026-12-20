import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { errorMessage, isStaleItemError } from '../../api/errors.ts'
import { isOwnListingError, useMakeOffer, useOwnPendingOffers } from '../../api/queries/offers.ts'
import type { Listing } from '../../api/types.ts'
import { useFormDraft } from '../../lib/drafts.ts'
import { priceField, required } from '../../lib/form-fields.ts'
import { showSubmitError } from '../../lib/form-errors.ts'
import { formatMoney, toEuroInput } from '../../lib/money.ts'
import { Button } from '../../ui/Button.tsx'
import { DataState, RowsPlaceholder } from '../../ui/DataState.tsx'
import { Field } from '../../ui/Field.tsx'
import { FormSummary } from '../../ui/FormSummary.tsx'
import { Input } from '../../ui/Input.tsx'
import { Money } from '../../ui/Money.tsx'
import { RestoredDraft } from '../../ui/RestoredDraft.tsx'
import { StatusBadge } from '../../ui/StatusBadge.tsx'
import { isPickupPassed } from '../listings/describe.ts'
import styles from './offers.module.css'
import { WithdrawAction } from './WithdrawAction.tsx'

type OwnOfferSectionProps = {
  listing: Listing
  onProblem: (message: string | undefined) => void
}

/** The company's pending offer on another company's open listing, or the form to make one. */
export function OwnOfferSection({ listing, onProblem }: OwnOfferSectionProps) {
  return (
    <DataState
      query={useOwnPendingOffers()}
      label="your offers"
      placeholder={<RowsPlaceholder count={2} />}
    >
      {({ items }) => {
        const offer = items.find((item) => item.listing_id === listing.id)
        if (offer) {
          return (
            <section className={styles.card}>
              <h2>
                Your offer: <Money cents={offer.price_minor} />
              </h2>
              <StatusBadge status={offer.status} />
              <WithdrawAction offer={offer} onProblem={onProblem} />
            </section>
          )
        }
        if (isPickupPassed(listing)) return null
        return <OfferForm listing={listing} onProblem={onProblem} />
      }}
    </DataState>
  )
}

const schema = z.object({ price_minor: required(priceField(), 'Enter your price.') })
const FIELDS = ['price_minor'] as const

function OfferForm({ listing, onProblem }: OwnOfferSectionProps) {
  const askingPrice = listing.price_minor ?? null
  const makeOffer = useMakeOffer(listing.id)
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { price_minor: toEuroInput(askingPrice) },
  })
  const draft = useFormDraft(form, `offer:${listing.id}`, FIELDS)
  const { errors, isSubmitting } = form.formState

  const submit = form.handleSubmit(async ({ price_minor }) => {
    onProblem(undefined)
    try {
      await makeOffer.mutateAsync(price_minor === askingPrice ? {} : { price_minor })
      draft.clear()
    } catch (error) {
      if (isOwnListingError(error)) {
        onProblem("This is your company's own listing, so you cannot make an offer on it.")
      } else if (isStaleItemError(error)) {
        onProblem(errorMessage(error))
      } else {
        showSubmitError(form, error, FIELDS)
      }
    }
  })

  return (
    <section className={styles.card}>
      <h2>Make an offer</h2>
      {draft.restored && <RestoredDraft onDiscard={draft.discard} />}
      <form noValidate className={styles.section} onSubmit={(event) => void submit(event)}>
        <FormSummary>{errors.root?.message}</FormSummary>
        <Field
          label="Your price (€)"
          hint={
            askingPrice === null
              ? 'This listing has no asking price, so name your own.'
              : `The asking price is ${formatMoney(askingPrice)}. Change it to make a counter-offer.`
          }
          error={errors.price_minor?.message}
        >
          {(control) => (
            <Input {...control} inputMode="decimal" {...form.register('price_minor')} />
          )}
        </Field>
        <Button type="submit" variant="primary" busy={isSubmitting}>
          Send offer
        </Button>
      </form>
    </section>
  )
}
