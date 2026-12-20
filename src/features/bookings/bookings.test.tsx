import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { afterEach, expect, test, vi } from 'vitest'
import { ask, confirm } from '../../test/actions.ts'
import {
  apiError,
  buildBooking,
  buildListing,
  buildOffer,
  other,
  own,
} from '../../test/fixtures.ts'
import { serveMarket } from '../../test/market.ts'
import { renderApp } from '../../test/render-app.tsx'
import { server } from '../../test/server.ts'

afterEach(() => vi.useRealTimers())

const asBooker = () => buildBooking({ id: 'as-booker', listing_id: 'theirs' })
const asOwner = () => buildBooking({ id: 'as-owner', listing_id: 'ours', booker_company: other })
const market = (bookings = [asOwner(), asBooker()]) =>
  serveMarket({
    listings: [
      buildListing({ id: 'ours', company: own, status: 'BOOKED' }),
      buildListing({ id: 'theirs', status: 'BOOKED', origin: { city: 'Vilnius', country: 'LT' } }),
    ],
    offers: [buildOffer({ listing_id: 'theirs', status: 'ACCEPTED', booking_id: 'as-booker' })],
    bookings,
  })
const status = () => screen.findByTestId('booking-status')

test('lists both sides with their route, company, price and window', async () => {
  market()
  renderApp('/bookings')
  const ours = await screen.findByRole('row', { name: /Warsaw/ })
  expect(ours).toHaveTextContent('You posted this listing')
  expect(ours).toHaveTextContent('Nordic Freight')
  expect(ours).toHaveTextContent('€1,180.00')
  expect(ours).toHaveTextContent('Active')
  const theirs = await screen.findByRole('row', { name: /Vilnius/ })
  expect(theirs).toHaveTextContent('Your offer was accepted')
  expect(theirs).toHaveTextContent('Nordic Freight')
  expect(screen.getByRole('link', { name: /Vilnius/ })).toHaveAttribute(
    'href',
    '/bookings/as-booker',
  )
})

test('starts with Active and filters by status in the URL', async () => {
  market([asOwner(), { ...asBooker(), status: 'COMPLETED' }])
  const { location } = renderApp('/bookings')
  await screen.findByRole('row', { name: /Warsaw/ })
  expect(screen.queryByRole('row', { name: /Vilnius/ })).not.toBeInTheDocument()
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Completed')
  expect(await screen.findByRole('row', { name: /Vilnius/ })).toBeInTheDocument()
  expect(location()).toBe('/bookings?status=COMPLETED')
})

test('no bookings explains where they come from', async () => {
  market([])
  renderApp('/bookings')
  expect(await screen.findByText(/Accepted offers appear here/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Go to Find listings' })).toHaveAttribute('href', '/')
})

test('a booking the other party cancels is announced', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { bookings } = market()
  renderApp('/bookings')
  await screen.findByRole('row', { name: /Vilnius/ })
  bookings[1]!.status = 'CANCELLED'
  await act(() => vi.advanceTimersByTimeAsync(61_000))
  expect(await screen.findByRole('row', { name: /Vilnius/ })).toHaveTextContent('Cancelled')
  expect(screen.getByText(/Nordic Freight cancelled the booking/)).toBeInTheDocument()
})

test('a failed poll keeps the list, and the next one still runs', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  market()
  renderApp('/bookings')
  await screen.findByRole('row', { name: /Warsaw/ })
  server.use(http.get('/api/v1/bookings', () => apiError(500, 'internal_error'), { once: true }))
  await act(() => vi.advanceTimersByTimeAsync(61_000))
  expect(await screen.findByText(/Could not refresh bookings/)).toBeInTheDocument()
  expect(screen.getByRole('row', { name: /Warsaw/ })).toBeInTheDocument()
  await act(() => vi.advanceTimersByTimeAsync(61_000))
  await waitFor(() =>
    expect(screen.queryByText(/Could not refresh bookings/)).not.toBeInTheDocument(),
  )
})

test('a booking link works after a reload', async () => {
  market()
  renderApp('/bookings/as-booker')
  expect(await status()).toHaveTextContent('Active')
  expect(await screen.findByRole('link', { name: /Vilnius/ })).toHaveAttribute(
    'href',
    '/listings/theirs',
  )
  expect(screen.getByText('Your offer was accepted')).toBeInTheDocument()
})

test('an unknown booking is not found or not available', async () => {
  market()
  renderApp('/bookings/unknown')
  expect(await screen.findByText(/not found, or not available to your company/i)).toBeVisible()
})

test('the booker can cancel but not complete, and its offer stays accepted', async () => {
  const { listings, offers } = market()
  const { navigate } = renderApp('/bookings/as-booker')
  await status()
  expect(screen.queryByRole('button', { name: 'Complete booking' })).not.toBeInTheDocument()
  const dialog = await ask('Cancel booking')
  expect(dialog).toHaveTextContent('listing will reopen for new offers')
  expect(dialog).toHaveTextContent('stay rejected')
  await userEvent.keyboard('{Escape}')
  await confirm('Cancel booking', 'Cancel booking')
  await waitFor(async () => expect(await status()).toHaveTextContent('Cancelled'))
  expect(listings[1]?.status).toBe('OPEN')
  expect(offers[0]?.status).toBe('ACCEPTED')
  expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()

  await act(() => navigate('/bookings'))
  await screen.findByRole('row', { name: /Warsaw/ })
  expect(screen.queryByText(/cancelled the booking/)).not.toBeInTheDocument()
})

test('after the owner cancels, its listing is open again', async () => {
  market()
  const { navigate } = renderApp('/bookings/as-owner')
  await confirm('Cancel booking', 'Cancel booking')
  await waitFor(async () => expect(await status()).toHaveTextContent('Cancelled'))
  await act(() => navigate('/listings/ours'))
  await waitFor(() => expect(screen.getByTestId('listing-status')).toHaveTextContent('Open'))
})

test('the owner completes a booking, and the listing with it', async () => {
  market()
  const { navigate } = renderApp('/bookings/as-owner')
  await confirm('Complete booking', 'Complete booking')
  await waitFor(async () => expect(await status()).toHaveTextContent('Completed'))
  await act(() => navigate('/listings/ours'))
  await waitFor(() => expect(screen.getByTestId('listing-status')).toHaveTextContent('Completed'))
})

test.each([
  [403, 'forbidden', /Your company cannot do this/, 'Active'],
  [409, 'booking_not_active', /no longer active/, 'Cancelled'],
])('complete refused with %i explains and shows the status', async (code, name, text, shown) => {
  const { bookings } = market()
  server.use(
    http.post('/api/v1/bookings/:id/complete', () => {
      if (code === 409) bookings[0]!.status = 'CANCELLED'
      return apiError(code, name)
    }),
  )
  renderApp('/bookings/as-owner')
  await confirm('Complete booking', 'Complete booking')
  expect(await screen.findByRole('alert')).toHaveTextContent(text)
  await waitFor(async () => expect(await status()).toHaveTextContent(shown))
})
