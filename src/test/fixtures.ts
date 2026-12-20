import { http, HttpResponse } from 'msw'
import type { Booking, CompanySummary, Listing, Me, Offer } from '../api/types.ts'
import { todayUtc } from '../lib/dates.ts'
import type { Session } from '../session/session-store.ts'

export const own: CompanySummary = {
  id: 'aaaa1111-0000-4000-8000-000000000001',
  name: 'Baltic Haul',
  country: 'LT',
}
export const other: CompanySummary = {
  id: 'bbbb2222-0000-4000-8000-000000000002',
  name: 'Nordic Freight',
  country: 'SE',
}

export const me: Me = { company: own, user: { id: 'user-1', email: 'ops@example.com' } }

export function buildSession(overrides: Partial<Session> = {}): Session {
  return {
    token: 'token-1',
    expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
    identity: { companyId: own.id, companyName: own.name, email: me.user.email },
    ...overrides,
  }
}

/** A calendar date this many days from today (UTC). */
export const daysAhead = (days: number) => todayUtc(new Date(Date.now() + days * 86_400_000))

export function buildListing(overrides: Partial<Listing> = {}): Listing {
  const company = overrides.company ?? other
  return {
    id: 'listing-1',
    company_id: company.id,
    company,
    status: 'OPEN',
    created_at: '2026-12-19T10:15:00Z',
    kind: 'CARGO',
    load_type: 'FTL',
    origin: { city: 'Warsaw', country: 'PL' },
    destination: { city: 'Riga', country: 'LV' },
    weight_kg: 18000,
    volume_m3: '80.00',
    pallets: 33,
    loading_meters: '13.60',
    price_minor: 125000,
    currency: 'EUR',
    pickup_from: daysAhead(2),
    pickup_to: daysAhead(4),
    ...overrides,
  }
}

export function buildOffer(overrides: Partial<Offer> = {}): Offer {
  const company = overrides.offerer_company ?? own
  return {
    id: 'offer-1',
    listing_id: 'listing-1',
    offerer_company_id: company.id,
    offerer_company: company,
    status: 'PENDING',
    booking_id: null,
    price_minor: 118000,
    currency: 'EUR',
    created_at: '2026-12-20T08:00:00Z',
    ...overrides,
  }
}

export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  const booker = overrides.booker_company ?? own
  return {
    id: 'booking-1',
    listing_id: 'listing-1',
    offer_id: 'offer-1',
    booker_company_id: booker.id,
    booker_company: booker,
    owner_company: booker.id === own.id ? other : own,
    status: 'ACTIVE',
    price_minor: 118000,
    currency: 'EUR',
    created_at: '2026-12-20T09:00:00Z',
    ...overrides,
  }
}

/** An error response in the API's envelope. */
export function apiError(
  status: number,
  code: string,
  details: { field: string; message: string }[] = [],
) {
  const error = {
    code,
    message: 'raw API text',
    details: details.map((detail) => ({ location: 'body', ...detail })),
  }
  return HttpResponse.json({ error }, { status })
}

/** Accepts any credentials, and answers /me for the own company. */
export const signInHandlers = (token = 'token-new') => [
  http.post('/api/v1/auth/token', () =>
    HttpResponse.json({
      access_token: token,
      token_type: 'bearer',
      expires_at: new Date(Date.now() + 30 * 60_000).toISOString(),
      expires_in: 1800,
    }),
  ),
  http.get('/api/v1/me', ({ request }) =>
    request.headers.get('Authorization') === `Bearer ${token}`
      ? HttpResponse.json(me)
      : apiError(401, 'invalid_token'),
  ),
]
