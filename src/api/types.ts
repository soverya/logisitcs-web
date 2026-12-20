import type { components } from './schema.d.ts'

// Short names for the generated API types. Regenerate them with `npm run api:types`.
type Schemas = components['schemas']

export type Listing = Schemas['ListingOut']
export type ListingPage = Schemas['ListingPage']
export type ListingCreate = Schemas['ListingCreate']
export type ListingUpdate = Schemas['ListingUpdate']
export type Offer = Schemas['OfferOut']
export type OfferCreate = Schemas['OfferCreate']
export type Booking = Schemas['BookingOut']
export type Me = Schemas['MeResponse']
export type Token = Schemas['TokenResponse']
export type CompanySummary = Schemas['CompanySummary']
export type ListingKind = Schemas['ListingKind']
export type ListingStatus = Schemas['ListingStatus']
export type OfferStatus = Schemas['OfferStatus']
export type BookingStatus = Schemas['BookingStatus']
export type LoadType = Schemas['LoadType']
