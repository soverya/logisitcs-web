import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query'
import { useServices } from '../../services/services.ts'
import { ApiError } from '../errors.ts'
import type { Listing, ListingCreate, ListingPage, ListingStatus, ListingUpdate } from '../types.ts'

const PAGE_SIZE = 50

// Offers and bookings change listings and the other way round, so writes refetch all of them.
// Only queries on screen are refetched at once.
export const MARKETPLACE: QueryKey[] = [['listings'], ['offers'], ['bookings']]

const listingKey = (id: string) => ['listings', 'detail', id]

type QueryParams = Record<string, string | number>

export type ListingPages = ReturnType<typeof useListingPages>

/** A list of listings that grows page by page. */
function useListingPages(path: string, params: QueryParams) {
  const { api } = useServices()
  const queryClient = useQueryClient()
  const queryKey = ['listings', path, params]
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) =>
      api.get<ListingPage>(path, {
        query: { ...params, limit: PAGE_SIZE, cursor: pageParam },
        signal,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
  })

  async function showMore() {
    const { error } = await query.fetchNextPage()
    if (isStaleCursor(error)) await queryClient.resetQueries({ queryKey, exact: true })
  }

  return { query, showMore }
}

function isStaleCursor(error: Error | null) {
  return error instanceof ApiError && error.details.some(({ field }) => field === 'cursor')
}

export const useListingSearch = (params: QueryParams) => useListingPages('/api/v1/listings', params)

export const useOwnListings = (status: ListingStatus) =>
  useListingPages('/api/v1/listings/mine', { status })

export function useListing(id: string) {
  const { api } = useServices()
  return useQuery({
    queryKey: listingKey(id),
    queryFn: ({ signal }) => api.get<Listing>(`/api/v1/listings/${id}`, { signal }),
  })
}

export function useCreateListing() {
  const { api, queryClient } = useServices()
  return useMutation({
    mutationFn: (body: ListingCreate) => api.post<Listing>('/api/v1/listings', body),
    onSuccess: (listing) => queryClient.setQueryData(listingKey(listing.id), listing),
    meta: { affects: MARKETPLACE },
  })
}

export function useUpdateListing(id: string) {
  const { api, queryClient } = useServices()
  return useMutation({
    mutationFn: (body: ListingUpdate) => api.patch<Listing>(`/api/v1/listings/${id}`, body),
    onSuccess: (listing) => queryClient.setQueryData(listingKey(id), listing),
    meta: { affects: MARKETPLACE },
  })
}

export function useCancelListing(id: string) {
  const { api } = useServices()
  return useMutation({
    mutationFn: () => api.post<Listing>(`/api/v1/listings/${id}/cancel`),
    meta: { affects: MARKETPLACE },
  })
}
