import type { ReactNode } from 'react'
import { CountrySelect } from '../../ui/CountrySelect.tsx'
import { Field } from '../../ui/Field.tsx'
import { FormSummary } from '../../ui/FormSummary.tsx'
import { Input } from '../../ui/Input.tsx'
import { RestoredDraft } from '../../ui/RestoredDraft.tsx'
import { Select } from '../../ui/Select.tsx'
import type { ListingOutput } from './listing-schema.ts'
import styles from './ListingForm.module.css'
import type { ListingFormApi } from './use-listing-form.ts'

type ListingFormProps = {
  form: ListingFormApi
  onSubmit: (values: ListingOutput) => Promise<void>
  onKindChange?: (kind: string) => void
  /** Set when earlier input was put back: offers to drop it. */
  onDiscardDraft?: (() => void) | undefined
  /** The submit button, or what replaces it. */
  actions: ReactNode
}

export function ListingForm({
  form,
  onSubmit,
  onKindChange,
  onDiscardDraft,
  actions,
}: ListingFormProps) {
  const { register } = form
  const { errors } = form.formState
  const submit = form.handleSubmit(onSubmit)

  return (
    <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
      <FormSummary>{errors.root?.message}</FormSummary>
      {onDiscardDraft && <RestoredDraft onDiscard={onDiscardDraft} />}
      <fieldset>
        <legend>What</legend>
        <Field label="Kind" error={errors.kind?.message}>
          {(control) => (
            <Select
              {...control}
              {...register('kind', {
                onChange: (event: { target: HTMLSelectElement }) =>
                  onKindChange?.(event.target.value),
              })}
            >
              <option value="CARGO">Cargo</option>
              <option value="CAPACITY">Capacity</option>
            </Select>
          )}
        </Field>
        <Field label="Load type" error={errors.load_type?.message}>
          {(control) => (
            <Select {...control} {...register('load_type')}>
              <option value="FTL">Full load</option>
              <option value="LTL">Part load</option>
            </Select>
          )}
        </Field>
      </fieldset>
      <fieldset>
        <legend>Route</legend>
        <Field label="Origin city" error={errors.origin?.city?.message}>
          {(control) => <Input {...control} {...register('origin.city')} />}
        </Field>
        <Field label="Origin country" error={errors.origin?.country?.message}>
          {(control) => (
            <CountrySelect
              {...control}
              placeholder="Choose a country"
              {...register('origin.country')}
            />
          )}
        </Field>
        <Field label="Destination city" error={errors.destination?.city?.message}>
          {(control) => <Input {...control} {...register('destination.city')} />}
        </Field>
        <Field label="Destination country" error={errors.destination?.country?.message}>
          {(control) => (
            <CountrySelect
              {...control}
              placeholder="Choose a country"
              {...register('destination.country')}
            />
          )}
        </Field>
      </fieldset>
      <fieldset>
        <legend>Pickup window</legend>
        <Field label="Pickup from" error={errors.pickup_from?.message}>
          {(control) => <Input {...control} type="date" {...register('pickup_from')} />}
        </Field>
        <Field label="Pickup to" error={errors.pickup_to?.message}>
          {(control) => <Input {...control} type="date" {...register('pickup_to')} />}
        </Field>
      </fieldset>
      <fieldset>
        <legend>Load</legend>
        <Field label="Weight (kg)" error={errors.weight_kg?.message}>
          {(control) => <Input {...control} inputMode="numeric" {...register('weight_kg')} />}
        </Field>
        <Field label="Volume (m³)" hint="Optional" error={errors.volume_m3?.message}>
          {(control) => <Input {...control} inputMode="decimal" {...register('volume_m3')} />}
        </Field>
        <Field label="Pallets" hint="Optional" error={errors.pallets?.message}>
          {(control) => <Input {...control} inputMode="numeric" {...register('pallets')} />}
        </Field>
        <Field label="Loading metres" hint="Optional" error={errors.loading_meters?.message}>
          {(control) => <Input {...control} inputMode="decimal" {...register('loading_meters')} />}
        </Field>
      </fieldset>
      <fieldset>
        <legend>Price</legend>
        <Field
          label="Asking price (€)"
          hint="Optional. Without it, companies name their own price."
          error={errors.price_minor?.message}
        >
          {(control) => <Input {...control} inputMode="decimal" {...register('price_minor')} />}
        </Field>
      </fieldset>
      <div className={styles.actions}>{actions}</div>
    </form>
  )
}
