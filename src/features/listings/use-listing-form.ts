import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, type UseFormReturn } from 'react-hook-form'
import type { Listing } from '../../api/types.ts'
import { listingSchema, type ListingOutput, type ListingValues } from './listing-schema.ts'

export type ListingFormApi = UseFormReturn<ListingValues, unknown, ListingOutput>

export function useListingForm(defaultValues: ListingValues, stored?: Listing): ListingFormApi {
  return useForm<ListingValues, unknown, ListingOutput>({
    resolver: zodResolver(listingSchema(stored)),
    defaultValues,
  })
}
