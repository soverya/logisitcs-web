import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { afterEach, expect, test, vi } from 'vitest'
import { confirm } from '../../test/actions.ts'
import { apiError, buildListing, buildOffer, other } from '../../test/fixtures.ts'
import { serveMarket } from '../../test/market.ts'
import { renderApp } from '../../test/render-app.tsx'
import { server } from '../../test/server.ts'

afterEach(() => vi.useRealTimers())

const price = () => screen.findByRole('textbox', { name: 'Your price (€)' })
const send = () => userEvent.click(screen.getByRole('button', { name: 'Send offer' }))
const OFFERS = '/api/v1/listings/:id/offers'

test('offering the asking price leaves the price out', async () => {
  const market = serveMarket({ listings: [buildListing()] })
  renderApp('/listings/listing-1')
  expect(await price()).toHaveValue('1250.00')
  await send()
  expect(await screen.findByText(/Your offer/)).toHaveTextContent('Your offer: €1,250.00')
  expect(screen.getByText('Pending')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Send offer' })).not.toBeInTheDocument()
  expect(market.writes).toEqual([{ path: '/listings/listing-1/offers', body: {} }])
})

test('a counter-offer is sent in cents', async () => {
  const market = serveMarket({ listings: [buildListing()] })
  renderApp('/listings/listing-1')
  await userEvent.clear(await price())
  await userEvent.type(await price(), '1180')
  await send()
  expect(await screen.findByText(/Your offer/)).toHaveTextContent('€1,180.00')
  expect(market.writes[0]?.body).toEqual({ price_minor: 118000 })
  expect(localStorage).toHaveLength(0)
})

test('a listing without an asking price needs one', async () => {
  const market = serveMarket({ listings: [buildListing({ price_minor: null })] })
  renderApp('/listings/listing-1')
  expect(await price()).toHaveValue('')
  await send()
  expect(await price()).toHaveAccessibleDescription(/Enter your price/)
  expect(market.writes).toEqual([])
})

test('an earlier pending offer is shown instead of the form, and can be withdrawn', async () => {
  const market = serveMarket({ listings: [buildListing()], offers: [buildOffer()] })
  renderApp('/listings/listing-1')
  expect(await screen.findByText(/Your offer/)).toHaveTextContent('Your offer: €1,180.00')
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  await confirm('Withdraw offer', 'Withdraw offer')
  expect(await price()).toBeInTheDocument()
  expect(market.offers[0]?.status).toBe('WITHDRAWN')
})

test('a pending offer made elsewhere appears when the API reports it', async () => {
  const market = serveMarket({ listings: [buildListing()] })
  server.use(
    http.post(OFFERS, () => {
      market.offers.push(buildOffer({ price_minor: 99900 }))
      return apiError(409, 'pending_offer_exists')
    }),
  )
  renderApp('/listings/listing-1')
  await price()
  await send()
  expect(await screen.findByText(/Your offer/)).toHaveTextContent('€999.00')
  expect(screen.getByRole('button', { name: 'Withdraw offer' })).toBeInTheDocument()
  expect(screen.getByRole('alert')).toHaveTextContent('already has a pending offer')
})

test.each([
  ['listing_not_open', () => apiError(409, 'listing_not_open'), /no longer open/],
  ['listing_expired', () => apiError(409, 'listing_expired'), /pickup window .* has passed/],
  [
    'own listing',
    () => apiError(422, 'validation_error', [{ field: 'listing_id', message: 'raw' }]),
    /your company's own listing/,
  ],
])('%s is explained and the listing is loaded again', async (_name, answer, text) => {
  const market = serveMarket({ listings: [buildListing()] })
  server.use(
    http.post(OFFERS, () => {
      market.listings[0]!.status = 'CANCELLED'
      return answer()
    }),
  )
  renderApp('/listings/listing-1')
  await price()
  await send()
  expect(await screen.findByRole('alert')).toHaveTextContent(text)
  await waitFor(() => expect(screen.getByTestId('listing-status')).toHaveTextContent('Cancelled'))
  expect(screen.queryByRole('button', { name: 'Send offer' })).not.toBeInTheDocument()
})

test('an offer draft is restored', async () => {
  serveMarket({ listings: [buildListing()] })
  const first = renderApp('/listings/listing-1')
  await userEvent.clear(await price())
  await userEvent.type(await price(), '1180')
  act(() => first.session.reject('token-1'))
  await screen.findByRole('heading', { name: 'Sign in' })
  first.unmount()
  renderApp('/listings/listing-1')
  expect(await price()).toHaveValue('1180')
})

test('My offers starts with Pending and explains the other statuses', async () => {
  serveMarket({
    listings: [buildListing()],
    offers: [
      buildOffer({ id: 'a' }),
      buildOffer({ id: 'b', status: 'REJECTED', listing_id: 'gone', price_minor: 5000 }),
    ],
  })
  const { location } = renderApp('/my/offers')
  expect(await screen.findByRole('link', { name: /Warsaw, Poland to Riga/ })).toHaveAttribute(
    'href',
    '/listings/listing-1',
  )
  expect(screen.getByText('€1,180.00')).toBeInTheDocument()
  expect(screen.queryByText('€50.00')).not.toBeInTheDocument()

  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Rejected')
  expect(location()).toBe('/my/offers?status=REJECTED')
  expect(await screen.findByText('Listing not available')).toBeInTheDocument()
  expect(screen.getByText(/another offer was accepted or the listing was cancelled/)).toBeVisible()
  expect(screen.queryByRole('button', { name: /Withdraw/ })).not.toBeInTheDocument()
})

test('My offers without offers leads to search', async () => {
  serveMarket({})
  renderApp('/my/offers')
  expect(await screen.findByText('No pending offers')).toBeInTheDocument()
})

test('an offer accepted while watching is announced and links to its booking', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const market = serveMarket({ listings: [buildListing()], offers: [buildOffer()] })
  renderApp('/my/offers')
  await screen.findByRole('cell', { name: /Pending/ })

  Object.assign(market.offers[0]!, { status: 'ACCEPTED', booking_id: 'booking-7' })
  await act(() => vi.advanceTimersByTimeAsync(55_000))
  expect(screen.getByRole('cell', { name: /Pending/ })).toBeInTheDocument()
  await act(() => vi.advanceTimersByTimeAsync(6_000))

  expect(await screen.findByRole('cell', { name: /Accepted/ })).toBeInTheDocument()
  expect(screen.getByText(/Your offer of €1,180.00 was accepted/)).toBeInTheDocument()
  for (const link of screen.getAllByRole('link', { name: 'View booking' })) {
    expect(link).toHaveAttribute('href', '/bookings/booking-7')
  }
})

test('withdrawing too late shows the current status', async () => {
  const market = serveMarket({ listings: [buildListing()], offers: [buildOffer()] })
  server.use(
    http.post('/api/v1/offers/:id/withdraw', () => {
      market.offers[0]!.status = 'DECLINED'
      return apiError(409, 'offer_not_pending')
    }),
  )
  renderApp('/my/offers')
  await confirm('Withdraw offer', 'Withdraw offer')
  expect(await screen.findByRole('cell', { name: /Declined/ })).toBeInTheDocument()
  expect(screen.getByRole('alert')).toHaveTextContent('no longer pending')
})

test('withdrawing from My offers keeps the row, now Withdrawn', async () => {
  serveMarket({
    listings: [buildListing()],
    offers: [buildOffer(), buildOffer({ id: 'x', offerer_company: other })],
  })
  renderApp('/my/offers')
  await confirm('Withdraw offer', 'Withdraw offer')
  expect(await screen.findByRole('cell', { name: /Withdrawn/ })).toBeInTheDocument()
})
