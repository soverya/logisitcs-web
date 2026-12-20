import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import { Button } from '../../ui/Button.tsx'
import { CountrySelect } from '../../ui/CountrySelect.tsx'
import { Field } from '../../ui/Field.tsx'
import { Input } from '../../ui/Input.tsx'
import { Select } from '../../ui/Select.tsx'
import styles from './FilterForm.module.css'
import { filterSchema, type FilterValues } from './search-params.ts'

type FilterFormProps = {
  /** The filters in use. The form follows them, for example when the user goes back. */
  values: FilterValues
  onApply: (values: FilterValues) => void
  onClear: () => void
}

const CITY_HINT = 'Exact city name'

export function FilterForm({ values, onApply, onClear }: FilterFormProps) {
  const form = useForm<FilterValues, unknown, z.output<typeof filterSchema>>({
    resolver: zodResolver(filterSchema),
    values,
  })
  const { register } = form
  const { errors } = form.formState
  const maxPrice = useWatch({ control: form.control, name: 'max_price' })

  // The URL holds what was typed, so that is what goes on, not the parsed values.
  const submit = form.handleSubmit(() => onApply(form.getValues()))

  return (
    <form
      noValidate
      aria-label="Filters"
      className={styles.form}
      onSubmit={(event) => void submit(event)}
    >
      <div className={styles.fields}>
        <Field label="From country" error={errors.origin_country?.message}>
          {(control) => (
            <CountrySelect {...control} placeholder="Any country" {...register('origin_country')} />
          )}
        </Field>
        <Field label="From city" hint={CITY_HINT} error={errors.origin_city?.message}>
          {(control) => <Input {...control} {...register('origin_city')} />}
        </Field>
        <Field label="To country" error={errors.destination_country?.message}>
          {(control) => (
            <CountrySelect
              {...control}
              placeholder="Any country"
              {...register('destination_country')}
            />
          )}
        </Field>
        <Field label="To city" hint={CITY_HINT} error={errors.destination_city?.message}>
          {(control) => <Input {...control} {...register('destination_city')} />}
        </Field>
        <Field label="Kind">
          {(control) => (
            <Select {...control} {...register('kind')}>
              <option value="">Cargo and capacity</option>
              <option value="CARGO">Cargo</option>
              <option value="CAPACITY">Capacity</option>
            </Select>
          )}
        </Field>
        <Field label="Load type">
          {(control) => (
            <Select {...control} {...register('load_type')}>
              <option value="">Full and part loads</option>
              <option value="FTL">Full load</option>
              <option value="LTL">Part load</option>
            </Select>
          )}
        </Field>
        <Field label="Minimum weight (kg)" error={errors.min_weight_kg?.message}>
          {(control) => <Input {...control} inputMode="numeric" {...register('min_weight_kg')} />}
        </Field>
        <Field label="Maximum weight (kg)" error={errors.max_weight_kg?.message}>
          {(control) => <Input {...control} inputMode="numeric" {...register('max_weight_kg')} />}
        </Field>
        <Field label="Pickup from" error={errors.date_from?.message}>
          {(control) => <Input {...control} type="date" {...register('date_from')} />}
        </Field>
        <Field label="Pickup to" error={errors.date_to?.message}>
          {(control) => <Input {...control} type="date" {...register('date_to')} />}
        </Field>
        <Field
          label="Maximum price (€)"
          hint={maxPrice && 'Listings without an asking price are left out.'}
          error={errors.max_price?.message}
        >
          {(control) => <Input {...control} inputMode="decimal" {...register('max_price')} />}
        </Field>
      </div>
      <div className={styles.actions}>
        <Button type="submit" variant="primary">
          Apply filters
        </Button>
        <Button
          onClick={() => {
            form.reset()
            onClear()
          }}
        >
          Clear filters
        </Button>
      </div>
    </form>
  )
}
