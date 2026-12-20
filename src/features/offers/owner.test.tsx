import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { afterEach, expect, test, vi } from 'vitest'
import type { Listing, Offer } from '../../api/types.ts'
import { ask, confirm } from '../../test/actions.ts'
import { apiError, buildListing, buildOffer, other, own } from '../../test/fixtures.ts'
import { serveMarket } from '../../test/market.ts'
import { renderApp } from '../../test/render-app.tsx'
import { server } from '../../test/server.ts'

afterEach(() => vi.useRealTimers())

const bidder = (id: string, name: string) => ({ ...other, id, name })
const nordic = buildOffer({ id: 'a', offerer_company: bidder('n', 'Nordic'), price_minor: 118000 })
const alpine = buildOffer({ id: 'b', offerer_company: bidder('p', 'Alpine'), price_minor: 130000 })
const iberian = buildOffer({
  id: 'c',
  offerer_company: bidder('i', 'Iberian'),
  price_minor: 125000,
})

function open(offers: Offer[] = [nordic, alpine, iberian], listing: Partial<Listing> = {}) {
  const market = serveMarket({
    listings: [buildListing({ company: own, ...listing })],
    offers: offers.map((offer) => ({ ...offer })),
  })
  return { market, ...renderApp('/listings/listing-1') }
}
const row = (company: string) => screen.findByRole('row', { name: new RegExp(company) })

test('offers show the company, price, difference from the asking price and status', async () => {
  open()
  expect(await row('Nordic')).toHaveTextContent(/€1,180.00.*€70.00 below.*Pending/)
  expect(await row('Alpine')).toHaveTextContent(/€1,300.00.*€50.00 above/)
  expect(await row('Iberian')).toHaveTextContent(/Same as the asking price/)
  const names = screen.getAllByRole('rowheader').map((cell) => cell.textContent)
  expect(names).toEqual(['Nordic', 'Alpine', 'Iberian'])
})

test('without an asking price there is no difference to show', async () => {
  open([nordic], { price_minor: null })
  expect(await row('Nordic')).not.toHaveTextContent(/below|above|Same/)
})

test('offers can be filtered by status, kept in the URL', async () => {
  const { location } = open([nordic, { ...alpine, status: 'DECLINED' }])
  await row('Nordic')
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Declined')
  expect(screen.queryByRole('row', { name: /Nordic/ })).not.toBeInTheDocument()
  expect(await row('Alpine')).toBeInTheDocument()
  expect(location()).toBe('/listings/listing-1?offers=DECLINED')
})

test('an open listing without offers says the list refreshes on its own', async () => {
  open([])
  expect(await screen.findByText(/Offers appear here as companies bid/)).toHaveTextContent(
    /refreshes on its own/,
  )
})

test('a new offer arrives by polling and is announced without moving focus', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { market } = open([nordic])
  await row('Nordic')
  const edit = screen.getByRole('link', { name: 'Edit' })
  edit.focus()
  market.offers.unshift({ ...alpine })
  await act(() => vi.advanceTimersByTimeAsync(31_000))
  expect(await row('Alpine')).toBeInTheDocument()
  expect(
    screen.getByText(/New offer: €1,300.00 from Alpine/).closest('[role=status]'),
  ).toBeVisible()
  expect(edit).toHaveFocus()
})

test('a listing that is not open is not polled', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { market } = open([nordic], { status: 'CANCELLED' })
  await row('Nordic')
  market.offers.unshift({ ...alpine })
  await act(() => vi.advanceTimersByTimeAsync(120_000))
  expect(screen.queryByRole('row', { name: /Alpine/ })).not.toBeInTheDocument()
})

test('accepting names the effect, books the listing and closes the other offers', async () => {
  const { market } = open()
  await row('Nordic')
  const dialog = await ask('Accept offer from Nordic')
  expect(dialog).toHaveTextContent('The other 2 pending offers will be rejected')
  expect(dialog).toHaveTextContent('listing will be booked')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Accept offer' }))

  await waitFor(() => expect(screen.getByTestId('listing-status')).toHaveTextContent('Booked'))
  expect(await row('Nordic')).toHaveTextContent('Accepted')
  expect(await row('Alpine')).toHaveTextContent('Rejected')
  expect(await row('Iberian')).toHaveTextContent('Rejected')
  expect(screen.getAllByRole('link', { name: 'View booking' })[0]).toHaveAttribute(
    'href',
    '/bookings/booking-new',
  )
  expect(screen.queryByRole('button', { name: /Accept|Decline/ })).not.toBeInTheDocument()
  expect(market.writes).toEqual([{ path: '/offers/a/accept', body: null }])
})

test.each([
  ['listing_not_open', /changed before the accept went through/],
  ['offer_not_pending', /changed before the accept went through/],
  ['listing_expired', /Edit the dates/],
])('accept refused with %s reloads the offers and explains', async (code, text) => {
  const { market } = open()
  server.use(
    http.post('/api/v1/offers/:id/accept', () => {
      market.offers[0]!.status = 'WITHDRAWN'
      return apiError(409, code)
    }),
  )
  await confirm('Accept offer from Nordic', 'Accept offer')
  expect(await screen.findByRole('alert')).toHaveTextContent(text)
  await waitFor(async () => expect(await row('Nordic')).toHaveTextContent('Withdrawn'))
})

test('declining changes that offer only', async () => {
  open()
  await confirm('Decline offer from Nordic', 'Decline offer')
  await waitFor(async () => expect(await row('Nordic')).toHaveTextContent('Declined'))
  expect(await row('Alpine')).toHaveTextContent('Pending')
  expect(await row('Iberian')).toHaveTextContent('Pending')
  expect(screen.getByTestId('listing-status')).toHaveTextContent('Open')
})

test('when the pickup window has passed, offers can be declined but not accepted', async () => {
  open([nordic], { pickup_from: '2020-01-01', pickup_to: '2020-01-02' })
  await row('Nordic')
  expect(screen.getByRole('button', { name: /Decline/ })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Accept/ })).not.toBeInTheDocument()
})
