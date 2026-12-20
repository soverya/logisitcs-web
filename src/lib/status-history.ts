import { useState } from 'react'

type Item = { id: string; status: string }

/** The IDs of items that have had this status at some point since the component appeared. */
export function useSeenWith(items: readonly Item[], status: string): ReadonlySet<string> {
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set())
  const added = items.filter((item) => item.status === status && !seen.has(item.id))
  if (added.length === 0) return seen
  const next = new Set([...seen, ...added.map((item) => item.id)])
  setSeen(next)
  return next
}

/**
 * The items with this status, or every item for `ALL`. An item whose status changes while it is
 * on screen stays, so the user sees what happened to it. Give the component that calls this the
 * status as its `key`, so that choosing another status starts over.
 */
export function useFilteredByStatus<T extends Item>(items: readonly T[], status: string): T[] {
  const seen = useSeenWith(items, status)
  return items.filter((item) => status === 'ALL' || seen.has(item.id))
}
