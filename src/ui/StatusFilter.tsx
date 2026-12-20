import { Field } from './Field.tsx'
import { Select } from './Select.tsx'
import { STATUSES, type Status } from './statuses.ts'

type StatusFilterProps<T extends Status> = {
  statuses: readonly T[]
  value: T | 'ALL'
  onChange: (value: T | 'ALL') => void
}

export function StatusFilter<T extends Status>({
  statuses,
  value,
  onChange,
}: StatusFilterProps<T>) {
  return (
    <Field label="Status">
      {(control) => (
        <Select
          {...control}
          value={value}
          onChange={(event) => onChange(event.target.value as T | 'ALL')}
        >
          {statuses.map((status) => (
            <option key={status} value={status}>
              {STATUSES[status].label}
            </option>
          ))}
          <option value="ALL">All</option>
        </Select>
      )}
    </Field>
  )
}
