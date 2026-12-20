import { useSearchParams } from 'react-router'
import { useListingSearch } from '../../api/queries/listings.ts'
import { Button, ButtonLink } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import { Select } from '../../ui/Select.tsx'
import { PagedListings } from '../listings/PagedListings.tsx'
import { FilterForm } from './FilterForm.tsx'
import {
  NO_FILTERS,
  readSearch,
  SORTS,
  toApiParams,
  writeSearch,
  type FilterValues,
  type Sort,
} from './search-params.ts'
import styles from './SearchPage.module.css'

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const { values, sort } = readSearch(params)
  const pages = useListingSearch(toApiParams(values, sort))
  const search = (next: FilterValues, nextSort = sort) => setParams(writeSearch(next, nextSort))

  return (
    <div className={styles.page}>
      <title>Find listings · Freight exchange</title>
      <h1>Find listings</h1>
      <FilterForm values={values} onApply={search} onClear={() => search(NO_FILTERS)} />
      <div className={styles.sort}>
        <Field label="Sort by">
          {(control) => (
            <Select
              {...control}
              value={sort}
              onChange={(event) => search(values, event.target.value as Sort)}
            >
              {SORTS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <PagedListings
        pages={pages}
        caption="Search results"
        markOwn
        ended="Every matching listing is shown."
        empty={<NoResults values={values} onSearch={search} />}
      />
    </div>
  )
}

type NoResultsProps = { values: FilterValues; onSearch: (values: FilterValues) => void }

function NoResults({ values, onSearch }: NoResultsProps) {
  if (values.origin_city || values.destination_city) {
    return (
      <>
        <h2>No listings match these filters</h2>
        <p>City names must match exactly, so part of a name finds nothing.</p>
        <Button onClick={() => onSearch({ ...values, origin_city: '', destination_city: '' })}>
          Clear city filter
        </Button>
      </>
    )
  }
  if (Object.values(values).some(Boolean)) {
    return (
      <>
        <h2>No listings match these filters</h2>
        <p>Open listings that match appear here. Try fewer filters.</p>
        <Button onClick={() => onSearch(NO_FILTERS)}>Show all listings</Button>
      </>
    )
  }
  return (
    <>
      <h2>No open listings yet</h2>
      <p>Open cargo and truck capacity from every company appears here.</p>
      <ButtonLink to="/listings/new?kind=CARGO">Post the first listing</ButtonLink>
    </>
  )
}
