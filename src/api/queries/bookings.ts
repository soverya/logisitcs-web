import { useMutation, useQuery } from '@tanstack/react-query'
import { useServices } from '../../services/services.ts'
import type { Booking } from '../types.ts'
import { MARKETPLACE } from './listings.ts'

type Bookings = { items: Booking[] }

const BOOKINGS = ['bookings']
const POLL_MS = 60_000

/** Every booking of the company, newest first. The API has no endpoint for a single one. */
export function useBookings() {
  const { api } = useServices()
  return useQuery({
    queryKey: BOOKINGS,
    queryFn: ({ signal }) => api.get<Bookings>('/api/v1/bookings', { signal }),
    refetchInterval: POLL_MS,
  })
}

function useBookingAction(action: 'cancel' | 'complete') {
  const { api, queryClient } = useServices()
  return useMutation({
    mutationFn: (bookingId: string) => api.post<Booking>(`/api/v1/bookings/${bookingId}/${action}`),
    // Put in place at once, so the list does not take the company's own change for the other's.
    onSuccess: (changed) =>
      queryClient.setQueryData<Bookings>(
        BOOKINGS,
        (bookings) =>
          bookings && {
            items: bookings.items.map((booking) => (booking.id === changed.id ? changed : booking)),
          },
      ),
    meta: { affects: MARKETPLACE },
  })
}

export const useCancelBooking = () => useBookingAction('cancel')
export const useCompleteBooking = () => useBookingAction('complete')
