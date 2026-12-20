import { http, HttpResponse } from 'msw'
import type { Booking, Listing, Offer } from '../api/types.ts'
import { apiError, buildBooking, buildOffer, own } from './fixtures.ts'
import { server } from './server.ts'

type State = { listings?: Listing[]; offers?: Offer[]; bookings?: Booking[] }

/**
 * A marketplace in memory, seen by the own company. It applies the API's status changes, so tests
 * can check every item an action touches. Change its items to act as another company.
 */
export function serveMarket({ listings = [], offers = [], bookings = [] }: State) {
  const writes: { path: string; body: unknown }[] = []
  const find = <T extends { id: string }>(items: T[], id: unknown) =>
    items.find((item) => item.id === id)
  const rejectPending = (listingId: string) => {
    for (const offer of offers) {
      if (offer.listing_id === listingId && offer.status === 'PENDING') offer.status = 'REJECTED'
    }
  }
  const base = '/api/v1'
  const missing = () => apiError(404, 'not_found')

  server.use(
    http.get(`${base}/listings`, () =>
      HttpResponse.json({
        items: listings.filter((item) => item.status === 'OPEN'),
        next_cursor: null,
      }),
    ),
    http.get(`${base}/listings/mine`, ({ request }) => {
      const status = new URL(request.url).searchParams.get('status')
      const items = listings.filter((item) => item.company_id === own.id && item.status === status)
      return HttpResponse.json({ items, next_cursor: null })
    }),
    http.get(`${base}/listings/:id`, ({ params }) => {
      const listing = find(listings, params['id'])
      return listing ? HttpResponse.json(listing) : missing()
    }),
    http.patch(`${base}/listings/:id`, async ({ params, request }) => {
      const body = (await request.json()) as Partial<Listing>
      writes.push({ path: `/listings/${String(params['id'])}`, body })
      return HttpResponse.json(Object.assign(find(listings, params['id'])!, body))
    }),
    http.post(`${base}/listings/:id/cancel`, ({ params }) => {
      const listing = find(listings, params['id'])!
      writes.push({ path: `/listings/${listing.id}/cancel`, body: null })
      listing.status = 'CANCELLED'
      rejectPending(listing.id)
      return HttpResponse.json(listing)
    }),
    http.get(`${base}/listings/:id/offers`, ({ params }) =>
      HttpResponse.json({ items: offers.filter((offer) => offer.listing_id === params['id']) }),
    ),
    http.post(`${base}/listings/:id/offers`, async ({ params, request }) => {
      const body = (await request.json()) as { price_minor?: number }
      const listing = find(listings, params['id'])!
      writes.push({ path: `/listings/${listing.id}/offers`, body })
      const offer = buildOffer({
        id: 'offer-new',
        listing_id: listing.id,
        price_minor: body.price_minor ?? listing.price_minor!,
      })
      offers.unshift(offer)
      return HttpResponse.json(offer, { status: 201 })
    }),
    http.get(`${base}/offers`, ({ request }) => {
      const status = new URL(request.url).searchParams.get('status')
      const items = offers.filter(
        (offer) => offer.offerer_company_id === own.id && (!status || offer.status === status),
      )
      return HttpResponse.json({ items })
    }),
    http.post(`${base}/offers/:id/:action`, ({ params }) => {
      const offer = find(offers, params['id'])!
      writes.push({ path: `/offers/${offer.id}/${String(params['action'])}`, body: null })
      if (params['action'] === 'withdraw') offer.status = 'WITHDRAWN'
      if (params['action'] === 'decline') offer.status = 'DECLINED'
      if (params['action'] !== 'accept') return HttpResponse.json(offer)

      offer.status = 'ACCEPTED'
      offer.booking_id = 'booking-new'
      rejectPending(offer.listing_id)
      find(listings, offer.listing_id)!.status = 'BOOKED'
      const booking = buildBooking({
        id: 'booking-new',
        listing_id: offer.listing_id,
        offer_id: offer.id,
        booker_company: offer.offerer_company,
        price_minor: offer.price_minor,
      })
      bookings.unshift(booking)
      return HttpResponse.json(booking, { status: 201 })
    }),
    http.get(`${base}/bookings`, () => HttpResponse.json({ items: bookings })),
    http.post(`${base}/bookings/:id/:action`, ({ params }) => {
      const booking = find(bookings, params['id'])!
      const listing = find(listings, booking.listing_id)
      writes.push({ path: `/bookings/${booking.id}/${String(params['action'])}`, body: null })
      const completing = params['action'] === 'complete'
      booking.status = completing ? 'COMPLETED' : 'CANCELLED'
      if (listing) listing.status = completing ? 'COMPLETED' : 'OPEN'
      return HttpResponse.json(booking)
    }),
  )
  return { listings, offers, bookings, writes }
}
