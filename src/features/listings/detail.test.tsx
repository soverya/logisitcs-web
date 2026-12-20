import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { expect, test } from 'vitest'
import { ask, confirm } from '../../test/actions.ts'
import {
  apiError,
  buildBooking,
  buildListing,
  buildOffer,
  daysAhead,
  other,
  own,
} from '../../test/fixtures.ts'
import { serveMarket } from '../../test/market.ts'
import { renderApp } from '../../test/render-app.tsx'
import { server } from '../../test/server.ts'

const mine = (overrides = {}) => buildListing({ company: own, ...overrides })
const passed = { pickup_from: daysAhead(-5), pickup_to: daysAhead(-1) }
const heading = () => screen.findByRole('heading', { name: /Warsaw, Poland to Riga, Latvia/ })
const status = () => screen.getByTestId('listing-status')

const has = (role: 'button' | 'link' | 'heading' | 'textbox', name: string | RegExp) =>
  screen.queryByRole(role, { name }) !== null

/** Every control a role could have on this page. */
async function controls() {
  await heading()
  await waitFor(() => expect(screen.queryByText(/^Loading (?!metres)/)).not.toBeInTheDocument())
  return {
    edit: has('link', 'Edit'),
    cancel: has('button', 'Cancel listing'),
    offers: has('heading', 'Offers'),
    makeOffer: has('button', 'Send offer'),
    booking: has('link', 'View booking'),
  }
}
const none = { edit: false, cancel: false, offers: false, makeOffer: false, booking: false }

test.each([
  ['owner, open', mine(), { edit: true, cancel: true, offers: true }],
  ['owner, pickup passed', mine(passed), { edit: true, cancel: true, offers: true }],
  ['owner, booked', mine({ status: 'BOOKED' }), { offers: true, booking: true }],
  ['owner, completed', mine({ status: 'COMPLETED' }), { offers: true }],
  ['owner, cancelled', mine({ status: 'CANCELLED' }), { offers: true }],
  ['another company, open', buildListing(), { makeOffer: true }],
  ['another company, pickup passed', buildListing(passed), {}],
  ['booker, booked', buildListing({ status: 'BOOKED' }), { booking: true }],
  ['booker, completed', buildListing({ status: 'COMPLETED' }), {}],
])('%s sees only the actions it may take', async (_role, listing, expected) => {
  const booked = listing.status === 'BOOKED'
  serveMarket({ listings: [{ ...listing }], bookings: booked ? [buildBooking()] : [] })
  renderApp('/listings/listing-1')
  expect(await controls()).toEqual({ ...none, ...expected })
  const label = screen.queryByText('Pickup window passed')
  if (listing.pickup_to < daysAhead(0)) expect(label).toBeInTheDocument()
  else expect(label).not.toBeInTheDocument()
})

test('shows every field', async () => {
  serveMarket({ listings: [buildListing({ volume_m3: null })] })
  renderApp('/listings/listing-1')
  await heading()
  for (const [term, value] of [
    ['Asking price', '€1,250.00'],
    ['Company', 'Nordic Freight'],
    ['Type', 'Cargo, full load'],
    ['Weight', '18,000 kg'],
    ['Volume', 'Not given'],
    ['Pallets', '33'],
    ['Loading metres', '13.6 m'],
  ] as const) {
    expect(screen.getByText(term).nextSibling).toHaveTextContent(value)
  }
  expect(status()).toHaveTextContent('Open')
})

test.each([
  [404, 'not_found'],
  [422, 'validation_error'],
])('a %i says the listing is not found or not available, with a way back', async (code, name) => {
  server.use(http.get('/api/v1/listings/:id', () => apiError(code, name)))
  renderApp('/listings/gone')
  expect(await screen.findByText(/not found, or not available to your company/i)).toBeVisible()
  expect(
    within(screen.getByRole('main')).getByRole('link', { name: 'Find listings' }),
  ).toBeVisible()
})

test('cancelling says how many offers it rejects, then shows Cancelled and Rejected', async () => {
  serveMarket({
    listings: [mine()],
    offers: [
      buildOffer({ id: 'a', offerer_company: other }),
      buildOffer({ id: 'b', offerer_company: other }),
      buildOffer({ id: 'c', offerer_company: other, status: 'WITHDRAWN' }),
    ],
  })
  renderApp('/listings/listing-1')
  await heading()
  await screen.findAllByRole('cell', { name: 'Pending' })
  expect(await ask('Cancel listing')).toHaveTextContent('2 pending offers will be rejected')
  await userEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel listing' }),
  )
  await waitFor(() => expect(status()).toHaveTextContent('Cancelled'))
  await waitFor(() => expect(screen.getAllByRole('cell', { name: 'Rejected' })).toHaveLength(2))
  expect(has('button', 'Cancel listing')).toBe(false)
})

test('a refused cancel explains itself and shows the current status', async () => {
  const market = serveMarket({ listings: [mine()], bookings: [buildBooking()] })
  server.use(
    http.post('/api/v1/listings/:id/cancel', () => {
      market.listings[0]!.status = 'BOOKED'
      return apiError(409, 'illegal_status_transition')
    }),
  )
  renderApp('/listings/listing-1')
  await confirm('Cancel listing', 'Cancel listing')
  await waitFor(() => expect(status()).toHaveTextContent('Booked'))
  expect(screen.getByRole('alert')).toHaveTextContent(/no longer allows this/)
  expect(await screen.findByRole('link', { name: 'View booking' })).toHaveAttribute(
    'href',
    '/bookings/booking-1',
  )
  expect(screen.getByText(/cancel its booking first/)).toBeInTheDocument()
})

test('a forbidden action is explained', async () => {
  serveMarket({ listings: [mine()] })
  server.use(http.post('/api/v1/listings/:id/cancel', () => apiError(403, 'forbidden')))
  renderApp('/listings/listing-1')
  await confirm('Cancel listing', 'Cancel listing')
  expect(await screen.findByRole('alert')).toHaveTextContent('Your company cannot do this')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
