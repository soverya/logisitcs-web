import { useMutation, useQuery } from '@tanstack/react-query'
import { useServices } from '../../services/services.ts'
import { ApiError } from '../errors.ts'
import type { Booking, Offer, OfferCreate } from '../types.ts'
import { MARKETPLACE } from './listings.ts'

type Offers = { items: Offer[] }

const OWN_OFFERS_POLL_MS = 60_000
const LISTING_OFFERS_POLL_MS = 30_000

/** The offers the company made, in every status, newest first. */
export function useOwnOffers() {
  const { api } = useServices()
  return useQuery({
    queryKey: ['offers', 'own'],
    queryFn: ({ signal }) => api.get<Offers>('/api/v1/offers', { signal }),
    refetchInterval: OWN_OFFERS_POLL_MS,
  })
}

export function useOwnPendingOffers() {
  const { api } = useServices()
  return useQuery({
    queryKey: ['offers', 'own', 'PENDING'],
    queryFn: ({ signal }) =>
      api.get<Offers>('/api/v1/offers', { query: { status: 'PENDING' }, signal }),
  })
}

/** The offers on one of the company's own listings, newest first. */
export function useListingOffers(listingId: string, { poll }: { poll: boolean }) {
  const { api } = useServices()
  return useQuery({
    queryKey: ['offers', 'on-listing', listingId],
    queryFn: ({ signal }) => api.get<Offers>(`/api/v1/listings/${listingId}/offers`, { signal }),
    refetchInterval: poll ? LISTING_OFFERS_POLL_MS : false,
  })
}

/** The API puts an offer on the company's own listing down to the `listing_id` field. */
export const isOwnListingError = (error: unknown) =>
  error instanceof ApiError && error.details.some(({ field }) => field === 'listing_id')

export function useMakeOffer(listingId: string) {
  const { api, queryClient } = useServices()
  return useMutation({
    mutationFn: (body: OfferCreate) =>
      api.post<Offer>(`/api/v1/listings/${listingId}/offers`, body),
    onError: (error) => {
      if (isOwnListingError(error)) void queryClient.invalidateQueries({ queryKey: ['listings'] })
    },
    meta: { affects: MARKETPLACE },
  })
}

function useOfferAction<T>(action: 'accept' | 'decline' | 'withdraw') {
  const { api } = useServices()
  return useMutation({
    mutationFn: (offerId: string) => api.post<T>(`/api/v1/offers/${offerId}/${action}`),
    meta: { affects: MARKETPLACE },
  })
}

export const useAcceptOffer = () => useOfferAction<Booking>('accept')
export const useDeclineOffer = () => useOfferAction<Offer>('decline')
export const useWithdrawOffer = () => useOfferAction<Offer>('withdraw')
