import type { UseQueryResult } from '@tanstack/react-query'
import { useRef, type ReactNode } from 'react'
import { errorMessage } from '../api/errors.ts'
import { Button } from './Button.tsx'
import styles from './DataState.module.css'

type DataStateProps<T> = {
  query: Pick<UseQueryResult<T>, 'data' | 'error' | 'isError' | 'isFetching' | 'refetch'>
  /** Names the data in messages, for example "bookings". */
  label: string
  /** Shaped like the expected content. Defaults to table-like rows. */
  placeholder?: ReactNode
  isEmpty?: (data: T) => boolean
  /** Says what belongs here and offers the one action that fills it. */
  empty?: ReactNode
  children: (data: T) => ReactNode
}

export function DataState<T>({
  query,
  label,
  placeholder = <RowsPlaceholder />,
  isEmpty,
  empty,
  children,
}: DataStateProps<T>) {
  const region = useRef<HTMLDivElement>(null)

  function retry() {
    // The button is about to disappear; keep keyboard users at this region.
    region.current?.focus()
    void query.refetch()
  }

  function content() {
    const { data } = query
    if (data !== undefined) {
      return (
        <>
          {query.isError && (
            <p role="status" className={styles.note}>
              Could not refresh {label}. Showing the last version loaded.
            </p>
          )}
          {isEmpty?.(data) ? <div className={styles.message}>{empty}</div> : children(data)}
        </>
      )
    }
    if (query.isError && !query.isFetching) {
      return (
        <div role="alert" className={styles.message}>
          <p className={styles.title}>Could not load {label}</p>
          <p>{errorMessage(query.error)}</p>
          <Button onClick={retry}>Try again</Button>
        </div>
      )
    }
    return (
      <div role="status">
        <span className="visually-hidden">Loading {label}</span>
        <div aria-hidden="true">{placeholder}</div>
      </div>
    )
  }

  return (
    <div ref={region} tabIndex={-1} className={styles.region}>
      {content()}
    </div>
  )
}

export function RowsPlaceholder({ count = 5 }: { count?: number }) {
  return Array.from({ length: count }, (_, row) => <div key={row} className={styles.row} />)
}
