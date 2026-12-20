import type { ComponentProps } from 'react'
import { COUNTRIES } from '../lib/countries.ts'
import { Select } from './Select.tsx'

type CountrySelectProps = ComponentProps<'select'> & {
  /** The text of the option that chooses no country. */
  placeholder: string
}

export function CountrySelect({ placeholder, ...props }: CountrySelectProps) {
  return (
    <Select {...props}>
      <option value="">{placeholder}</option>
      {COUNTRIES.map(({ code, name }) => (
        <option key={code} value={code}>
          {name}
        </option>
      ))}
    </Select>
  )
}
