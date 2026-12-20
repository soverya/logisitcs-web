import type { ReactNode } from 'react'
import type { ListingPages } from '../../api/queries/listings.ts'
import { errorMessage } from '../../api/errors.ts'
import { Button } from '../../ui/Button.tsx'
import { DataState } from '../../ui/DataState.tsx'
import { ListingTable } from './ListingTable.tsx'
import styles from './PagedListings.module.css'

type PagedListingsProps = {
  pages: ListingPages
  caption: string
  markOwn?: boolean
  empty: ReactNode
  /** Shown below the last row. */
  ended: string
}

export function PagedListings({
  pages: { query, showMore },
  caption,
  markOwn = false,
  empty,
  ended,
}: PagedListingsProps) {
  const moreFailed = query.isFetchNextPageError
  return (
    <DataState
      query={{ ...query, isError: query.isError && !moreFailed }}
      label="listings"
      isEmpty={({ pages }) => pages.every((page) => page.items.length === 0)}
      empty={empty}
    >
      {({ pages }) => (
        <>
          <ListingTable
            caption={caption}
            markOwn={markOwn}
            listings={pages.flatMap((page) => page.items)}
          />
          <div className={styles.more}>
            {moreFailed && !query.isFetchingNextPage && (
              <p role="alert">Could not load more listings. {errorMessage(query.error)}</p>
            )}
            {query.hasNextPage ? (
              <Button busy={query.isFetchingNextPage} onClick={() => void showMore()}>
                Show more
              </Button>
            ) : (
              <p role="status">{ended}</p>
            )}
          </div>
        </>
      )}
    </DataState>
  )
}
